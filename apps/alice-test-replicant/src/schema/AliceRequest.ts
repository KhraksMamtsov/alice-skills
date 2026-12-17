import * as Shared from "@app/alice-shared/AliceRequest"
import { Schema, SchemaTransformation } from "effect"
import { ApplicationIdSchema } from "./ApplicationId.ts"
import { SessionIdSchema } from "./SessionId.ts"
import { UserIdSchema } from "./UserId.ts"

class Application extends Schema.Class<Application>(
  "Application"
)({
  application_id: ApplicationIdSchema
}) {}

export class Session extends Schema.Class<Session>(
  "Session"
)({
  ...Shared.Session.fields,
  session_id: SessionIdSchema,
  user_id: Schema.optionalKey(UserIdSchema),
  application: Application
}) {}

// The Alice webhook body with the session ids branded.
export class AliceRequest extends Schema.Class<AliceRequest>(
  "AliceRequest"
)({
  ...Shared.AliceRequest.fields,
  session: Session
}) {}

// Decodes the shared webhook body into `AliceRequest`, checking the ids.
export const AliceRequestFromShared = Shared.AliceRequest.pipe(
  Schema.decodeTo(
    AliceRequest,
    SchemaTransformation.transform({
      decode: (request) => ({ ...request }),
      encode: (request) => new Shared.AliceRequest(request)
    })
  )
)
