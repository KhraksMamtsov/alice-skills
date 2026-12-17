import { Clock, Context, Duration, Effect, Layer, Option, Schema } from "effect"
import {
  FetchHttpClient,
  HttpClient,
  HttpClientRequest,
  type HttpClientResponse
} from "effect/http"
import { extractTitle } from "./Title.ts"

export class PingError extends Schema.TaggedError<PingError>()("PingError", {
  url: Schema.URLFromString,
  reason: Schema.Literals(["Timeout", "Unreachable"])
}) {}

// Of the page `url` leads to, following up to `maxRedirects` redirects; a 3xx
// status when there are more.
export interface Ping {
  readonly status: number
  readonly title: Option.Option<string>
}

// Alice drops the answer after 3 seconds, and recognizing the sites takes up
// to 1.2 of them; the status and the title share this budget.
const budget = Duration.millis(1500)

const maxRedirects = 5

const charsetPattern = /charset=["']?([\w-]+)/i

// Decodes in the charset the server declares, e.g. windows-1251, if the
// runtime knows it.
const decodeBody = (response: HttpClientResponse.HttpClientResponse) =>
  Effect.map(response.arrayBuffer, (body) => {
    const charset = charsetPattern.exec(
      response.headers["content-type"] ?? ""
    )?.[1]
    try {
      return new TextDecoder(charset ?? "utf-8").decode(body)
    } catch {
      return new TextDecoder().decode(body)
    }
  })

const isHtml = (response: HttpClientResponse.HttpClientResponse) =>
  (response.headers["content-type"] ?? "").includes("text/html")

export class Pinger extends Context.Service<Pinger, {
  readonly ping: (url: URL) => Effect.Effect<Ping, PingError>
}>()("alice-ping/Pinger") {
  static readonly layer = Layer.effect(
    Pinger,
    Effect.gen(function*() {
      const client = (yield* HttpClient.HttpClient).pipe(
        // workerd's fetch sends no User-Agent, which some sites reject.
        HttpClient.mapRequest(
          HttpClientRequest.setHeader("user-agent", "alice-ping")
        ),
        HttpClient.followRedirects(maxRedirects)
      )

      const readTitle = (response: HttpClientResponse.HttpClientResponse) =>
        isHtml(response)
          ? Effect.map(
            decodeBody(response),
            (html) => Option.fromUndefinedOr(extractTitle(html))
          )
          : Effect.succeedNone

      const ping = Effect.fn("Pinger.ping")(
        function*(url: URL) {
          yield* Effect.annotateCurrentSpan({ url: url.href })
          const start = yield* Clock.currentTimeMillis

          const response = yield* client.get(url).pipe(
            Effect.timeout(budget),
            Effect.catchTags({
              TimeoutError: () =>
                Effect.fail(new PingError({ url, reason: "Timeout" })),
              HttpClientError: () =>
                Effect.fail(new PingError({ url, reason: "Unreachable" }))
            })
          )

          // Best effort: the status is worth answering with on its own.
          const elapsed = (yield* Clock.currentTimeMillis) - start
          const title = yield* readTitle(response).pipe(
            Effect.timeoutOption(
              Duration.millis(
                Math.max(0, Duration.toMillis(budget) - elapsed)
              )
            ),
            Effect.map(Option.flatten),
            Effect.orElseSucceed(Option.none)
          )

          return { status: response.status, title }
        }
      )

      return Pinger.of({ ping })
    })
  ).pipe(
    Layer.provide(FetchHttpClient.layer),
    Layer.provide(
      Layer.succeed(FetchHttpClient.RequestInit, { redirect: "follow" })
    )
  )
}
