import { Api, TodoId } from "@app/api-spec"
import { assert, layer } from "@effect/vitest"
import { Effect, Layer } from "effect"
import { HttpServer } from "effect/http"
import { HttpApiTest } from "effect/http-api"
import { TodosHandlersNoDeps } from "../src/Http.ts"
import { TodoRepository } from "../src/TodoRepository.ts"

const TestLayer = Layer.mergeAll(
  TodosHandlersNoDeps.pipe(Layer.provide(TodoRepository.layerMemory)),
  HttpServer.layerServices
)

const makeClient = HttpApiTest.groups(Api, ["todos"])

layer(TestLayer)("TodosApi", (it) => {
  it.effect("creates and fetches a todo", () =>
    Effect.gen(function*() {
      const client = yield* makeClient

      const created = yield* client.todos.create({ payload: { title: "Write tests" } })
      const fetched = yield* client.todos.getById({ params: { id: created.id } })

      assert.deepStrictEqual(fetched, created)
    }))

  it.effect("fails with TodoNotFound for an unknown id", () =>
    Effect.gen(function*() {
      const client = yield* makeClient

      const error = yield* client.todos.getById({ params: { id: TodoId.make(999) } }).pipe(Effect.flip)

      assert.strictEqual(error._tag, "TodoNotFound")
    }))
})
