import * as Axiom from "@alchemy.run/axiom"
import * as Cloudflare from "@alchemy.run/cloudflare"
import * as SQL from "@alchemy.run/cloudflare/D1/SQL"
import * as D1Database from "@app/server/D1Database"
import { AllRoutes } from "@app/server/Http"
import * as Http from "alchemy/Http"
import { Config, ConfigProvider, Effect, Layer } from "effect"
import { HttpRouter } from "effect/http"
import { Ingest, Logs, Traces } from "./Observability.ts"
import { webOrigin } from "./WebUrl.ts"

// Paths are relative to `infra/cloudflare`, where `alchemy deploy` runs.
export const Database = Cloudflare.D1.Database("Database", {
  migrations: "../../apps/server/drizzle"
})

export default Cloudflare.Worker(
  "Api",
  {
    main: import.meta.url,
    env: {
      // The Worker's own public URL, resolved on deploy.
      API_URL: Cloudflare.Worker.URL,
      // Read from `.env` on deploy and bound to the Worker as secrets.
      GITHUB_CLIENT_ID: Config.String("GITHUB_CLIENT_ID"),
      GITHUB_CLIENT_SECRET: Config.Redacted("GITHUB_CLIENT_SECRET"),
      // Read by `webOrigin` at runtime.
      CLOUDFLARE_WORKERS_SUBDOMAIN: Config.String(
        "CLOUDFLARE_WORKERS_SUBDOMAIN"
      )
    }
  },
  Effect.gen(function*() {
    const d1 = yield* Cloudflare.D1.QueryDatabase(Database)
    const origin = yield* webOrigin

    return {
      fetch: (yield* AllRoutes.pipe(
        Layer.provide(D1Database.layer),
        Layer.provide(SQL.D1Layer(d1)),
        Layer.provide(Http.Platform),
        Layer.provide(ConfigProvider.layerAdd(
          ConfigProvider.fromUnknown({ WEB_ORIGIN: origin }),
          { asPrimary: true }
        )),
        HttpRouter.toHttpEffect,
        // Missing config is a broken deploy, not a request error.
        Effect.orDie
      ))
    }
  }).pipe(
    Effect.provide(Layer.mergeAll(
      Cloudflare.D1.QueryDatabaseBinding,
      // Exports the request spans and `Effect.log` records to Axiom.
      Axiom.Telemetry({ token: Ingest, traces: Traces, logs: Logs })
    ))
  )
)
