import {
  Api,
  AuthHandoff,
  Authorization,
  OAuthState,
  OAuthTicket,
  OAuthVerifier,
  type SessionToken
} from "@app/api-spec"
import { SqliteClient } from "@effect/sql-sqlite-node"
import { assert, layer } from "@effect/vitest"
import { Effect, Layer } from "effect"
import { HttpClientRequest, HttpServer } from "effect/http"
import { HttpApiMiddleware, HttpApiTest } from "effect/http-api"
import { AuthRepository } from "../src/AuthRepository.ts"
import { GitHub, GitHubError, GitHubProfile } from "../src/GitHub.ts"
import { AuthHandlersNoDeps, AuthorizationLayer } from "../src/Http.ts"
import { challengeOf, OAuthFlows, randomSecret } from "../src/OAuthFlows.ts"
import * as SqliteDatabase from "../src/SqliteDatabase.ts"

const GitHubTest = Layer.succeed(
  GitHub,
  GitHub.of({
    authorizeUrl: (state) => `https://github.test/authorize?state=${state}`,
    fetchProfile: (code) =>
      code === "good-code"
        ? Effect.succeed(
          new GitHubProfile({
            id: 42,
            login: "octocat",
            name: "The Octocat",
            avatar_url: new URL("https://github.test/a.png")
          })
        )
        : Effect.fail(new GitHubError({ message: "bad_verification_code" }))
  })
)

const TestLayer = AuthHandlersNoDeps.pipe(
  Layer.provide([GitHubTest, OAuthFlows.layerDrizzle]),
  Layer.provideMerge(AuthorizationLayer),
  Layer.provide(AuthRepository.layerDrizzle),
  Layer.provide(SqliteDatabase.layerNoDeps),
  Layer.provide(SqliteClient.layer({ filename: ":memory:" })),
  Layer.merge(HttpServer.layerServices)
)

const makeClient = HttpApiTest.groups(Api, ["auth"])

// Client middleware is resolved when the client is built.
const makeClientWithToken = (token: SessionToken) =>
  makeClient.pipe(Effect.provide(HttpApiMiddleware.layerClient(
    Authorization,
    ({ next, request }) => next(HttpClientRequest.bearerToken(request, token))
  )))

const locationOf = (
  response: { readonly headers: Record<string, string | undefined> }
) => new URL(response.headers["location"] ?? "")

// Runs the redirects of a login through GitHub and returns the handoff ticket.
const login = Effect.fn(function*(verifier: OAuthVerifier, code = "good-code") {
  const client = yield* makeClient
  const start = yield* client.auth.github({
    query: { challenge: challengeOf(verifier) },
    responseMode: "response-only"
  })
  assert.strictEqual(start.status, 302)
  const state = OAuthState.make(
    locationOf(start).searchParams.get("state") ?? ""
  )

  const callback = yield* client.auth.githubCallback({
    query: { state, code },
    responseMode: "response-only"
  })
  assert.strictEqual(callback.status, 302)
  return locationOf(callback)
})

layer(TestLayer)("AuthApi", (it) => {
  it.effect("logs in through GitHub and exchanges the ticket for a session", () =>
    Effect.gen(function*() {
      const client = yield* makeClient
      const verifier = yield* randomSecret(OAuthVerifier)

      const redirect = yield* login(verifier)
      assert.strictEqual(
        redirect.origin + redirect.pathname,
        "http://localhost:3000/api/auth/callback"
      )
      const ticket = OAuthTicket.make(redirect.searchParams.get("ticket") ?? "")

      const session = yield* client.auth.exchange({
        payload: new AuthHandoff({ ticket, verifier })
      })
      assert.strictEqual(session.user.login, "octocat")

      const authed = yield* makeClientWithToken(session.token)
      assert.deepStrictEqual(yield* authed.auth.me(), session.user)

      yield* authed.auth.logout()
      const error = yield* authed.auth.me().pipe(Effect.flip)
      assert.strictEqual(error._tag, "Unauthorized")
    }))

  it.effect("rejects a ticket redeemed with another verifier or twice", () =>
    Effect.gen(function*() {
      const client = yield* makeClient
      const verifier = yield* randomSecret(OAuthVerifier)
      const ticket = OAuthTicket.make(
        (yield* login(verifier)).searchParams.get("ticket") ?? ""
      )

      const wrongVerifier = yield* client.auth.exchange({
        payload: new AuthHandoff({
          ticket,
          verifier: yield* randomSecret(OAuthVerifier)
        })
      }).pipe(
        Effect.flip
      )
      assert.strictEqual(wrongVerifier._tag, "InvalidTicket")

      const reused = yield* client.auth.exchange({
        payload: new AuthHandoff({ ticket, verifier })
      }).pipe(Effect.flip)
      assert.strictEqual(reused._tag, "InvalidTicket")
    }))

  it.effect("redirects back with an error for an unknown state or a failed exchange", () =>
    Effect.gen(function*() {
      const client = yield* makeClient

      const unknownState = yield* client.auth.githubCallback({
        query: { state: yield* randomSecret(OAuthState), code: "good-code" },
        responseMode: "response-only"
      })
      assert.strictEqual(
        locationOf(unknownState).searchParams.get("authError"),
        "github"
      )

      const failed = yield* login(
        yield* randomSecret(OAuthVerifier),
        "bad-code"
      )
      assert.strictEqual(failed.searchParams.get("authError"), "github")
    }))
})
