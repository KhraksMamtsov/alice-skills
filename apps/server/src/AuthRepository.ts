import {
  Session,
  type SessionId,
  SessionToken,
  type User,
   UserId
} from "@app/api-spec"
import { and, eq, gt } from "drizzle-orm"
import {
  Array as Arr,
  Clock,
  Context,
  Duration,
  Effect,
  Layer,
  Option,
  Schema
} from "effect"
import { DrizzleService } from "./Database.ts"
import { sessions, UserFromRow, users } from "./db-schema/UserRow.ts"
import type { GitHubProfile } from "./GitHub.ts"
import { randomSecret, sessionIdOf } from "./OAuthFlows.ts"

const decodeUser = Schema.decodeEffect(UserFromRow)

const sessionTtl = Duration.days(30)

export class AuthRepository extends Context.Service<AuthRepository, {
  readonly upsertGitHubUser: (profile: GitHubProfile) => Effect.Effect<User>
  readonly createSession: (userId: UserId['Type']) => Effect.Effect<Session>
  readonly findSession: (
    token: SessionToken
  ) => Effect.Effect<
    Option.Option<{ readonly id: SessionId; readonly user: User }>
  >
  readonly deleteSession: (id: SessionId) => Effect.Effect<void>
}>()("app/AuthRepository") {
  static readonly layerDrizzle = Layer.effect(
    AuthRepository,
    Effect.gen(function*() {
      const drizzle = yield* DrizzleService

      const upsertGitHubUser = Effect.fn("AuthRepository.upsertGitHubUser")(
        function*(profile: GitHubProfile) {
          const fields = {
            login: profile.login,
            name: profile.name,
            avatarUrl: profile.avatar_url.href
          }
          const row = yield* drizzle.insert(users)
            .values({ githubId: profile.id, ...fields })
            .onConflictDoUpdate({ target: users.githubId, set: fields })
            .returning()
            .get()
          return yield* decodeUser(row)
        },
        Effect.orDie
      )

      const createSession = Effect.fn("AuthRepository.createSession")(
        function*(userId: UserId['Type']) {
          const token = yield* randomSecret(SessionToken)
          const now = yield* Clock.currentTimeMillis
          const [row] = yield* drizzle.select().from(users).where(
            eq(users.id, userId)
          )
          const user = yield* decodeUser(row)
          yield* drizzle.insert(sessions).values({
            id: sessionIdOf(token),
            userId,
            expiresAt: now + Duration.toMillis(sessionTtl)
          })
          return new Session({ token, expiresIn: sessionTtl, user })
        },
        Effect.orDie
      )

      const findSession = Effect.fn("AuthRepository.findSession")(
        function*(token: SessionToken) {
          const id = sessionIdOf(token)
          const now = yield* Clock.currentTimeMillis
          const rows = yield* drizzle.select({ user: users }).from(sessions)
            .innerJoin(users, eq(sessions.userId, users.id))
            .where(and(eq(sessions.id, id), gt(sessions.expiresAt, now)))
          return yield* Option.match(Arr.head(rows), {
            onNone: () => Effect.succeedNone,
            onSome: ({ user }) =>
              decodeUser(user).pipe(
                Effect.map((user) => Option.some({ id, user }))
              )
          })
        },
        Effect.orDie
      )

      const deleteSession = Effect.fn("AuthRepository.deleteSession")(
        function*(id: SessionId) {
          yield* drizzle.delete(sessions).where(eq(sessions.id, id))
        },
        Effect.orDie
      )

      return AuthRepository.of({
        upsertGitHubUser,
        createSession,
        findSession,
        deleteSession
      })
    })
  )
}
