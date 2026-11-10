import type { SessionToken } from "@app/api-spec"
import { Effect, Layer, ManagedRuntime, Option } from "effect"
import type { H3Event } from "h3"
import { ApiClient, ApiToken, transportLayer } from "../api-client/ApiClient.ts"

// Shared by all requests, so it holds no per-user state: the session token is
// passed per call. Built on the first call, whose event tells the transport:
// it is the same for every request of the deployment.
let runtime: ManagedRuntime.ManagedRuntime<ApiClient, never> | undefined

// Calls the backend from the BFF, authenticated as `token` when given.
export const backend = <A, E>(
  event: H3Event,
  request: (client: ApiClient["Service"]) => Effect.Effect<A, E>,
  token?: SessionToken
): Promise<A> => {
  runtime ??= ManagedRuntime.make(
    ApiClient.layer.pipe(Layer.provide(transportLayer(event)))
  )
  return runtime.runPromise(
    ApiClient.use(request).pipe(
      Effect.provideService(ApiToken, Option.fromNullishOr(token))
    )
  )
}
