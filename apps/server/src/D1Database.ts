import { makeWithDefaults } from "drizzle-orm/effect-d1"
import { Layer } from "effect"
import { DrizzleService } from "./Database.ts"

// Requires a `D1Client`. Migrations are applied by the deploy, not on startup:
// see `infra/cloudflare`.
export const layer = Layer.effect(DrizzleService, makeWithDefaults({}))
