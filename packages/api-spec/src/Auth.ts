import {  Context, Schema } from "effect"
import {Context as ContextEffect} from "@app/effect"
import * as HttpApiMiddleware from "effect/http-api/HttpApiMiddleware"
import * as HttpApiSecurity from "effect/http-api/HttpApiSecurity"

export class UserId extends ContextEffect.Mixin<UserId>("UserId")(
  Schema.Int.pipe(Schema.brand("UserId"))
) {
  declare readonly Type: typeof UserId.Type
}

export class User extends Schema.Class<User>("User")(Schema.Struct({
  id: UserId,
  login: Schema.String,
  name: Schema.NullOr(Schema.String),
  avatarUrl: Schema.URLFromString
}).pipe(
  Schema.annotate({
    title: "Encoded User",
    description: "User representation in JSON"
  })
) ){
}

// 32 random bytes or a SHA-256 digest, base64url encoded. Every secret gets its
// own brand so that one cannot be passed where another is expected.
const Base64Url256 = Schema.String.check(
  Schema.isBase64Url(),
  Schema.isBetweenLength(43, 43)
)

// Kept by the BFF in an HttpOnly cookie for the duration of a login.
export const OAuthVerifier = Base64Url256.pipe(Schema.brand("OAuthVerifier"))
export type OAuthVerifier = typeof OAuthVerifier.Type

// SHA-256 of an `OAuthVerifier`.
export const OAuthChallenge = Base64Url256.pipe(Schema.brand("OAuthChallenge"))
export type OAuthChallenge = typeof OAuthChallenge.Type

export const OAuthState = Base64Url256.pipe(Schema.brand("OAuthState"))
export type OAuthState = typeof OAuthState.Type

export const OAuthTicket = Base64Url256.pipe(Schema.brand("OAuthTicket"))
export type OAuthTicket = typeof OAuthTicket.Type

export const SessionToken = Base64Url256.pipe(Schema.brand("SessionToken"))
export type SessionToken = typeof SessionToken.Type

// SHA-256 of a `SessionToken`.
export const SessionId = Base64Url256.pipe(Schema.brand("SessionId"))
export type SessionId = typeof SessionId.Type

export class AuthHandoff extends Schema.Class<AuthHandoff>("AuthHandoff")({
  ticket: OAuthTicket,
  verifier: OAuthVerifier
}) {}

// Returned only to the BFF, which keeps the token in an HttpOnly cookie.
export class Session extends Schema.Class<Session>("Session")({
  token: SessionToken,
  expiresIn: Schema.DurationFromMillis,
  user: User
}) {}

export class Unauthorized extends Schema.TaggedError<Unauthorized>()(
  "Unauthorized",
  { message: Schema.String },
  { httpApiStatus: 401 }
) {}

export class InvalidTicket extends Schema.TaggedError<InvalidTicket>()(
  "InvalidTicket",
  {},
  { httpApiStatus: 400 }
) {}

export class CurrentSession extends Context.Service<CurrentSession, {
  readonly id: SessionId
  readonly user: User
}>()("@app/api-spec/Auth/CurrentSession") {}

export class Authorization extends HttpApiMiddleware.Service<Authorization, {
  provides: CurrentSession
}>()("@app/api-spec/Auth/Authorization", {
  security: { bearer: HttpApiSecurity.bearer },
  error: Unauthorized
}) {}
