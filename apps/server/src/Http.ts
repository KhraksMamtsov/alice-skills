import {
  Api,
  Authorization,
  CurrentSession,
  InvalidTicket,
  type OAuthState,
  SessionToken,
  Unauthorized,
  UserId
} from "@app/api-spec"
import { Brand, Config, Effect, Layer, Option, Redacted, Schema } from "effect"
import { HttpRouter, HttpServerResponse } from "effect/http"
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api"
import { AuthRepository } from "./AuthRepository.ts"
import { GitHub } from "./GitHub.ts"
import { OAuthFlows } from "./OAuthFlows.ts"
import { TodoRepository } from "./TodoRepository.ts"

type WebOrigin_ = Brand.Branded<URL, 'WebOrigin'>
const WebOrigin_ = Brand.nominal<WebOrigin_>()
const WebOriginSchema = Schema.fromBrand('WebOrigin', WebOrigin_)(
  Schema.URLFromString
)

const WebOrigin = Config.schema(
  WebOriginSchema,
  "WEB_ORIGIN"
).pipe(Config.withDefault(
  WebOrigin_(new URL("http://localhost:3000"))))

const SystemHandlers = HttpApiBuilder.group(
  Api,
  "system",
  (handlers) =>
    Effect.succeed(handlers.handleAll({
      health: () => Effect.void
    }))
)

export const TodosHandlersNoDeps = HttpApiBuilder.group(
  Api,
  "todos",
  Effect.fn(function*(handlers) {
    const todos = yield* TodoRepository

    const withUserId = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
      CurrentSession.use((session) =>
        effect.pipe(Effect.provideService(UserId, session.user.id))
      )

    return handlers.handleAll({
      list: () => withUserId(todos.list({})),
      getById: ({ params }) => withUserId(todos.getById({ id: params.id })),
      create: ({ payload }) =>
        withUserId(todos.create({ title: payload.title })),
      delete: ({ params }) => withUserId(todos.delete({ id: params.id }))
    })
  })
)

const decodeSessionToken = Schema.decodeUnknownOption(SessionToken)

export const AuthorizationLayer = Layer.effect(
  Authorization,
  Effect.gen(function*() {
    const auth = yield* AuthRepository

    return Authorization.of({
      bearer: Effect.fn(function*(httpEffect, { credential }) {
        const session = yield* Option.match(
          decodeSessionToken(Redacted.value(credential)),
          {
            onNone: () => Effect.succeedNone,
            onSome: auth.findSession
          }
        )
        if (Option.isNone(session)) {
          return yield* new Unauthorized({
            message: "Missing, invalid or expired session"
          })
        }
        return yield* Effect.provideService(
          httpEffect,
          CurrentSession,
          session.value
        )
      })
    })
  })
)

export const AuthHandlersNoDeps = HttpApiBuilder.group(
  Api,
  "auth",
  Effect.fn(function*(handlers) {
    const auth = yield* AuthRepository
    const flows = yield* OAuthFlows
    const github = yield* GitHub
    const webOrigin = yield* WebOrigin

    const redirectToWeb = (path: string, params: Record<string, string>) => {
      const url = new URL(path, webOrigin)
      url.search = new URLSearchParams(params).toString()
      return HttpServerResponse.redirect(url)
    }

    const githubCallback = Effect.fn("auth.githubCallback")(
      function*(
        { query }: {
          readonly query: {
            readonly state: OAuthState
            readonly code?: string | undefined
          }
        }
      ) {
        const challenge = yield* flows.completeState(query.state)
        if (Option.isNone(challenge) || query.code === undefined) {
          return redirectToWeb("/", { authError: "github" })
        }
        const profile = yield* github.fetchProfile(query.code)
        const user = yield* auth.upsertGitHubUser(profile)
        const ticket = yield* flows.issueTicket(user.id, challenge.value)
        return redirectToWeb("/api/auth/callback", { ticket })
      },
      Effect.catchTag(
        "GitHubError",
        (error) =>
          Effect.logWarning("GitHub login failed", error).pipe(
            Effect.as(redirectToWeb("/", { authError: "github" }))
          )
      )
    )

    return handlers.handleAll({
      github: ({ query }) =>
        flows.start(query.challenge).pipe(
          Effect.map((state) =>
            HttpServerResponse.redirect(github.authorizeUrl(state))
          )
        ),
      githubCallback,
      exchange: Effect.fn("auth.exchange")(function*({ payload }) {
        const userId = yield* flows.redeemTicket(
          payload.ticket,
          payload.verifier
        )
        if (Option.isNone(userId)) {
          return yield* new InvalidTicket()
        }
        return yield* auth.createSession(userId.value)
      }),
      me: () => CurrentSession.useSync((session) => session.user),
      logout: () =>
        CurrentSession.use((session) => auth.deleteSession(session.id))
    })
  })
)

const AuthHandlers = AuthHandlersNoDeps.pipe(
  Layer.provide([GitHub.layer, OAuthFlows.layerDrizzle, AuthorizationLayer]),
  Layer.provide(AuthRepository.layerDrizzle)
)

const TodosHandlers = TodosHandlersNoDeps.pipe(
  Layer.provide([TodoRepository.layerDrizzle, AuthorizationLayer]),
  Layer.provide(AuthRepository.layerDrizzle)
)

const ApiRoutes = HttpApiBuilder.layer(Api, { openapiPath: "/openapi.json" })
  .pipe(
    Layer.provide([SystemHandlers, TodosHandlers, AuthHandlers])
  )

const DocsRoute = HttpApiScalar.layerCdn(Api, { path: "/docs" })

const CorsMiddleware = Layer.unwrap(Effect.gen(function*() {
  const origin = yield* WebOrigin
  return HttpRouter.cors({ allowedOrigins: [origin.toString()] })
}))

// Requires a `DrizzleService`, provided per runtime: SQLite on Node
// (`main.ts`), D1 on Cloudflare (`infra/cloudflare`).
export const AllRoutes = Layer.mergeAll(ApiRoutes, DocsRoute, CorsMiddleware)
