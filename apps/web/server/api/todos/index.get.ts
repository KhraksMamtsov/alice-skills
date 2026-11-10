import { Option } from "effect"

// Todos belong to the session user, whose token only the BFF can read.
export default defineEventHandler((event) => {
  const token = getSessionToken(event)
  if (Option.isNone(token)) {
    return []
  }

  return backend(event, (client) => client.todos.list(), token.value)
})
