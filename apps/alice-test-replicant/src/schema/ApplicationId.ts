import { Brand, Schema } from "effect"

// Alice `session.application.application_id`, at most 64 characters.
export type ApplicationId = Brand.Branded<string, "ApplicationId">
export const ApplicationId = Brand.nominal<ApplicationId>()

export const ApplicationIdSchema = Schema.fromBrand(
  "ApplicationId",
  ApplicationId
)(
  Schema.String
)
