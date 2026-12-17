import { assert, describe, it } from "@effect/vitest"
import { Effect, Random } from "effect"
import * as Fallback from "../src/Fallback.ts"

describe("random", () => {
  it.effect("asks three words with three questions each, then the phrase", () =>
    Effect.gen(function*() {
      const { blocks, phrase } = yield* Fallback.random("Черная кровь")

      assert.strictEqual(phrase, "Черная кровь")
      const words = blocks.map(({ word }) => word)
      assert.lengthOf(new Set(words), 3)
      for (const { questions, word } of blocks) {
        assert.notMatch(word, /[.?]$/)
        assert.lengthOf(new Set(questions), 3)
      }
    }))

  it.effect("depends on the random seed", () =>
    Effect.gen(function*() {
      const first = yield* Fallback.random("Фраза").pipe(Random.withSeed(1))
      const second = yield* Fallback.random("Фраза").pipe(Random.withSeed(1))

      assert.deepStrictEqual(first, second)
    }))
})
