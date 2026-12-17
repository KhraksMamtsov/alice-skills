import * as Axiom from "@alchemy.run/axiom"
import * as Cloudflare from "@alchemy.run/cloudflare"
import { AllRoutes } from "@app/alice-ping/Http"
import * as Http from "alchemy/Http"
import { Config, Effect, Layer } from "effect"
import { HttpRouter } from "effect/http"
import { Ingest, Logs, Traces } from "./Observability.ts"

// Webhook of the Alice skill; its URL goes into the Yandex Dialogs console.
export default Cloudflare.Worker(
  "AlicePing",
  {
    main: import.meta.url,
    env: {
      // Read from `.env` on deploy and bound to the Worker as a secret.
      GEMINI_API_KEY: Config.Redacted("GEMINI_API_KEY"),
      // Optional in `.env`; the Worker falls back to its own defaults.
      GEMINI_MODEL: Config.String("GEMINI_MODEL").pipe(
        Config.withDefault("gemini-3.5-flash-lite")
      )
    }
  },
  Effect.gen(function*() {
    return {
      fetch: yield* AllRoutes.pipe(
        Layer.provide(Http.Platform),
        HttpRouter.toHttpEffect
      )
    }
  }).pipe(
    Effect.provide(
      Axiom.Telemetry({ token: Ingest, traces: Traces, logs: Logs })
    )
  )
)
