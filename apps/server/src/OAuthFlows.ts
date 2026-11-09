import {
  OAuthChallenge,
  OAuthState,
  OAuthTicket,
  type OAuthVerifier,
  SessionId,
  type SessionToken,
  type UserId
} from "@app/api-spec"
import { Clock, Context, Duration, Effect, Layer, Option, Ref } from "effect"
import { Base64Url } from "effect/encoding"
import { createHash, randomBytes } from "node:crypto"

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

interface Entry<A> {
  readonly value: A
  readonly expiresAt: number
}

// Keys can be taken once and expire after `ttl`; expired entries are pruned on
// every write.
const makeOneTimeStore = Effect.fnUntraced(function*<K extends string, A>(
  key: { readonly make: (input: string) => K },
  ttl: Duration.Input
) {
  const ttlMillis = Duration.toMillis(ttl)
  const entries = yield* Ref.make<ReadonlyMap<K, Entry<A>>>(new Map())

  const put = Effect.fnUntraced(function*(value: A) {
    const k = yield* randomSecret(key)
    const now = yield* Clock.currentTimeMillis
    yield* Ref.update(entries, (current) => {
      const next = new Map(
        [...current].filter(([, entry]) => entry.expiresAt > now)
      )
      return next.set(k, { value, expiresAt: now + ttlMillis })
    })
    return k
  })

  const take = Effect.fnUntraced(function*(k: K) {
    const now = yield* Clock.currentTimeMillis
    return yield* Ref.modify(entries, (current) => {
      const entry = current.get(k)
      if (entry === undefined) return [Option.none<A>(), current]
      const next = new Map(current)
      next.delete(k)
      return [
        entry.expiresAt > now ? Option.some(entry.value) : Option.none<A>(),
        next
      ]
    })
  })

  return { put, take }
})

// Short-lived OAuth handoff state. Kept in memory: a restart only aborts logins
// that are in progress.
export class OAuthFlows extends Context.Service<OAuthFlows, {
  // Returns the `state` to send to GitHub.
  readonly start: (challenge: OAuthChallenge) => Effect.Effect<OAuthState>
  // Returns the challenge the flow was started with.
  readonly completeState: (
    state: OAuthState
  ) => Effect.Effect<Option.Option<OAuthChallenge>>
  readonly issueTicket: (
    userId: UserId['Type'],
    challenge: OAuthChallenge
  ) => Effect.Effect<OAuthTicket>
  // Succeeds only when SHA-256(verifier) matches the challenge of the flow.
  readonly redeemTicket: (
    ticket: OAuthTicket,
    verifier: OAuthVerifier
  ) => Effect.Effect<Option.Option<UserId['Type']>>
}>()("app/OAuthFlows") {
  static readonly layer = Layer.effect(
    OAuthFlows,
    Effect.gen(function*() {
      const states = yield* makeOneTimeStore<OAuthState, OAuthChallenge>(
        OAuthState,
        Duration.minutes(10)
      )
      const tickets = yield* makeOneTimeStore<
        OAuthTicket,
        { readonly userId: UserId['Type']; readonly challenge: OAuthChallenge }
      >(OAuthTicket, Duration.minutes(1))

      return OAuthFlows.of({
        start: states.put,
        completeState: states.take,
        issueTicket: (userId, challenge) => tickets.put({ userId, challenge }),
        redeemTicket: (ticket, verifier) =>
          tickets.take(ticket).pipe(
            Effect.map(Option.filter(({ challenge }) =>
              challenge === challengeOf(verifier)
            )),
            Effect.map(Option.map(({ userId }) =>
              userId
            ))
          )
      })
    })
  )
}
