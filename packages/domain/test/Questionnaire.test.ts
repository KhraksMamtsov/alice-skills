import { assert, describe, it } from "@effect/vitest"
import { Schema } from "effect"
import { ControlWord } from "../src/ControlWord.ts"
import { Question } from "../src/Question.ts"
import { QuestionIndexSchema } from "../src/QuestionIndex.ts"
import * as Questionnaire from "../src/Questionnaire.ts"

describe("Questionnaire", () => {
  const block = (word: ControlWord) =>
    new Questionnaire.Block({
      word,
      questions: [
        Question(`${word} 1?`),
        Question(`${word} 2?`),
        Question(`${word} 3?`)
      ]
    })
  const questionnaire = new Questionnaire
    .Questionnaire({
    blocks: [
      block(ControlWord("A")),
      block(ControlWord("B")),
      block(ControlWord("C"))
    ],
    phrase: "A B C"
  })

  const questionIndex = Schema.decodeSync(QuestionIndexSchema)

  it("finds the word and the question of each step", () => {
    assert.strictEqual(Questionnaire.word(questionnaire, questionIndex(0)), "A")
    assert.strictEqual(
      Questionnaire.question(questionnaire, questionIndex(0)),
      "A 1?"
    )
    assert.strictEqual(Questionnaire.word(questionnaire, questionIndex(4)), "B")
    assert.strictEqual(
      Questionnaire.question(questionnaire, questionIndex(4)),
      "B 2?"
    )
    assert.strictEqual(
      Questionnaire.question(questionnaire, questionIndex(8)),
      "C 3?"
    )
  })

  it("opens a block every three questions, then asks for the phrase", () => {
    assert.deepStrictEqual(
      [0, 1, 3, 6, 8].map((index) =>
        Questionnaire.isFirstOfBlock(questionIndex(index))
      ),
      [true, false, true, true, false]
    )
    assert.isFalse(Questionnaire.isPhraseStep(8))
    assert.isTrue(Questionnaire.isPhraseStep(9))
    assert.strictEqual(Questionnaire.stepCount, 10)
  })
})
