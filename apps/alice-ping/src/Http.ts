import { Effect, Layer } from "effect"
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api"
import { AliceApi } from "./Api.ts"
import { Pinger } from "./Pinger.ts"
import { SiteRecognizer } from "./SiteRecognizer.ts"
import { reply } from "./Skill.ts"
import { WebhookLogger } from "./WebhookLogger.ts"

export const AliceHandlersNoDeps = HttpApiBuilder.group(
  AliceApi,
  "alice",
  Effect.fn(function*(handlers) {
    const pinger = yield* Pinger
    const recognizer = yield* SiteRecognizer
    return handlers.handleAll({
      webhook: ({ payload }) =>
        reply(payload).pipe(
          Effect.provideService(Pinger, pinger),
          Effect.provideService(SiteRecognizer, recognizer)
        )
    })
  })
)

const ApiRoutes = HttpApiBuilder.layer(AliceApi, {
  openapiPath: "/openapi.json"
}).pipe(
  Layer.provide(AliceHandlersNoDeps),
  Layer.provide([
    Pinger.layer,
    SiteRecognizer.layer,
    WebhookLogger.layer
  ])
)

const DocsRoute = HttpApiScalar.layerCdn(AliceApi, { path: "/docs" })

// Runs on Node (`main.ts`) and on a Cloudflare Worker (`infra/cloudflare`).
export const AllRoutes = Layer.mergeAll(ApiRoutes, DocsRoute)
