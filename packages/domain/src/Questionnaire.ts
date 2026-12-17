import { Option, Schema } from "effect"
import { ControlWord, ControlWordSchema } from "./ControlWord.ts"
import { type Question, QuestionSchema } from "./Question.ts"
import { type QuestionIndex } from "./QuestionIndex.ts"

const BlockSymbol: unique symbol = Symbol("Questionnaire.Block")
export class Block extends Schema.Class<Block>("Questionnaire.Block")({
  word: ControlWordSchema,
  questions: Schema.Tuple([
    QuestionSchema,
    QuestionSchema,
    QuestionSchema
  ])
}) {
  readonly [BlockSymbol] = BlockSymbol
}

const QuestionnaireSymbol: unique symbol = Symbol("Questionnaire.Questionnaire")
export class Questionnaire
  extends Schema.Class<Questionnaire>("Questionnaire")({
    blocks: Schema.Tuple([
      Block,
      Block,
      Block
    ]),
    phrase: Schema.String
  })
{
  readonly [QuestionnaireSymbol] = QuestionnaireSymbol
}

export const phraseRepeats = 3
export const wordCount = Questionnaire.fields.blocks.elements.length
export const questionsPerWord = Block.fields.questions.elements.length
export const questionCount = questionsPerWord * wordCount
export const stepCount = questionCount + 1

// Whether the step at `index` asks to repeat the phrase.
export const isPhraseStep = (index: number): boolean => index >= questionCount

// Whether the question at `index` opens its block.
export const isFirstOfBlock = (index: QuestionIndex): boolean =>
  index % questionsPerWord === 0

// The block of the question at `index`.
export const block = (
  questionnaire: Questionnaire,
  index: QuestionIndex
) => questionnaire.blocks[Math.floor(index / questionsPerWord)]!

// The control word of the question at `index`.
export const word = (
  questionnaire: Questionnaire,
  index: QuestionIndex
) => block(questionnaire, index).word

export const question = (
  questionnaire: Questionnaire,
  index: QuestionIndex
) => block(questionnaire, index).questions[index % questionsPerWord]!

export const ask = (
  questionnaire: Questionnaire,
  index: QuestionIndex
): { question: Question; word: Option.Option<ControlWord> } => {
  const question_ = question(questionnaire, index)
  if (!isFirstOfBlock(index)) {
    return { question: question_, word: Option.none() }
  }
  const word_ = word(questionnaire, index)
  return {
    question: question_,
    word: Option.some(word_)
  }
}

export const expected = (
  questionnaire: Questionnaire,
  index: QuestionIndex
) => word(questionnaire, index)
