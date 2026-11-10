import type { EffectDrizzleQueryError } from "drizzle-orm/effect-core/errors"
import type { QueryEffectHKTBase } from "drizzle-orm/effect-core/query-effect"
import type { SQLiteEffectDatabase } from "drizzle-orm/sqlite-core/effect"
import { Context } from "effect"

// Shared by the `effect-sqlite-node` and `effect-d1` drivers, so repositories
// run on either. Driver layers live in `SqliteDatabase.ts` and `D1Database.ts`.
interface QueryEffectHKT extends QueryEffectHKTBase {
  readonly error: EffectDrizzleQueryError
  readonly context: never
}

export class DrizzleService extends Context.Service<
  DrizzleService,
  SQLiteEffectDatabase<QueryEffectHKT, unknown>
>()("app/DrizzleService") {}
