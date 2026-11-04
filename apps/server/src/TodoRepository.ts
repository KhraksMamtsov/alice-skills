import { type Todo, TodoId, TodoNotFound } from "@app/api-spec"
import { eq } from "drizzle-orm"
import { Array as Arr, Context, Effect, Layer, Option, Ref, Schema } from "effect"
import { DrizzleService } from "./Database.ts"
import { TodoFromRow, todos } from "./TodoRow.ts"

const decodeTodo = Schema.decodeEffect(TodoFromRow)
const decodeTodos = Schema.decodeEffect(Schema.Array(TodoFromRow))

export class TodoRepository extends Context.Service<TodoRepository, {
  readonly list: Effect.Effect<ReadonlyArray<Todo>>
  readonly getById: (id: TodoId) => Effect.Effect<Todo, TodoNotFound>
  readonly create: (title: string) => Effect.Effect<Todo>
}>()("app/TodoRepository") {
  static readonly layerMemory = Layer.effect(
    TodoRepository,
    Effect.gen(function*() {
      const todos = yield* Ref.make<ReadonlyArray<Todo>>([])
 
      return TodoRepository.of({
        list: Ref.get(todos),
        getById: (id) =>
          Ref.get(todos).pipe(
            Effect.map((items) => items.find((todo) => todo.id === id)),
            Effect.flatMap((todo) => todo ? Effect.succeed(todo) : Effect.fail(new TodoNotFound({ id })))
          ),
        create: (title) =>
          Ref.modify(todos, (items) => {
            const todo: Todo = { id: TodoId.make(items.length + 1), title }
            return [todo, [...items, todo]]
          })
      })
    })
  )

  static readonly layerDrizzle = Layer.effect(
    TodoRepository,
    Effect.gen(function*() {
      const drizzle = yield* DrizzleService

      const list = drizzle.select().from(todos).pipe(
        Effect.flatMap(decodeTodos),
        Effect.orDie,
        Effect.withSpan("TodoRepository.list")
      )

      const getById = Effect.fn("TodoRepository.getById")(
        function*(id: TodoId) {
          const rows = yield* drizzle.select().from(todos).where(eq(todos.id, id))
          return yield* Option.match(Arr.head(rows), {
            onNone: () => Effect.fail(new TodoNotFound({ id })),
            onSome: decodeTodo
          })
        },
        Effect.catchTag(["EffectDrizzleQueryError", "SchemaError"], Effect.die)
      )

      const create = Effect.fn("TodoRepository.create")(
        function*(title: string) {
          const row = yield* drizzle.insert(todos).values({ title }).returning().get()
          return yield* decodeTodo(row)
        },
        Effect.orDie
      )

      return TodoRepository.of({ list, getById, create })
    })
  )
}
