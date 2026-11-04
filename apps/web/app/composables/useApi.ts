import { Api } from "@app/api-spec"
import { Effect } from "effect"
import { FetchHttpClient } from "effect/http"
import * as HttpApiClient from "effect/http-api/HttpApiClient"

export const useApi = () => {
  const { apiBaseUrl } = useRuntimeConfig().public
  const makeClient = HttpApiClient.make(Api, { baseUrl: apiBaseUrl })
  type Client = Effect.Success<typeof makeClient>

  return <A, E>(request: (client: Client) => Effect.Effect<A, E>): Promise<A> =>
    makeClient.pipe(
      Effect.flatMap(request),
      Effect.provide(FetchHttpClient.layer),
      Effect.runPromise
    )
}
