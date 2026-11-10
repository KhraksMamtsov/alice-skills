import { TodoId } from "@app/api-spec"
import { Effect, Option, Schema } from "effect"

const decodeTodoId = Schema.decodeUnknownOption(
  Schema.FiniteFromString.pipe(Schema.decodeTo(TodoId))
)

// Deleting a todo needs the session, whose token only the BFF can read.
export default defineEventHandler(async (event) => {
  assertSameOrigin(event)

  const token = getSessionToken(event)
  if (Option.isNone(token)) {
    throw createError({
      statusCode: 401,
      statusMessage: "Log in to delete todos"
    })
  }

  const id = decodeTodoId(getRouterParam(event, "id"))
  if (Option.isNone(id)) {
    throw createError({ statusCode: 400, statusMessage: "Invalid todo id" })
  }

  const deleted = await backend(
    event,
    (client) =>
      client.todos.delete({ params: { id: id.value } }).pipe(
        Effect.as(true),
        Effect.catchTag("TodoNotFound", () => Effect.succeed(false))
      ),
    token.value
  )
  if (!deleted) {
    throw createError({ statusCode: 404, statusMessage: "Todo not found" })
  }
  setResponseStatus(event, 204)
  return null
})
