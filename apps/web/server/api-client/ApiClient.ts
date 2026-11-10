import { Api, Authorization, type SessionToken } from "@app/api-spec"
import { Context, Effect, Layer, Option, Predicate } from "effect"
import {
  FetchHttpClient,
  type HttpClient,
  HttpClientRequest
} from "effect/http"
import * as HttpApiClient from "effect/http-api/HttpApiClient"
import * as HttpApiMiddleware from "effect/http-api/HttpApiMiddleware"
import type { H3Event } from "h3"

// The session token of the current call. Client middleware runs with the
// caller's context, so one client can serve every user.
export const ApiToken = Context.Reference<Option.Option<SessionToken>>(
  "app/web/ApiToken",
  { defaultValue: Option.none }
)

const BearerLayer = HttpApiMiddleware.layerClient(
  Authorization,
  Effect.fnUntraced(function*({ next, request }) {
    const token = yield* ApiToken
    return yield* next(
      Option.match(token, {
        onNone: () => request,
        onSome: (token) => HttpClientRequest.bearerToken(request, token)
      })
    )
  })
)

// Typed client of the backend `HttpApi`. Requires an `HttpClient`, see
// `transportLayer`.
export class ApiClient extends Context.Service<
  ApiClient,
  HttpApiClient.ForApi<typeof Api>
>()("app/web/ApiClient") {
  static readonly layer = Layer.effect(
    ApiClient,
    Effect.suspend(() =>
      HttpApiClient.make(Api, {
        baseUrl: useRuntimeConfig().public.apiBaseUrl
      })
    )
  ).pipe(Layer.provide(BearerLayer))
}

// The transport of `ApiClient`. On Cloudflare the backend is reached through
// the `API` service binding, since a Worker cannot fetch another Worker of the
// same account over `workers.dev`. Elsewhere, the global `fetch`.
export const transportLayer = (
  event: H3Event
): Layer.Layer<HttpClient.HttpClient> => {
  const api: unknown = event.context.cloudflare?.env?.API
  if (
    !Predicate.hasProperty(api, "fetch") || !Predicate.isFunction(api.fetch)
  ) {
    return FetchHttpClient.layer
  }
  const fetch = api.fetch.bind(api) as typeof globalThis.fetch
  return FetchHttpClient.layer.pipe(
    Layer.provide(Layer.succeed(FetchHttpClient.Fetch, fetch))
  )
}
