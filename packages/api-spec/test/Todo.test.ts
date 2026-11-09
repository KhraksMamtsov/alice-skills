import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Todo } from "../src/index.ts"

describe("Todo", () => {
  const decode = Schema.decodeUnknownEffect(Todo)

  it.effect("decodes a valid todo", () =>
    Effect.gen(function*() {
      const todo = yield* decode({ id: 1, title: "Write tests", userId: 1 })
      assert.strictEqual(todo.title, "Write tests")
    }))

  it.effect("rejects an empty title", () =>
    Effect.gen(function*() {
      const error = yield* decode({ id: 1, title: "", userId: 1 }).pipe(
        Effect.flip
      )
      assert.strictEqual(error._tag, "SchemaError")
    }))
})
