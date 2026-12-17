// Webhook response of an Alice skill:
// https://yandex.ru/dev/dialogs/alice/doc/ru/response
import { Schema } from "effect"

const MaxString = (max: number) => Schema.String.check(Schema.isMaxLength(max))

export class Button extends Schema.Class<Button>("Button")({
  // Sent back as the user's utterance when there is no `url`.
  title: MaxString(64),
  url: Schema.optionalKey(MaxString(1024)),
  payload: Schema.optionalKey(Schema.JsonObject),
  // Hide after the next utterance; defaults to false.
  hide: Schema.optionalKey(Schema.Boolean)
}) {}

export const CardType = Schema.Literals([
  "BigImage",
  "ItemsList",
  "ImageGallery"
])

// Fields beyond `type` depend on the card and are passed through as is, so
// this stays an open struct rather than a class.
export const Card = Schema.StructWithRest(
  Schema.Struct({ type: CardType }),
  [Schema.Record(Schema.String, Schema.Json)]
)

export class Directives extends Schema.Class<Directives>("Directives")({
  start_account_linking: Schema.optionalKey(Schema.JsonObject)
}) {}

export class Response extends Schema.Class<Response>("Response")({
  // May be empty when `tts` is set; shown instead of a card on voice devices.
  text: MaxString(1024),
  tts: Schema.optionalKey(MaxString(1024)),
  card: Schema.optionalKey(Card),
  buttons: Schema.optionalKey(Schema.Array(Button)),
  end_session: Schema.Boolean,
  directives: Schema.optionalKey(Directives)
}) {}

export class AnalyticsEvent
  extends Schema.Class<AnalyticsEvent>("AnalyticsEvent")({
    name: Schema.String,
    value: Schema.optionalKey(Schema.JsonObject)
  })
{}

class Analytics extends Schema.Class<Analytics>("Analytics")({
  events: Schema.Array(AnalyticsEvent)
}) {}

export class AliceResponse
  extends Schema.Class<AliceResponse>("AliceResponse")({
    response: Response,
    session_state: Schema.optionalKey(Schema.JsonObject),
    user_state_update: Schema.optionalKey(Schema.JsonObject),
    application_state: Schema.optionalKey(Schema.JsonObject),
    // Requires AppMetrica to be enabled in the skill settings.
    analytics: Schema.optionalKey(Analytics),
    version: Schema.Literal("1.0")
  })
{}

// A reply; `tts` is what Alice says instead of `text`, with the speech markup
// such as "sil <[300]>": https://yandex.ru/dev/dialogs/alice/doc/ru/speech-tuning
// `sessionState` comes back in the next request's `state.session`, and leaving
// it out clears it.
export const answer = (text: string, options?: {
  readonly tts?: string
  readonly endSession?: boolean
  readonly sessionState?: typeof Schema.JsonObject.Type
}) =>
  new AliceResponse({
    response: {
      text: text.slice(0, 1024),
      ...(options?.tts === undefined
        ? {}
        : { tts: options.tts.slice(0, 1024) }),
      end_session: options?.endSession ?? false
    },
    ...(options?.sessionState === undefined
      ? {}
      : { session_state: options.sessionState }),
    version: "1.0"
  })
