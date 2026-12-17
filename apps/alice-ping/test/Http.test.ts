import { AliceRequest } from "@app/alice-shared/AliceRequest"
import { assert, layer } from "@effect/vitest"
import { Effect, Layer, Option } from "effect"
import { HttpServer } from "effect/http"
import { HttpApiTest } from "effect/http-api"
import { AliceApi } from "../src/Api.ts"
import { AliceHandlersNoDeps } from "../src/Http.ts"
import { type Ping, Pinger, PingError } from "../src/Pinger.ts"
import { SiteRecognizer } from "../src/SiteRecognizer.ts"
import { WebhookLogger } from "../src/WebhookLogger.ts"

const pings: Record<string, Ping> = {
  "www.yandex.ru": { status: 200, title: Option.some("Яндекс") },
  "google.com": { status: 301, title: Option.some("Google") },
  "api.example": { status: 404, title: Option.none() }
}

const PingerTest = Layer.succeed(
  Pinger,
  Pinger.of({
    ping: (url) =>
      url.hostname === "slow.example"
        ? Effect.fail(new PingError({ url, reason: "Timeout" }))
        : url.hostname in pings
        ? Effect.succeed(pings[url.hostname]!)
        : Effect.fail(new PingError({ url, reason: "Unreachable" }))
  })
)

const TestLayer = Layer.mergeAll(
  AliceHandlersNoDeps.pipe(
    Layer.provide([
      PingerTest,
      SiteRecognizer.layerPattern
    ])
  ),
  HttpServer.layerServices
).pipe(Layer.provideMerge(WebhookLogger.layer))

const makeClient = HttpApiTest.groups(AliceApi, ["alice"])

const base = {
  meta: {
    locale: "ru-RU",
    timezone: "Europe/Moscow",
    client_id: "ru.yandex.searchplugin/7.16 (none none; android 4.4.2)",
    interfaces: { screen: {}, account_linking: {}, audio_player: {} }
  },
  session: {
    message_id: 1,
    session_id: "2eac4854-fce721f3-b845abba-20d60",
    skill_id: "3ad36498-f5rd-4079-a14b-788652932056",
    application: {
      application_id:
        "47C73714B580ED2469056E71081159529FFC676A4E5B059D629A819E857DC2F8"
    },
    new: false
  },
  version: "1.0"
} as const

const utterance = (text: string): AliceRequest =>
  new AliceRequest({
    ...base,
    request: {
      type: "SimpleUtterance",
      command: text.toLowerCase(),
      original_utterance: text
    }
  })

layer(TestLayer)("AliceApi", (it) => {
  it.effect("answers with the HTTP status and title of each named site", () =>
    Effect.gen(function*() {
      const client = yield* makeClient

      const result = yield* client.webhook({
        payload: utterance("Пингани www.yandex.ru и google.com")
      })

      assert.strictEqual(
        result.response.text,
        "www.yandex.ru — 200 — Яндекс\ngoogle.com — 301 — Google"
      )
      assert.isFalse(result.response.end_session)
      assert.strictEqual(result.version, "1.0")
    }))

  it.effect("leaves out a missing title", () =>
    Effect.gen(function*() {
      const client = yield* makeClient

      const result = yield* client.webhook({
        payload: utterance("api.example")
      })

      assert.strictEqual(result.response.text, "api.example — 404")
    }))

  it.effect("tells unreachable sites apart from slow ones", () =>
    Effect.gen(function*() {
      const client = yield* makeClient

      const result = yield* client.webhook({
        payload: utterance("slow.example, nope.example")
      })

      assert.strictEqual(
        result.response.text,
        "slow.example — нет ответа\nnope.example — недоступен"
      )
    }))

  it.effect("pings the sites on a pressed button", () =>
    Effect.gen(function*() {
      const client = yield* makeClient

      const result = yield* client.webhook({
        payload: new AliceRequest({
          ...base,
          request: {
            type: "ButtonPressed",
            payload: {},
            nlu: { tokens: ["google.com"], entities: [] }
          }
        })
      })

      assert.strictEqual(result.response.text, "google.com — 301 — Google")
    }))

  it.effect("asks for a site when the text names none", () =>
    Effect.gen(function*() {
      const client = yield* makeClient

      const result = yield* client.webhook({ payload: utterance("") })

      assert.strictEqual(
        result.response.text,
        "Назовите адрес сайта, например yandex.ru, и я скажу его HTTP-статус и заголовок."
      )
    }))

  it.effect("lists the commands on help", () =>
    Effect.gen(function*() {
      const client = yield* makeClient

      const result = yield* client.webhook({ payload: utterance("Помощь") })

      assert.match(result.response.text, /^Назовите адрес сайта.*«Алиса, хватит»\.$/)
    }))

  it.effect("tells what it does", () =>
    Effect.gen(function*() {
      const client = yield* makeClient

      const result = yield* client.webhook({
        payload: utterance("Алиса, что ты умеешь?")
      })

      assert.match(result.response.text, /^Я проверяю, работают ли сайты/)
    }))
})
