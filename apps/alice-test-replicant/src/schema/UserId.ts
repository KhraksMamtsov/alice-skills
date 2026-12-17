import { Brand, Schema } from "effect"

// Alice `session.user_id`, at most 64 characters.
export type UserId = Brand.Branded<string, "UserId">
export const UserId = Brand.nominal<UserId>()

export const UserIdSchema = Schema.fromBrand("UserId", UserId)(
  Schema.String
)
