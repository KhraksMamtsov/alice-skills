import { SqliteClient, SqliteMigrator } from "@effect/sql-sqlite-node"
import { type EffectSQLiteNodeDatabase, makeWithDefaults } from "drizzle-orm/effect-sqlite-node"
import { Config, Context, Effect, Layer } from "effect"
import { SqlClient } from "effect/sql"

const MigratorLayer = SqliteMigrator.layer({
  loader: SqliteMigrator.fromRecord({
    "0001_create_todos": Effect.gen(function*() {
      const sql = yield* SqlClient.SqlClient
      yield* sql`
        CREATE TABLE todos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL
        )
      `
    })
  })
})

export class DrizzleService extends Context.Service<DrizzleService, EffectSQLiteNodeDatabase>()(
  "app/DrizzleService"
) {
  static readonly layerNoDeps = Layer.effect(DrizzleService, makeWithDefaults())
  .pipe(
    Layer.provide(MigratorLayer)
  )

  static readonly layer = DrizzleService.layerNoDeps.pipe(
    Layer.provide(SqliteClient.layerConfig({
      filename: Config.String("DATABASE_PATH").pipe(Config.withDefault("todos.db"))
    }))
  )
}
