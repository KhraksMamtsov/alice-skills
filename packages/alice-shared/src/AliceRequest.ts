// Incoming webhook body of an Alice skill:
// https://yandex.ru/dev/dialogs/alice/doc/ru/request
import { Schema } from "effect"

const MaxString = (max: number) => Schema.String.check(Schema.isMaxLength(max))

class Interfaces extends Schema.Class<Interfaces>("Interfaces")({
  // Each key is present when the device supports the interface.
  screen: Schema.optionalKey(Schema.JsonObject),
  account_linking: Schema.optionalKey(Schema.JsonObject),
  audio_player: Schema.optionalKey(Schema.JsonObject)
}) {}

export class Meta extends Schema.Class<Meta>("Meta")({
  locale: Schema.optionalKey(MaxString(64)),
  timezone: Schema.optionalKey(MaxString(64)),
  // Deprecated by Yandex, still sent.
  client_id: Schema.optionalKey(MaxString(1024)),
  interfaces: Interfaces
}) {}

class EntityTokens extends Schema.Class<EntityTokens>("EntityTokens")({
  start: Schema.Int,
  // Exclusive.
  end: Schema.Int
}) {}

const relative = Schema.optionalKey(Schema.Boolean)

class DateTimeValue extends Schema.Class<DateTimeValue>("DateTimeValue")({
  year: Schema.optionalKey(Schema.Int),
  year_is_relative: relative,
  month: Schema.optionalKey(Schema.Int),
  month_is_relative: relative,
  day: Schema.optionalKey(Schema.Int),
  day_is_relative: relative,
  hour: Schema.optionalKey(Schema.Int),
  hour_is_relative: relative,
  minute: Schema.optionalKey(Schema.Int),
  minute_is_relative: relative
}) {}

export class DateTimeEntity
  extends Schema.Class<DateTimeEntity>("DateTimeEntity")({
    type: Schema.tag("YANDEX.DATETIME"),
    tokens: EntityTokens,
    value: DateTimeValue
  })
{}

class FioValue extends Schema.Class<FioValue>("FioValue")({
  first_name: Schema.optionalKey(Schema.String),
  patronymic_name: Schema.optionalKey(Schema.String),
  last_name: Schema.optionalKey(Schema.String)
}) {}

export class FioEntity extends Schema.Class<FioEntity>("FioEntity")({
  type: Schema.tag("YANDEX.FIO"),
  tokens: EntityTokens,
  value: FioValue
}) {}

class GeoValue extends Schema.Class<GeoValue>("GeoValue")({
  country: Schema.optionalKey(Schema.String),
  city: Schema.optionalKey(Schema.String),
  street: Schema.optionalKey(Schema.String),
  house_number: Schema.optionalKey(Schema.String),
  airport: Schema.optionalKey(Schema.String)
}) {}

export class GeoEntity extends Schema.Class<GeoEntity>("GeoEntity")({
  type: Schema.tag("YANDEX.GEO"),
  tokens: EntityTokens,
  value: GeoValue
}) {}

class NumberEntity extends Schema.Class<NumberEntity>("NumberEntity")({
  type: Schema.tag("YANDEX.NUMBER"),
  tokens: EntityTokens,
  value: Schema.Finite
}) {}

export const Entity = Schema.Union([
  DateTimeEntity,
  FioEntity,
  GeoEntity,
  NumberEntity
])
export type Entity = typeof Entity.Type

export class Nlu extends Schema.Class<Nlu>("Nlu")({
  tokens: Schema.Array(Schema.String),
  entities: Schema.Array(Entity),
  // Custom intents of the skill, keyed by intent id.
  intents: Schema.optionalKey(Schema.JsonObject)
}) {}

export class Markup extends Schema.Class<Markup>("Markup")({
  // Yandex documents only `true`.
  dangerous_context: Schema.optionalKey(Schema.Boolean)
}) {}

export class SimpleUtterance
  extends Schema.Class<SimpleUtterance>("SimpleUtterance")({
    type: Schema.tag("SimpleUtterance"),
    // Normalized: lowercase, no punctuation, numerals as digits.
    command: Schema.String,
    // "ping" marks a health check from Yandex Dialogs.
    original_utterance: MaxString(1024),
    markup: Schema.optionalKey(Markup),
    // Payload of a pressed suggest button.
    payload: Schema.optionalKey(Schema.Json),
    nlu: Schema.optionalKey(Nlu)
  })
{}

export class ButtonPressed
  extends Schema.Class<ButtonPressed>("ButtonPressed")({
    type: Schema.tag("ButtonPressed"),
    payload: Schema.Json,
    markup: Schema.optionalKey(Markup),
    nlu: Schema.optionalKey(Nlu)
  })
{}

// Morning show pull; its fields are not used yet.
export class ShowPull extends Schema.Class<ShowPull>("ShowPull")({
  type: Schema.tag("Show.Pull")
}) {}

export const UserRequest = Schema.Union([
  SimpleUtterance,
  ButtonPressed,
  ShowPull
])
export type UserRequest = typeof UserRequest.Type

class SessionUser extends Schema.Class<SessionUser>("SessionUser")({
  user_id: Schema.String,
  access_token: Schema.optionalKey(Schema.String)
}) {}

class Application extends Schema.Class<Application>("Application")({
  application_id: MaxString(64)
}) {}

export class Session extends Schema.Class<Session>("Session")({
  message_id: Schema.Int,
  session_id: MaxString(64),
  skill_id: Schema.String,
  // Deprecated by Yandex in favour of `application.application_id`.
  user_id: Schema.optionalKey(MaxString(64)),
  // Present when the user is logged in to Yandex.
  user: Schema.optionalKey(SessionUser),
  application: Application,
  new: Schema.Boolean
}) {}

export class State extends Schema.Class<State>("State")({
  session: Schema.optionalKey(Schema.JsonObject),
  user: Schema.optionalKey(Schema.JsonObject),
  application: Schema.optionalKey(Schema.JsonObject)
}) {}

export class AliceRequest extends Schema.Class<AliceRequest>("AliceRequest")({
  meta: Meta,
  request: UserRequest,
  session: Session,
  state: Schema.optionalKey(State),
  version: Schema.String
}) {}

// What the user said or pressed.
export const utterance = ({ request }: AliceRequest): string => {
  switch (request.type) {
    case "SimpleUtterance":
      return request.original_utterance
    case "ButtonPressed":
      return request.nlu?.tokens.join(" ") ?? ""
    case "Show.Pull":
      return ""
  }
}

// Lowercase words of `text` without punctuation, "ё" read as "е".
const words = (text: string): ReadonlyArray<string> =>
  text.toLowerCase().replaceAll("ё", "е").split(/[^\p{L}\p{N}]+/u).filter(
    (word) => word !== ""
  )

// Whether Alice recognized the intent, such as the built-in "YANDEX.HELP".
const hasIntent = ({ request }: AliceRequest, intent: string): boolean =>
  request.type !== "Show.Pull" && request.nlu?.intents?.[intent] !== undefined

// "Помощь", which every skill must answer with how to use it. The text check
// covers requests without the built-in intents.
export const isHelp = (request: AliceRequest): boolean => {
  const said = words(utterance(request)).join(" ")
  return hasIntent(request, "YANDEX.HELP") || said === "помощь" ||
    said === "помоги"
}

// "Что ты умеешь", which every skill must answer with a brief of what it does.
export const isWhatCanYouDo = (request: AliceRequest): boolean =>
  hasIntent(request, "YANDEX.WHAT_CAN_YOU_DO") ||
  words(utterance(request)).join(" ").includes("что ты умеешь")
