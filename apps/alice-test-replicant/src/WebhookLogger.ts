import { Effect, Layer, Option, Schema } from "effect"
import { HttpServerRequest } from "effect/http"
import { HttpApiMiddleware } from "effect/http-api"

// Only what helps to follow a dialog: the body also carries the user's OAuth
// token in `session.user.access_token`.
const RequestSummary = Schema.Struct({
  session: Schema.Struct({
    session_id: Schema.String,
    message_id: Schema.Number
  }),
  request: Schema.Struct({
    type: Schema.String,
    original_utterance: Schema.optionalKey(Schema.String)
  })
})

const ResponseSummary = Schema.fromJsonString(Schema.Struct({
  response: Schema.Struct({ text: Schema.String })
}))

const decodeRequest = Schema.decodeUnknownOption(RequestSummary)
const decodeResponse = Schema.decodeUnknownOption(ResponseSummary)

// Logs each webhook call with what the user said and what the skill answered;
// requests that fail validation are logged with the cause of the 400.
export class WebhookLogger
  extends HttpApiMiddleware.Service<WebhookLogger>()(
    "alice-test-replicant/WebhookLogger"
  )
{
  static readonly layer = Layer.succeed(
    WebhookLogger,
    Effect.fnUntraced(
      function*(httpEffect) {
        const request = yield* HttpServerRequest.HttpServerRequest
        const summary = yield* request.json.pipe(
          Effect.map(decodeRequest),
          Effect.orElseSucceed(Option.none)
        )
        const annotations = Option.match(summary, {
          onNone: () => ({}),
          onSome: ({ request, session }) => ({
            sessionId: session.session_id,
            messageId: session.message_id,
            requestType: request.type
          })
        })

        return yield* httpEffect.pipe(
          Effect.tap((response) => {
            const text = response.body._tag === "Uint8Array"
              ? decodeResponse(new TextDecoder().decode(response.body.body))
              : Option.none()
            return Effect.logInfo("Alice webhook").pipe(
              Effect.annotateLogs({
                status: response.status,
                utterance: Option.getOrUndefined(Option.flatMap(
                  summary,
                  ({ request }) =>
                    Option.fromUndefinedOr(request.original_utterance)
                )),
                answer: Option.getOrUndefined(
                  Option.map(text, ({ response }) => response.text)
                )
              })
            )
          }),
          Effect.tapCause((cause) =>
            Effect.logWarning("Alice webhook failed", cause)
          ),
          Effect.annotateLogs(annotations),
          Effect.withLogSpan("alice.webhook")
        )
      }
    )
  )
}
