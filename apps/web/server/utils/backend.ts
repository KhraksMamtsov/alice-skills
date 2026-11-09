import { Api, Authorization, type SessionToken } from "@app/api-spec"
import { Context, Effect, Layer, ManagedRuntime, Option } from "effect"
import { FetchHttpClient, HttpClientRequest } from "effect/http"
import * as HttpApiClient from "effect/http-api/HttpApiClient"
import * as HttpApiMiddleware from "effect/http-api/HttpApiMiddleware"

// The session token of the current call. Client middleware runs with the
// caller's context, so one client can serve every user.
const BackendToken = Context.Reference<Option.Option<SessionToken>>(
  "app/web/BackendToken",
  { defaultValue: Option.none }
)

const BearerLayer = HttpApiMiddleware.layerClient(
  Authorization,
  Effect.fnUntraced(function*({ next, request }) {
    const token = yield* BackendToken
    return yield* next(
      Option.match(token, {
        onNone: () => request,
        onSome: (token) => HttpClientRequest.bearerToken(request, token)
      })
    )
  })
)

class BackendClient extends Context.Service<
  BackendClient,
  HttpApiClient.ForApi<typeof Api>
>()("app/web/BackendClient") {
  static readonly layer = Layer.effect(
    BackendClient,
    Effect.suspend(() =>
      HttpApiClient.make(Api, {
        baseUrl: useRuntimeConfig().public.apiBaseUrl
      })
    )
  ).pipe(Layer.provide([FetchHttpClient.layer, BearerLayer]))
}

// Shared by all requests, so it holds no per-user state: the session token is
// passed per call. The client is built once, on the first call.
const runtime = ManagedRuntime.make(BackendClient.layer)

// Calls the backend from the BFF, authenticated as `token` when given.
export const backend = <A, E>(
  request: (client: BackendClient["Service"]) => Effect.Effect<A, E>,
  token?: SessionToken
): Promise<A> =>
  runtime.runPromise(
    BackendClient.use(request).pipe(
      Effect.provideService(BackendToken, Option.fromNullishOr(token))
    )
  )
