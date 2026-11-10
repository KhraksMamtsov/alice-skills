import type {
  OAuthChallenge,
  OAuthState,
  OAuthTicket,
  UserId
} from "@app/api-spec"
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core"
import { users } from "./UserRow.ts"

// A login started with `challenge`, waiting for GitHub to call back with
// `state`.
export const oauthStates = sqliteTable("oauth_states", {
  state: text().$type<OAuthState>().primaryKey(),
  challenge: text().$type<OAuthChallenge>().notNull(),
  expiresAt: integer("expires_at").notNull()
})

// A finished login, waiting for the BFF to redeem `ticket` with the verifier
// of `challenge`.
export const oauthTickets = sqliteTable("oauth_tickets", {
  ticket: text().$type<OAuthTicket>().primaryKey(),
  userId: integer("user_id").$type<UserId["Type"]>().notNull().references(
    () => users.id,
    {
      onDelete: "cascade"
    }
  ),
  challenge: text().$type<OAuthChallenge>().notNull(),
  expiresAt: integer("expires_at").notNull()
})
