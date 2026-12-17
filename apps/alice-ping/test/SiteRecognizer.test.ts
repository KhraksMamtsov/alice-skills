import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer } from "effect"
import { AiError, LanguageModel, type Response } from "effect/ai"
import { SiteRecognizer } from "../src/SiteRecognizer.ts"

const withModel = (
  generateText: Effect.Effect<Array<Response.PartEncoded>, AiError.AiError>
) =>
  SiteRecognizer.layerLanguageModel.pipe(
    Layer.provide(
      Layer.effect(
        LanguageModel.LanguageModel,
        LanguageModel.make({
          generateText: () => generateText,
          streamText: () => Effect.die("unused") as never
        })
      )
    )
  )

const answering = (hostnames: ReadonlyArray<string>) =>
  withModel(Effect.succeed([{
    type: "text",
    text: JSON.stringify({ hostnames })
  }]))

const recognize = (text: string) =>
  SiteRecognizer.use((recognizer) => recognizer.recognize(text)).pipe(
    Effect.map((sites) => sites.map((site) => site.name))
  )

describe("SiteRecognizer", () => {
  it.effect("returns the hostnames the model names", () =>
    Effect.gen(function*() {
      const names = yield* recognize("проверь гугл точка ком").pipe(
        Effect.provide(answering(["google.com"]))
      )
      assert.deepStrictEqual(names, ["google.com"])
    }))

  it.effect("drops what the model returns that is not a hostname", () =>
    Effect.gen(function*() {
      const names = yield* recognize("проверь гугл").pipe(
        Effect.provide(answering(["google", "https://ya.ru/path", "ya.ru"]))
      )
      assert.deepStrictEqual(names, ["ya.ru"])
    }))

  it.effect("falls back to the pattern when the model fails", () =>
    Effect.gen(function*() {
      const names = yield* recognize("yandex dot com").pipe(
        Effect.provide(withModel(Effect.fail(
          AiError.make({
            module: "Test",
            method: "generateText",
            reason: new AiError.NetworkError({
              reason: "TransportError",
              method: "POST",
              url: "https://example.test"
            })
          })
        )))
      )
      assert.deepStrictEqual(names, ["yandex.com"])
    }))
})
