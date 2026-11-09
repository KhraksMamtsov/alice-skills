import type { OAuthState } from "@app/api-spec"
import { Config, Context, Effect, Layer, Redacted, Schema } from "effect"
import {
  FetchHttpClient,
  HttpClient,
  HttpClientRequest,
  HttpClientResponse
} from "effect/http"

export class GitHubProfile
  extends Schema.Class<GitHubProfile>("GitHubProfile")({
    id: Schema.Int,
    login: Schema.String,
    name: Schema.NullOr(Schema.String),
    avatar_url: Schema.URLFromString
  })
{}

const GitHubAccessToken = Schema.String.pipe(Schema.brand("GitHubAccessToken"))

class AccessTokenGranted
  extends Schema.Class<AccessTokenGranted>("AccessTokenGranted")({
    access_token: GitHubAccessToken
  })
{}

class GitHubOAuthError
  extends Schema.Class<GitHubOAuthError>("GitHubOAuthError")({
    error: Schema.String,
    error_description: Schema.optional(Schema.String)
  })
{}

// GitHub answers 200 even when the code exchange fails.
const AccessTokenResponse = Schema.Union([AccessTokenGranted, GitHubOAuthError])

export class GitHubError
  extends Schema.TaggedError<GitHubError>()("GitHubError", {
    message: Schema.String,
    cause: Schema.optional(Schema.Defect())
  })
{}

export class GitHub extends Context.Service<GitHub, {
  readonly authorizeUrl: (state: OAuthState) => string
  readonly fetchProfile: (
    code: string
  ) => Effect.Effect<GitHubProfile, GitHubError>
}>()("app/GitHub") {
  static readonly layer = Layer.effect(
    GitHub,
    Effect.gen(function*() {
      const clientId = yield* Config.String("GITHUB_CLIENT_ID")
      const clientSecret = yield* Config.Redacted("GITHUB_CLIENT_SECRET")
      const redirectUri = yield* Config.URL("GITHUB_REDIRECT_URI").pipe(
        Config.withDefault(
          new URL("http://localhost:3001/auth/github/callback")
        )
      )

      const baseClient = yield* HttpClient.HttpClient

      const oauthClient = baseClient.pipe(
        HttpClient.mapRequest(
          HttpClientRequest.prependUrl("https://github.com")
        ),
        HttpClient.mapRequest(HttpClientRequest.acceptJson),
        HttpClient.filterStatusOk
      )

      const apiClient = baseClient.pipe(
        HttpClient.mapRequest(
          HttpClientRequest.prependUrl("https://api.github.com")
        ),
        HttpClient.mapRequest(HttpClientRequest.acceptJson),
        HttpClient.filterStatusOk
      )

      const authorizeUrl = (state: OAuthState) => {
        const url = new URL("https://github.com/login/oauth/authorize")
        url.search = new URLSearchParams({
          client_id: clientId,
          redirect_uri: redirectUri.toString(),
          scope: "read:user",
          state,
          allow_signup: "true"
        }).toString()
        return url.toString()
      }

      const exchangeCode = (code: string) =>
        HttpClientRequest.post("/login/oauth/access_token")
          .pipe(
            HttpClientRequest.bodyJsonUnsafe({
              client_id: clientId,
              client_secret: Redacted.value(clientSecret),
              code,
              redirect_uri: redirectUri.toString()
            }),
            oauthClient.execute,
            Effect.flatMap(
              HttpClientResponse.schemaBodyJson(AccessTokenResponse)
            ),
            Effect.mapError((cause) =>
              new GitHubError({ message: "Failed to exchange the code", cause })
            ),
            Effect.flatMap((response) =>
              response instanceof AccessTokenGranted
                ? Effect.succeed(response.access_token)
                : Effect.fail(
                  new GitHubError({
                    message: response.error_description ?? response.error
                  })
                )
            )
          )

      const fetchProfile = Effect.fn("GitHub.fetchProfile")(
        function*(code: string) {
          const accessToken = yield* exchangeCode(code)
          return yield* HttpClientRequest.get("/user")
            .pipe(
              HttpClientRequest.bearerToken(accessToken),
              HttpClientRequest.setHeader("x-github-api-version", "2022-11-28"),
              apiClient.execute,
              Effect.flatMap(HttpClientResponse.schemaBodyJson(GitHubProfile)),
              Effect.mapError((cause) =>
                new GitHubError({
                  message: "Failed to fetch the GitHub profile",
                  cause
                })
              )
            )
        }
      )

      return GitHub.of({ authorizeUrl, fetchProfile })
    })
  ).pipe(Layer.provide(FetchHttpClient.layer))
}
