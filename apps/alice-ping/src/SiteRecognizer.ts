import { Context, Duration, Effect, Layer, Option, Schema } from "effect"
import { LanguageModel } from "effect/ai"
import * as Gemini from "./Gemini.ts"
import { extractSites, type Site } from "./Sites.ts"

const Hostnames = Schema.Struct({
  hostnames: Schema.Array(Schema.String)
})

const instructions = `
You receive a phrase a user said to a voice assistant, in Russian or English,
as transcribed by speech recognition. List the websites it names as hostnames.

- Convert spoken forms to written ones: "гугл точка ком" -> "google.com",
  "яндекс ру" -> "yandex.ru", "дабл ю дабл ю дабл ю точка ya точка ру" ->
  "www.ya.ru", "my дефис site dot com" -> "my-site.com".
- Use the site's real Latin name when it has one ("гитхаб" -> "github"), and
  keep Cyrillic domains such as "президент.рф" as they are.
- Return only the hostname: no scheme, path, port or trailing dot.
- Never add sites the phrase does not name. Return an empty list when there are
  none.
`.trim()

// Alice drops the answer after 3 seconds, and the sites still need a ping.
const timeout = Duration.seconds(1.2)

export class SiteRecognizer extends Context.Service<SiteRecognizer, {
  // Sites the user named, in speech or in writing.
  readonly recognize: (text: string) => Effect.Effect<ReadonlyArray<Site>>
}>()("alice-ping/SiteRecognizer") {
  // Finds only addresses that are written out or spelled with "точка", "dot"…
  static readonly layerPattern = Layer.succeed(
    SiteRecognizer,
    SiteRecognizer.of({
      recognize: (text) => Effect.succeed(extractSites(text))
    })
  )

  // Asks the model first, and falls back to the pattern when it fails or is
  // too slow.
  static readonly layerLanguageModel = Layer.effect(
    SiteRecognizer,
    Effect.gen(function*() {
      const model = yield* LanguageModel.LanguageModel

      const recognize = Effect.fn("SiteRecognizer.recognize")(
        function*(text: string) {
          if (text.trim() === "") {
            return []
          }
          const response = yield* model.generateObject({
            objectName: "sites",
            schema: Hostnames,
            prompt: [
              { role: "system", content: instructions },
              { role: "user", content: text }
            ]
          })
          // Rejects anything the model returns that is not a hostname.
          return extractSites(response.value.hostnames.join(" "))
        },
        Effect.timeout(timeout),
        (effect, text) =>
          Effect.catch(effect, (error) =>
            Effect.logWarning(
              "Language model failed, using the pattern",
              error
            ).pipe(Effect.as(extractSites(text))))
      )

      return SiteRecognizer.of({ recognize })
    })
  )

  // Uses Gemini when it is configured, see `Gemini.languageModel`, and the
  // pattern otherwise.
  static readonly layer = Layer.unwrap(Effect.map(
    Gemini.languageModel,
    Option.match({
      onNone: () => SiteRecognizer.layerPattern,
      onSome: (model) =>
        SiteRecognizer.layerLanguageModel.pipe(Layer.provide(model))
    })
  ))
}
