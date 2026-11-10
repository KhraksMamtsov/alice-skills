import {
  OAuthChallenge,
  OAuthState,
  OAuthTicket,
  type OAuthVerifier,
  SessionId,
  type SessionToken,
  type UserId
} from "@app/api-spec"
import { and, eq, gt, lte } from "drizzle-orm"
import { Clock, Context, Duration, Effect, Layer, Option } from "effect"
import { Base64Url } from "effect/encoding"
import { createHash, randomBytes } from "node:crypto"
import { DrizzleService } from "./Database.ts"
import { oauthStates, oauthTickets } from "./db-schema/OAuthFlowRow.ts"

// Generates a random 32-byte secret of the given brand.
export const randomSecret = <A>(
  schema: { readonly make: (input: string) => A }
): Effect.Effect<A> =>
  Effect.sync(() => schema.make(Base64Url.encode(randomBytes(32))))

const sha256 = (value: string) =>
  Base64Url.encode(createHash("sha256").update(value).digest())

export const challengeOf = (verifier: OAuthVerifier): OAuthChallenge =>
  OAuthChallenge.make(sha256(verifier))

export const sessionIdOf = (token: SessionToken): SessionId =>
  SessionId.make(sha256(token))

const stateTtl = Duration.minutes(10)
const ticketTtl = Duration.minutes(1)

// Short-lived OAuth handoff state. Kept in the database, so that the steps of
// a login may be served by different Worker isolates. States and tickets can be
// taken once; expired ones are pruned on every write.
export class OAuthFlows extends Context.Service<OAuthFlows, {
  // Returns the `state` to send to GitHub.
  readonly start: (challenge: OAuthChallenge) => Effect.Effect<OAuthState>
  // Returns the challenge the flow was started with.
  readonly completeState: (
    state: OAuthState
  ) => Effect.Effect<Option.Option<OAuthChallenge>>
  readonly issueTicket: (
    userId: UserId["Type"],
    challenge: OAuthChallenge
  ) => Effect.Effect<OAuthTicket>
  // Succeeds only when SHA-256(verifier) matches the challenge of the flow.
  readonly redeemTicket: (
    ticket: OAuthTicket,
    verifier: OAuthVerifier
  ) => Effect.Effect<Option.Option<UserId["Type"]>>
}>()("app/OAuthFlows") {
  static readonly layerDrizzle = Layer.effect(
    OAuthFlows,
    Effect.gen(function*() {
      const drizzle = yield* DrizzleService

      const start = Effect.fn("OAuthFlows.start")(
        function*(challenge: OAuthChallenge) {
          const state = yield* randomSecret(OAuthState)
          const now = yield* Clock.currentTimeMillis
          yield* drizzle.delete(oauthStates).where(
            lte(oauthStates.expiresAt, now)
          )
          yield* drizzle.insert(oauthStates).values({
            state,
            challenge,
            expiresAt: now + Duration.toMillis(stateTtl)
          })
          return state
        },
        Effect.orDie
      )

      // Deleting with `RETURNING` takes the row in one statement, so a state
      // cannot be completed twice.
      const completeState = Effect.fn("OAuthFlows.completeState")(
        function*(state: OAuthState) {
          const now = yield* Clock.currentTimeMillis
          const row = yield* drizzle.delete(oauthStates)
            .where(and(
              eq(oauthStates.state, state),
              gt(oauthStates.expiresAt, now)
            ))
            .returning()
            .get()
          return Option.map(Option.fromNullishOr(row), (row) => row.challenge)
        },
        Effect.orDie
      )

      const issueTicket = Effect.fn("OAuthFlows.issueTicket")(
        function*(userId: UserId["Type"], challenge: OAuthChallenge) {
          const ticket = yield* randomSecret(OAuthTicket)
          const now = yield* Clock.currentTimeMillis
          yield* drizzle.delete(oauthTickets).where(
            lte(oauthTickets.expiresAt, now)
          )
          yield* drizzle.insert(oauthTickets).values({
            ticket,
            userId,
            challenge,
            expiresAt: now + Duration.toMillis(ticketTtl)
          })
          return ticket
        },
        Effect.orDie
      )

      // The ticket is spent even when the verifier does not match.
      const redeemTicket = Effect.fn("OAuthFlows.redeemTicket")(
        function*(ticket: OAuthTicket, verifier: OAuthVerifier) {
          const now = yield* Clock.currentTimeMillis
          const row = yield* drizzle.delete(oauthTickets)
            .where(and(
              eq(oauthTickets.ticket, ticket),
              gt(oauthTickets.expiresAt, now)
            ))
            .returning()
            .get()
          return Option.fromNullishOr(row).pipe(
            Option.filter(({ challenge }) =>
              challenge === challengeOf(verifier)
            ),
            Option.map(({ userId }) => userId)
          )
        },
        Effect.orDie
      )

      return OAuthFlows.of({ start, completeState, issueTicket, redeemTicket })
    })
  )
}
