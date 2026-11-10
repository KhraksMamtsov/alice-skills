import { Option } from "effect"

// Creating a todo needs the session, whose token only the BFF can read.
export default defineEventHandler(async (event) => {
  assertSameOrigin(event)

  const token = getSessionToken(event)
  if (Option.isNone(token)) {
    throw createError({ statusCode: 401, statusMessage: "Log in to add todos" })
  }

  const { title } = await readBody<{ title: string }>(event)
  return backend(
    event,
    (client) => client.todos.create({ payload: { title } }),
    token.value
  )
})
