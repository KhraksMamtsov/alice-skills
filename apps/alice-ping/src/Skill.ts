import {
  type AliceRequest,
  isHelp,
  isWhatCanYouDo,
  utterance
} from "@app/alice-shared/AliceRequest"
import { answer } from "@app/alice-shared/AliceResponse"
import { Effect, Option } from "effect"
import { Pinger } from "./Pinger.ts"
import { SiteRecognizer } from "./SiteRecognizer.ts"

const hint =
  "Назовите адрес сайта, например yandex.ru, и я скажу его HTTP-статус и заголовок."

const brief =
  "Я проверяю, работают ли сайты: называю HTTP-статус и заголовок страницы. Чтобы узнать команды, скажите «Помощь»."

const help = "Назовите адрес сайта, например yandex.ru, или до пяти сайтов сразу. " +
  "Для каждого я скажу HTTP-статус и заголовок страницы. " +
  "«Недоступен» значит, что сайт не отвечает, «неизвестно» — что не успел ответить вовремя. " +
  "Чтобы выйти, скажите «Алиса, хватит»."

// Keeps the answer short enough to say aloud and inside Alice's time limit.
const maxSites = 5

// Pings the sites named in the request and lists them as
// "name — status — title".
export const reply = Effect.fn("Skill.reply")(
  function*(request: AliceRequest) {
    const pinger = yield* Pinger
    const recognizer = yield* SiteRecognizer

    if (request.session.new) {
      return answer(hint)
    }
    if (isHelp(request)) {
      return answer(help)
    }
    if (isWhatCanYouDo(request)) {
      return answer(brief)
    }

    const sites = (yield* recognizer.recognize(utterance(request))).slice(
      0,
      maxSites
    )
    if (sites.length === 0) {
      return answer("Не удалось распознать сайт.")
    }

    const lines = yield* Effect.forEach(
      sites,
      ({ name, url }) =>
        pinger.ping(url).pipe(
          Effect.map(({ status, title }) =>
            [name, String(status), ...Option.toArray(title)].join(" — ")
          ),
          Effect.catchTag("PingError", (error) =>
            Effect.succeed(
              `${name} — ${
                error.reason === "Timeout" ? "неизвестно" : "недоступен"
              }`
            ))
        ),
      { concurrency: "unbounded" }
    )
    return answer(lines.join("\n"))
  }
)
