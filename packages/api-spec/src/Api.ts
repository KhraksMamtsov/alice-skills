import { Schema } from "effect"
// Deep imports: the "effect/http-api" barrel pulls in Swagger UI, which breaks
// the Nitro build of the web app.
import * as HttpApi from "effect/http-api/HttpApi"
import * as HttpApiEndpoint from "effect/http-api/HttpApiEndpoint"
import * as HttpApiGroup from "effect/http-api/HttpApiGroup"
import * as HttpApiSchema from "effect/http-api/HttpApiSchema"
import * as OpenApi from "effect/http-api/OpenApi"
import {
  AuthHandoff,
  Authorization,
  InvalidTicket,
  OAuthChallenge,
  OAuthState,
  Session,
  User
} from "./Auth.ts"
import { Todo, TodoId, TodoNotFound, TodoTitle } from "./Todo.ts"

export class SystemApi
  extends HttpApiGroup.make("system", { topLevel: true }).add(
    HttpApiEndpoint.get("health", "/health", {
      success: HttpApiSchema.NoContent
    })
  )
{}

export class TodosApi extends HttpApiGroup.make("todos")
  .add(
    HttpApiEndpoint.get("list", "/", {
      success: Schema.Array(Todo)
    }).middleware(Authorization),
    HttpApiEndpoint.get("getById", "/:id", {
      params: { id: TodoId },
      success: Todo,
      error: TodoNotFound
    }).middleware(Authorization),
    HttpApiEndpoint.post("create", "/", {
      payload: Schema.Struct({ title: TodoTitle }),
      success: Todo
    }).middleware(Authorization),
    HttpApiEndpoint.delete("delete", "/:id", {
      params: { id: TodoId },
      success: HttpApiSchema.NoContent,
      error: TodoNotFound
    }).middleware(Authorization)
  )
  .prefix("/todos")
{}

// GitHub OAuth, driven by the browser through the web app's BFF:
// 1. BFF redirects to `github` with a challenge = SHA-256(verifier); the
//    verifier stays in the BFF's HttpOnly cookie.
// 2. `github` redirects to GitHub with a one-time `state`.
// 3. GitHub redirects to `githubCallback`, which exchanges the code, upserts
//    the user and redirects back to the BFF with a one-time ticket.
// 4. BFF calls `exchange` with the ticket and its verifier to obtain a session.
export class AuthApi extends HttpApiGroup.make("auth")
  .add(
    HttpApiEndpoint.get("github", "/github", {
      query: { challenge: OAuthChallenge },
      success: HttpApiSchema.Empty(302)
    }),
    HttpApiEndpoint.get("githubCallback", "/github/callback", {
      query: {
        state: OAuthState,
        code: Schema.optional(Schema.String),
        error: Schema.optional(Schema.String)
      },
      success: HttpApiSchema.Empty(302)
    }),
    HttpApiEndpoint.post("exchange", "/exchange", {
      payload: AuthHandoff,
      success: Session,
      error: InvalidTicket
    }),
    HttpApiEndpoint.get("me", "/me", {
      success: User
    }).middleware(Authorization),
    HttpApiEndpoint.post("logout", "/logout", {
      success: HttpApiSchema.NoContent
    }).middleware(Authorization)
  )
  .prefix("/auth")
{}

export class Api extends HttpApi.make("todo-api")
  .add(SystemApi)
  .add(TodosApi)
  .add(AuthApi)
  .annotateMerge(OpenApi.annotations({ title: "Todo API" }))
{}
