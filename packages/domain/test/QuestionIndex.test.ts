import { assert, describe, it } from "@effect/vitest"
import { Schema } from "effect"
import { QuestionIndexSchema } from "../src/QuestionIndex.ts"

describe("QuestionIndex", () => {
  it("brands question indexes from 0 through 8", () => {
    const isQuestionIndex = Schema.is(QuestionIndexSchema)
    assert.isTrue(isQuestionIndex(0))
    assert.isTrue(isQuestionIndex(8))
    assert.isFalse(isQuestionIndex(-1))
    assert.isFalse(isQuestionIndex(9))
    assert.isFalse(isQuestionIndex(1.5))
  })
})
