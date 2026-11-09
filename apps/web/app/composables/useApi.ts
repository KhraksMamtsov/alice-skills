import { Api } from "@app/api-spec"
import { Context, Effect, Layer, ManagedRuntime } from "effect"
import { FetchHttpClient } from "effect/http"
import * as HttpApiClient from "effect/http-api/HttpApiClient"

class ApiClient
  extends Context.Service<ApiClient, HttpApiClient.ForApi<typeof Api>>()(
    "app/ApiClient"
  )
{
  static readonly layer = (baseUrl: string) =>
    Layer.effect(ApiClient, HttpApiClient.make(Api, { baseUrl })).pipe(
      Layer.provide(FetchHttpClient.layer)
    )
}

// Shared by all SSR requests: never put per-user state (auth, cookies) in its
// layers.
let runtime: ManagedRuntime.ManagedRuntime<ApiClient, never> | undefined

export const useApi = () => {
  // Created lazily because useRuntimeConfig needs the Nuxt context.
  const current = runtime ??= ManagedRuntime.make(
    ApiClient.layer(useRuntimeConfig().public.apiBaseUrl)
  )

  return <A, E>(
    request: (client: ApiClient["Service"]) => Effect.Effect<A, E>
  ): Promise<A> => current.runPromise(ApiClient.use(request))
}
