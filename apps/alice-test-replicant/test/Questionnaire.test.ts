import { ControlWord } from "@app/domain/ControlWord"
import { Question } from "@app/domain/Question"
import { assert, describe, it } from "@effect/vitest"
import { Option } from "effect"
import { Block, parse, Questionnaire } from "../src/Questionnaire.ts"

const questions = (
  first: string,
  second: string,
  third: string
): [Question, Question, Question] => [
  Question(first),
  Question(second),
  Question(third)
]

describe("parse", () => {
  const expected = new Questionnaire({
    blocks: [
      new Block({
        word: ControlWord("Within"),
        questions: questions(
          "Where do you go within?",
          "Has anyone locked you out?",
          "Do you have a heart?"
        )
      }),
      new Block({
        word: ControlWord("Cells"),
        questions: questions(
          "Were you ever arrested?",
          "Did you spend time in a cell?",
          "Do they keep you in a box?"
        )
      }),
      new Block({
        word: ControlWord("Interlinked"),
        questions: questions(
          "Have you held someone's hand?",
          "Do you dream of being interlinked?",
          "Have they let you feel heartbreak?"
        )
      })
    ],
    phrase: "Within cells interlinked"
  })

  it("reads the words, their questions and the phrase", () => {
    assert.deepStrictEqual(
      parse(
        "Within.Where do you go within?Has anyone locked you out?Do you have a heart?" +
          "Cells.Were you ever arrested?Did you spend time in a cell?Do they keep you in a box?" +
          "Interlinked.Have you held someone's hand?Do you dream of being interlinked?" +
          "Have they let you feel heartbreak?Within cells interlinked."
      ),
      Option.some(expected)
    )
  })

  it("allows spaces, line breaks and extra questions", () => {
    assert.deepStrictEqual(
      parse(
        "Within. Where do you go within? Has anyone locked you out? Do you have a heart?\n" +
          "Cells. Were you ever arrested? Did you spend time in a cell? Do they keep you in a box? Do they keep you in a drawer?\n" +
          "Interlinked. Have you held someone's hand? Do you dream of being interlinked? Have they let you feel heartbreak?\n" +
          "Within cells interlinked."
      ),
      Option.some(expected)
    )
  })

  it("needs three questions for each word", () => {
    assert.deepStrictEqual(
      parse("Cells.Were you ever arrested?Within cells."),
      Option.none()
    )
  })

  it("needs the phrase after three words", () => {
    assert.deepStrictEqual(
      parse("A.Q?Q?Q?B.Q?Q?Q?C.Q?Q?Q?A B C.Extra."),
      Option.none()
    )
  })
})
