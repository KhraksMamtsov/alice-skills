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
      // On Cloudflare the layer is also built during `alchemy plan`/`deploy`,
      // before the Worker's URL exists; the deployed Worker gets it from the
      // `API_URL` binding.
      const apiUrl = yield* Config.URL("API_URL").pipe(
        Config.withDefault(new URL("http://localhost:3001"))
      )
      const redirectUri = new URL("/auth/github/callback", apiUrl)

      const baseClient = (yield* HttpClient.HttpClient).pipe(
        HttpClient.mapRequest(HttpClientRequest.acceptJson),
        // GitHub rejects requests without a User-Agent; workerd's fetch sends
        // none, unlike Node's.
        HttpClient.mapRequest(
          HttpClientRequest.setHeader("user-agent", "todos-app")
        ),
        HttpClient.filterStatusOk
      )

      const oauthClient = baseClient.pipe(
        HttpClient.mapRequest(
          HttpClientRequest.prependUrl("https://github.com")
        ),
      )

      const apiClient = baseClient.pipe(
        HttpClient.mapRequest(
          HttpClientRequest.prependUrl("https://api.github.com")
        ),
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
        },
        Effect.tapErrorTag("GitHubError", (error) =>
          Effect.logError("GitHub login failed", error, { 
            cause: error.cause, asd: JSON.stringify(error.cause) })
        )
      )

      return GitHub.of({ authorizeUrl, fetchProfile })
    })
  ).pipe(Layer.provide(FetchHttpClient.layer))
}
