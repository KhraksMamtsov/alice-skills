import { type Todo, TodoId, TodoNotFound, type UserId } from "@app/api-spec"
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
    args: { readonly userId: UserId }
  ) => Effect.Effect<ReadonlyArray<Todo>>
  readonly getById: (
    args: { readonly id: TodoId; readonly userId: UserId }
  ) => Effect.Effect<Todo, TodoNotFound>
  readonly create: (
    args: { readonly title: string; readonly userId: UserId }
  ) => Effect.Effect<Todo>
  readonly delete: (
    args: { readonly id: TodoId; readonly userId: UserId }
  ) => Effect.Effect<void, TodoNotFound>
}>()("app/TodoRepository") {
  static readonly layerMemory = Layer.effect(
    TodoRepository,
    Effect.gen(function*() {
      const todos = yield* Ref.make<ReadonlyArray<Todo>>([])

      return TodoRepository.of({
        list: ({ userId }) =>
          Ref.get(todos).pipe(
            Effect.map((items) =>
              items.filter((todo) => todo.userId === userId)
            )
          ),
        getById: ({ id, userId }) =>
          Ref.get(todos).pipe(
            Effect.map((items) =>
              items.find((todo) => todo.id === id && todo.userId === userId)
            ),
            Effect.flatMap((todo) =>
              todo
                ? Effect.succeed(todo)
                : Effect.fail(new TodoNotFound({ id }))
            )
          ),
        create: ({ title, userId }) =>
          Ref.modify(todos, (items) => {
            const todo: Todo = {
              id: TodoId.make(items.length + 1),
              title,
              userId
            }
            return [todo, [...items, todo]]
          }),
        delete: ({ id, userId }) =>
          Ref.modify(todos, (items) => {
            const rest = items.filter((todo) =>
              !(todo.id === id && todo.userId === userId)
            )
            return [rest.length < items.length, rest]
          }).pipe(
            Effect.flatMap((deleted) =>
              deleted ? Effect.void : Effect.fail(new TodoNotFound({ id }))
            )
          )
      })
    })
  )

  static readonly layerDrizzle = Layer.effect(
    TodoRepository,
    Effect.gen(function*() {
      const drizzle = yield* DrizzleService

      const list = Effect.fn("TodoRepository.list")(
        function*({ userId }: { readonly userId: UserId }) {
          const rows = yield* drizzle.select().from(todos).where(
            eq(todos.userId, userId)
          )
          return yield* decodeTodos(rows)
        },
        Effect.orDie
      )

      // Another user's todo is reported as not found, so ids do not leak.
      const getById = Effect.fn("TodoRepository.getById")(
        function*(
          { id, userId }: { readonly id: TodoId; readonly userId: UserId }
        ) {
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
        function*(
          { title, userId }: { readonly title: string; readonly userId: UserId }
        ) {
          const row = yield* drizzle.insert(todos).values({ title, userId })
            .returning().get()
          return yield* decodeTodo(row)
        },
        Effect.orDie
      )

      // Like `getById`, deleting another user's todo reports it as not found.
      const delete_ = Effect.fn("TodoRepository.delete")(
        function*(
          { id, userId }: { readonly id: TodoId; readonly userId: UserId }
        ) {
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
