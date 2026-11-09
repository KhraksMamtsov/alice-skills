import { OAuthChallenge, OAuthVerifier, SessionToken } from "@app/api-spec"
import { Option, Schema } from "effect"
import * as Base64Url from "effect/encoding/Base64Url"
import type { H3Event } from "h3"
import { createHash, randomBytes } from "node:crypto"

export const SESSION_COOKIE = "session"
export const VERIFIER_COOKIE = "oauth_verifier"

const cookieDefaults = {
  httpOnly: true,
  secure: !import.meta.dev,
  sameSite: "lax"
} as const

export const sessionCookie = { ...cookieDefaults, path: "/" } as const

// Only the auth routes need the verifier, and only for the duration of a login.
export const verifierCookie = {
  ...cookieDefaults,
  path: "/api/auth",
  maxAge: 10 * 60
} as const

export const makeVerifier = (): OAuthVerifier =>
  OAuthVerifier.make(Base64Url.encode(randomBytes(32)))

export const challengeOf = (verifier: OAuthVerifier): OAuthChallenge =>
  OAuthChallenge.make(
    Base64Url.encode(createHash("sha256").update(verifier).digest())
  )

const decodeSessionToken = Schema.decodeUnknownOption(SessionToken)

// The session token from the cookie, if it is well-formed.
export const getSessionToken = (event: H3Event): Option.Option<SessionToken> =>
  decodeSessionToken(getCookie(event, SESSION_COOKIE))

// CSRF guard for cookie-authenticated mutations: browsers mark cross-site
// requests with `Sec-Fetch-Site`.
export const assertSameOrigin = (event: H3Event) => {
  const site = getRequestHeader(event, "sec-fetch-site")
  if (site !== undefined && site !== "same-origin") {
    throw createError({
      statusCode: 403,
      statusMessage: "Cross-site request rejected"
    })
  }
}
