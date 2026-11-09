import {
  Api,
  Authorization,
  CurrentSession,
  SessionId,
  TodoId,
  Unauthorized,
  User,
  UserId
} from "@app/api-spec"
import { assert, layer } from "@effect/vitest"
import { Effect, Layer, Redacted } from "effect"
import { HttpClientRequest, HttpServer } from "effect/http"
import { HttpApiMiddleware, HttpApiTest } from "effect/http-api"
import { TodosHandlersNoDeps } from "../src/Http.ts"
import { TodoRepository } from "../src/TodoRepository.ts"

const alice = new User({
  id: UserId.make(1),
  login: "alice",
  name: null,
  avatarUrl: new URL("https://github.test/alice.png")
})

// Accepts only the `alice` token, so tests can tell the session apart from
// none.
const AuthorizationTest = Layer.succeed(
  Authorization,
  Authorization.of({
    bearer: (httpEffect, { credential }) =>
      Redacted.value(credential) === "alice"
        ? Effect.provideService(httpEffect, CurrentSession, {
          id: SessionId.make("a".repeat(43)),
          user: alice
        })
        : Effect.fail(new Unauthorized({ message: "Unknown test token" }))
  })
)

const TestLayer = Layer.mergeAll(
  TodosHandlersNoDeps.pipe(Layer.provide(TodoRepository.layerMemory)),
  HttpServer.layerServices
).pipe(Layer.provideMerge(AuthorizationTest))

const makeClient = HttpApiTest.groups(Api, ["todos"])

const makeClientAsAlice = makeClient.pipe(
  Effect.provide(HttpApiMiddleware.layerClient(
    Authorization,
    ({ next, request }) => next(HttpClientRequest.bearerToken(request, "alice"))
  ))
)

layer(TestLayer)("TodosApi", (it) => {
  it.effect("creates a todo on behalf of the session user and fetches it", () =>
    Effect.gen(function*() {
      const client = yield* makeClientAsAlice

      const created = yield* client.todos.create({
        payload: { title: "Write tests" }
      })
      const fetched = yield* client.todos.getById({
        params: { id: created.id }
      })

      assert.strictEqual(created.userId, alice.id)
      assert.deepStrictEqual(fetched, created)
    }))

  it.effect("rejects creating a todo without a session", () =>
    Effect.gen(function*() {
      const client = yield* makeClient

      const error = yield* client.todos.create({
        payload: { title: "Write tests" }
      }).pipe(Effect.flip)

      assert.strictEqual(error._tag, "Unauthorized")
    }))

  it.effect("lists only the session user's todos", () =>
    Effect.gen(function*() {
      const client = yield* makeClientAsAlice

      const created = yield* client.todos.create({
        payload: { title: "Mine" }
      })
      const listed = yield* client.todos.list()

      assert.deepInclude(listed, created)
      assert.isTrue(listed.every((todo) => todo.userId === alice.id))
    }))

  it.effect("rejects listing todos without a session", () =>
    Effect.gen(function*() {
      const client = yield* makeClient

      const error = yield* client.todos.list().pipe(Effect.flip)

      assert.strictEqual(error._tag, "Unauthorized")
    }))

  it.effect("deletes a todo of the session user", () =>
    Effect.gen(function*() {
      const client = yield* makeClientAsAlice
      const created = yield* client.todos.create({
        payload: { title: "Delete me" }
      })

      yield* client.todos.delete({ params: { id: created.id } })

      const error = yield* client.todos.getById({
        params: { id: created.id }
      }).pipe(Effect.flip)
      assert.strictEqual(error._tag, "TodoNotFound")
    }))

  it.effect("rejects deleting a todo without a session", () =>
    Effect.gen(function*() {
      const client = yield* makeClient

      const error = yield* client.todos.delete({
        params: { id: TodoId.make(1) }
      }).pipe(Effect.flip)

      assert.strictEqual(error._tag, "Unauthorized")
    }))

  it.effect("fails with TodoNotFound for an unknown id", () =>
    Effect.gen(function*() {
      const client = yield* makeClientAsAlice

      const error = yield* client.todos.getById({
        params: { id: TodoId.make(999) }
      }).pipe(Effect.flip)

      assert.strictEqual(error._tag, "TodoNotFound")
    }))
})
