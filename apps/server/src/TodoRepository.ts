import { type Todo, TodoId, TodoNotFound, UserId } from "@app/api-spec"
import { and, eq } from "drizzle-orm"
import {
  Array as Arr,
  Context,
  Effect,
  Layer,
  Option,
  Ref,
  Schema
} from "effect"
import { DrizzleService } from "./Database.ts"
import { TodoFromRow, todos } from "./db-schema/TodoRow.ts"

const decodeTodo = Schema.decodeEffect(TodoFromRow)
const decodeTodos = Schema.decodeEffect(Schema.Array(TodoFromRow))

export class TodoRepository extends Context.Service<TodoRepository, {
  readonly list: (
    args: {}
  ) => Effect.Effect<ReadonlyArray<Todo>, never, UserId>
  readonly getById: (
    args: { readonly id: TodoId }
  ) => Effect.Effect<Todo, TodoNotFound, UserId>
  readonly create: (
    args: { readonly title: string }
  ) => Effect.Effect<Todo, never, UserId>
  readonly delete: (
    args: { readonly id: TodoId }
  ) => Effect.Effect<void, TodoNotFound, UserId>
}>()("app/TodoRepository") {
  static readonly layerMemory = Layer.effect(
    TodoRepository,
    Effect.gen(function*() {
      const todos = yield* Ref.make<ReadonlyArray<Todo>>([])

      return TodoRepository.of({
        list: Effect.fn("TodoRepository.list")(function*() {
          const items = yield* Ref.get(todos)
          const userId = yield* UserId
          return items.filter((todo) => todo.userId === userId)
        }),
        getById: Effect.fn("TodoRepository.getById")(function*({ id }) {
          const items = yield* Ref.get(todos)
          const userId = yield* UserId
          const todo = items.find((todo) =>
            todo.id === id && todo.userId === userId
          )
          if (!todo) {
            return yield* new TodoNotFound({ id })
          }
          return todo
        }),
        create: Effect.fn("TodoRepository.create")(function*({ title }) {
          const userId = yield* UserId
          return yield* Ref.modify(todos, (items) => {
            const todo: Todo = {
              id: TodoId.make(items.length + 1),
              title,
              userId
            }
            return [todo, [...items, todo]]
          })
        }),
        delete: Effect.fn("TodoRepository.delete")(function*({ id }) {
          const userId = yield* UserId
          const deleted = yield* Ref.modify(todos, (items) => {
            const rest = items.filter((todo) =>
              !(todo.id === id && todo.userId === userId)
            )
            return [rest.length < items.length, rest]
          })
          if (!deleted) {
            return yield* new TodoNotFound({ id })
          }
        })
      })
    })
  )

  static readonly layerDrizzle = Layer.effect(
    TodoRepository,
    Effect.gen(function*() {
      const drizzle = yield* DrizzleService

      const list = Effect.fn("TodoRepository.list")(
        function*() {
          const userId = yield* UserId
          const rows = yield* drizzle.select().from(todos).where(
            eq(todos.userId, userId)
          )
          return yield* decodeTodos(rows)
        },
        Effect.orDie
      )

      // Another user's todo is reported as not found, so ids do not leak.
      const getById = Effect.fn("TodoRepository.getById")(
        function*({ id }: { readonly id: TodoId }) {
          const userId = yield* UserId
          const rows = yield* drizzle.select().from(todos).where(
            and(eq(todos.id, id), eq(todos.userId, userId))
          )
          return yield* Option.match(Arr.head(rows), {
            onNone: () => Effect.fail(new TodoNotFound({ id })),
            onSome: decodeTodo
          })
        },
        Effect.catchTag(["EffectDrizzleQueryError", "SchemaError"], Effect.die)
      )

      const create = Effect.fn("TodoRepository.create")(
        function*({ title }: { readonly title: string }) {
          const userId = yield* UserId
          const row = yield* drizzle.insert(todos).values({ title, userId })
            .returning().get()
          return yield* decodeTodo(row)
        },
        Effect.orDie
      )

      // Like `getById`, deleting another user's todo reports it as not found.
      const delete_ = Effect.fn("TodoRepository.delete")(
        function*({ id }: { readonly id: TodoId }) {
          const userId = yield* UserId
          const rows = yield* drizzle.delete(todos).where(
            and(eq(todos.id, id), eq(todos.userId, userId))
          ).returning({ id: todos.id })
          if (rows.length === 0) {
            return yield* new TodoNotFound({ id })
          }
        },
        Effect.catchTag("EffectDrizzleQueryError", Effect.die)
      )

      return TodoRepository.of({ list, getById, create, delete: delete_ })
    })
  )
}
