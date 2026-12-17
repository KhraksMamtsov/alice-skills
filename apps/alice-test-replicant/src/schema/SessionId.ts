import { Brand, Schema } from "effect"

// Alice `session.session_id`, at most 64 characters.
export type SessionId = Brand.Branded<string, "SessionId">
export const SessionId = Brand.nominal<SessionId>()

export const SessionIdSchema = Schema.fromBrand("SessionId", SessionId)(
  Schema.String
)
