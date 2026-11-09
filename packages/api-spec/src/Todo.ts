import { Schema } from "effect"
import { UserId } from "./Auth.ts"

export const TodoId = Schema.Int.pipe(Schema.brand("TodoId"))
export type TodoId = typeof TodoId.Type

export const TodoTitle = Schema.Trimmed.check(Schema.isNonEmpty())

export const Todo = Schema.Struct({
  id: TodoId,
  title: TodoTitle,
  userId: UserId
})
export type Todo = typeof Todo.Type

export class TodoNotFound extends Schema.TaggedError<TodoNotFound>()(
  "TodoNotFound",
  { id: TodoId },
  { httpApiStatus: 404 }
) {}
