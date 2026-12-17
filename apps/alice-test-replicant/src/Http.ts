import { Effect, Layer } from "effect"
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api"
import { AliceApi } from "./Api.ts"
import { BaselineGenerator } from "./BaselineGenerator.ts"
import { reply } from "./BaselineSkill.ts"
import { decode } from "./BaselineState.ts"
import { QuestionnaireRepository } from "./QuestionnaireRepository.ts"
import { WebhookLogger } from "./WebhookLogger.ts"

export const AliceHandlers = HttpApiBuilder.group(
  AliceApi,
  "alice",
  Effect.fn(function*(handlers) {
    const generator = yield* BaselineGenerator
    const repository = yield* QuestionnaireRepository

    return handlers.handleAll({
      webhook: ({ payload }) =>
        reply(payload, decode(payload.state?.session).index).pipe(
          Effect.provideService(BaselineGenerator, generator),
          Effect.provideService(QuestionnaireRepository, repository)
        )
    })
  })
)

const ApiRoutes = HttpApiBuilder.layer(AliceApi, {
  openapiPath: "/openapi.json"
})
  .pipe(
    Layer.provide(AliceHandlers),
    Layer.provide([
      BaselineGenerator.layerGemini,
      WebhookLogger.layer
    ])
  )

const DocsRoute = HttpApiScalar.layerCdn(AliceApi, { path: "/docs" })

// Runs on Node (`main.ts`) and on a Cloudflare Worker
// (`infra/replicant-test-cloudflare`), which provide `QuestionnaireRepository`.
export const AllRoutes = Layer.mergeAll(ApiRoutes, DocsRoute)
