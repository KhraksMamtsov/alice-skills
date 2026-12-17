import * as Cloudflare from "@alchemy.run/cloudflare"
import { AllRoutes } from "@app/alice-test-replicant/Http"
import { QuestionnaireRepositoryContext } from "@app/alice-test-replicant/QuestionnaireRepository"
import { RuntimeContext } from "alchemy"
import * as Http from "alchemy/Http"
import { Config, Effect, Layer } from "effect"
import { HttpRouter } from "effect/http"
import {
  layer as QuestionnaireRepositoryLive
} from "./QuestionnaireRepository.ts"

// Webhook of the replicant baseline test skill; its URL goes into the Yandex
// Dialogs console.
export const Worker = Cloudflare.Worker(
  "AliceTestReplicant",
  {
    main: import.meta.url,
    env: {
      // Read from `.env` on deploy and bound to the Worker as a secret, to
      // write the questionnaires.
      GEMINI_API_KEY: Config.Redacted("GEMINI_API_KEY"),
      // Optional in `.env`; the Worker falls back to its own defaults.
      GEMINI_MODEL: Config.String("GEMINI_MODEL").pipe(
        Config.withDefault("gemini-3.5-flash-lite")
      )
    }
  },
  Effect.gen(function*() {
    const handler = yield* AllRoutes.pipe(
      Layer.provide(QuestionnaireRepositoryLive),
      Layer.provide(Http.Platform),
      HttpRouter.toHttpEffect
    )
    return {
      fetch: Effect.gen(function*() {
        const cloudflare = yield* RuntimeContext

        return yield* Effect.provideService(
          handler,
          QuestionnaireRepositoryContext,
          QuestionnaireRepositoryContext.of({ cloudflare })
        )
      })
    }
  }).pipe(
    Effect.provide(Cloudflare.KV.ReadWriteNamespaceBinding)
  )
)
