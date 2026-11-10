import { Effect, Option } from "effect"

export default defineEventHandler(async (event) => {
  assertSameOrigin(event)

  const token = getSessionToken(event)
  if (Option.isSome(token)) {
    await backend(
      event,
      (client) =>
        client.auth.logout().pipe(
          Effect.catchTag("Unauthorized", () => Effect.void)
        ),
      token.value
    )
  }
  deleteCookie(event, SESSION_COOKIE, sessionCookie)
  return sendNoContent(event)
})
