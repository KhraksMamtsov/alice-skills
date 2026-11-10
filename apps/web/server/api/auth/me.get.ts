import { Effect, Option } from "effect"

export default defineEventHandler(async (event) => {
  const token = getSessionToken(event)
  if (Option.isNone(token)) {
    return null
  }

  const user = await backend(
    event,
    (client) =>
      client.auth.me().pipe(
        Effect.map(Option.some),
        Effect.catchTag("Unauthorized", () => Effect.succeedNone)
      ),
    token.value
  )
  if (Option.isNone(user)) {
    deleteCookie(event, SESSION_COOKIE, sessionCookie)
    return null
  }
  return user.value
})
