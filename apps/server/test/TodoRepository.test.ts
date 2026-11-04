import { TodoId } from "@app/api-spec"
import { SqliteClient } from "@effect/sql-sqlite-node"
import { assert, describe, it, layer } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { DrizzleService } from "../src/Database.ts"
import { TodoRepository } from "../src/TodoRepository.ts"
import { TodoFromRow } from "../src/TodoRow.ts"

const TestLayer = TodoRepository.layerDrizzle.pipe(
  Layer.provideMerge(DrizzleService.layerNoDeps),
  Layer.provide(SqliteClient.layer({ filename: ":memory:" }))
)

layer(TestLayer)("TodoRepository.layerDrizzle", (it) => {
  it.effect("persists and reads todos", () =>
    Effect.gen(function*() {
      const todos = yield* TodoRepository

      const created = yield* todos.create("Write tests")

      assert.deepStrictEqual(yield* todos.getById(created.id), created)
      assert.deepInclude(yield* todos.list, created)
    }))

  it.effect("fails with TodoNotFound for an unknown id", () =>
    Effect.gen(function*() {
      const todos = yield* TodoRepository

      const error = yield* todos.getById(TodoId.make(999)).pipe(Effect.flip)

      assert.strictEqual(error._tag, "TodoNotFound")
    }))
})

describe("TodoFromRow", () => {
  it.effect("transforms a row into a domain Todo and back", () =>
    Effect.gen(function*() {
      const row = { id: 1, title: "Write tests" }

      const todo = yield* Schema.decodeEffect(TodoFromRow)(row)

      assert.deepStrictEqual(todo, { id: TodoId.make(1), title: "Write tests" })
      assert.deepStrictEqual(yield* Schema.encodeEffect(TodoFromRow)(todo), row)
    }))

  it.effect("rejects a row that is not a valid domain Todo", () =>
    Effect.gen(function*() {
      const error = yield* Schema.decodeEffect(TodoFromRow)({ id: 1, title: "  untrimmed  " }).pipe(Effect.flip)

      assert.strictEqual(error._tag, "SchemaError")
    }))
})
