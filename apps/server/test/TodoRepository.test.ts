import { TodoId, UserId } from "@app/api-spec"
import { SqliteClient } from "@effect/sql-sqlite-node"
import { assert, describe, it, layer } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { DrizzleService } from "../src/Database.ts"
import { TodoFromRow } from "../src/db-schema/TodoRow.ts"
import { users } from "../src/db-schema/UserRow.ts"
import * as SqliteDatabase from "../src/SqliteDatabase.ts"
import { TodoRepository } from "../src/TodoRepository.ts"

const TestLayer = TodoRepository.layerDrizzle.pipe(
  Layer.provideMerge(SqliteDatabase.layerNoDeps),
  Layer.provide(SqliteClient.layer({ filename: ":memory:" }))
)

const asUser = (userId: UserId["Type"]) => Effect.provideService(UserId, userId)

const insertUser = Effect.fn(function*(githubId: number, login: string) {
  const drizzle = yield* DrizzleService
  const user = yield* drizzle.insert(users)
    .values({ githubId, login, avatarUrl: `https://github.test/${login}.png` })
    .returning()
    .get()
  return UserId.make(user.id)
})

layer(TestLayer)("TodoRepository.layerDrizzle", (it) => {
  it.effect("persists and reads todos", () =>
    Effect.gen(function*() {
      const todos = yield* TodoRepository
      const userId = yield* insertUser(1, "octocat")

      const created = yield* todos.create({ title: "Write tests" })
        .pipe(asUser(userId))

      assert.deepStrictEqual(
        yield* todos.getById({ id: created.id }).pipe(asUser(userId)),
        created
      )
      assert.deepInclude(yield* todos.list({}).pipe(asUser(userId)), created)
    }))

  it.effect("hides todos of other users", () =>
    Effect.gen(function*() {
      const todos = yield* TodoRepository
      const owner = yield* insertUser(2, "owner")
      const other = yield* insertUser(3, "other")

      const created = yield* todos.create({ title: "Private" })
        .pipe(asUser(owner))

      assert.deepStrictEqual(yield* todos.list({}).pipe(asUser(other)), [])
      const error = yield* todos.getById({ id: created.id })
        .pipe(asUser(other), Effect.flip)
      assert.strictEqual(error._tag, "TodoNotFound")
    }))

  it.effect("deletes only the user's own todo", () =>
    Effect.gen(function*() {
      const todos = yield* TodoRepository
      const owner = yield* insertUser(5, "deleter")
      const other = yield* insertUser(6, "intruder")
      const created = yield* todos.create({ title: "Delete me" })
        .pipe(asUser(owner))

      const denied = yield* todos.delete({ id: created.id })
        .pipe(asUser(other), Effect.flip)
      assert.strictEqual(denied._tag, "TodoNotFound")

      yield* todos.delete({ id: created.id }).pipe(asUser(owner))
      assert.deepStrictEqual(yield* todos.list({}).pipe(asUser(owner)), [])
    }))

  it.effect("fails with TodoNotFound for an unknown id", () =>
    Effect.gen(function*() {
      const todos = yield* TodoRepository
      const userId = yield* insertUser(4, "nobody")

      const error = yield* todos.getById({ id: TodoId.make(999) })
        .pipe(asUser(userId), Effect.flip)

      assert.strictEqual(error._tag, "TodoNotFound")
    }))
})

describe("TodoFromRow", () => {
  it.effect("transforms a row into a domain Todo and back", () =>
    Effect.gen(function*() {
      const row = { id: 1, title: "Write tests", userId: 7 }

      const todo = yield* Schema.decodeEffect(TodoFromRow)(row)

      assert.deepStrictEqual(todo, {
        id: TodoId.make(1),
        title: "Write tests",
        userId: UserId.make(7)
      })
      assert.deepStrictEqual(yield* Schema.encodeEffect(TodoFromRow)(todo), row)
    }))

  it.effect("rejects a row that is not a valid domain Todo", () =>
    Effect.gen(function*() {
      const error = yield* Schema.decodeEffect(TodoFromRow)({
        id: 1,
        title: "  untrimmed  ",
        userId: 7
      }).pipe(Effect.flip)

      assert.strictEqual(error._tag, "SchemaError")
    }))
})
