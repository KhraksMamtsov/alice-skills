// Starts the GitHub login: the verifier stays in an HttpOnly cookie, the
// backend only sees its SHA-256 challenge.
export default defineEventHandler((event) => {
  const verifier = makeVerifier()
  setCookie(event, VERIFIER_COOKIE, verifier, verifierCookie)

  const url = new URL("/auth/github", useRuntimeConfig(event).public.apiBaseUrl)
  url.searchParams.set("challenge", challengeOf(verifier))
  return sendRedirect(event, url.toString())
})
