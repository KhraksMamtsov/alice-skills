import { type SessionId, User } from "@app/api-spec"
import { createSelectSchema } from "drizzle-orm/effect-schema"
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core"
import { Schema } from "effect"

export const users = sqliteTable("users", {
  id: integer().primaryKey({ autoIncrement: true }),
  githubId: integer("github_id").notNull().unique(),
  login: text().notNull(),
  name: text(),
  avatarUrl: text("avatar_url").notNull()
})

// `id` is the SHA-256 of the session token, so a leaked database cannot be
// used to impersonate users.
export const sessions = sqliteTable("sessions", {
  id: text().$type<SessionId>().primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, {
    onDelete: "cascade"
  }),
  expiresAt: integer("expires_at").notNull()
})

export const UserRow = createSelectSchema(users)
export type UserRow = typeof UserRow.Type

// Decodes a database row into the domain `User`, dropping `githubId`.
export const UserFromRow = UserRow.pipe(Schema.decodeTo(User))
