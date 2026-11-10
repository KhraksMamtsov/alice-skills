import { AuthHandoff } from "@app/api-spec"
import { Duration, Effect, Option, Schema } from "effect"

const decodeHandoff = Schema.decodeUnknownEffect(AuthHandoff)

// The backend redirects here with a one-time ticket, which is only redeemable
// with the verifier of the browser that started the login.
export default defineEventHandler(async (event) => {
  const handoff = {
    ticket: getQuery(event).ticket,
    verifier: getCookie(event, VERIFIER_COOKIE)
  }
  deleteCookie(event, VERIFIER_COOKIE, verifierCookie)

  const session = await backend(event, (client) =>
    decodeHandoff(handoff).pipe(
      Effect.flatMap((payload) => client.auth.exchange({ payload })),
      Effect.option
    ))
  if (Option.isNone(session)) {
    return sendRedirect(event, "/?authError=session")
  }

  setCookie(event, SESSION_COOKIE, session.value.token, {
    ...sessionCookie,
    maxAge: Duration.toSeconds(session.value.expiresIn)
  })
  return sendRedirect(event, "/")
})
