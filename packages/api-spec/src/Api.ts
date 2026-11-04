import { Schema } from "effect"
// Deep imports: the "effect/http-api" barrel pulls in Swagger UI, which breaks
// the Nitro build of the web app.
import * as HttpApi from "effect/http-api/HttpApi"
import * as HttpApiEndpoint from "effect/http-api/HttpApiEndpoint"
import * as HttpApiGroup from "effect/http-api/HttpApiGroup"
import * as HttpApiSchema from "effect/http-api/HttpApiSchema"
import * as OpenApi from "effect/http-api/OpenApi"
import { Todo, TodoId, TodoNotFound, TodoTitle } from "./Todo.ts"

export class SystemApi extends HttpApiGroup.make("system", { topLevel: true }).add(
  HttpApiEndpoint.get("health", "/health", {
    success: HttpApiSchema.NoContent
  })
) {}

export class TodosApi extends HttpApiGroup.make("todos")
  .add(
    HttpApiEndpoint.get("list", "/", {
      success: Schema.Array(Todo)
    }),
    HttpApiEndpoint.get("getById", "/:id", {
      params: { id: TodoId },
      success: Todo,
      error: TodoNotFound
    }),
    HttpApiEndpoint.post("create", "/", {
      payload: Schema.Struct({ title: TodoTitle }),
      success: Todo
    })
  )
  .prefix("/todos")
{}

export class Api extends HttpApi.make("todo-api")
  .add(SystemApi)
  .add(TodosApi)
  .annotateMerge(OpenApi.annotations({ title: "Todo API" }))
{}
