import { type Todo, TodoId, TodoNotFound } from "@app/api-spec"
import { Context, Effect, Layer, Ref } from "effect"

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
}
