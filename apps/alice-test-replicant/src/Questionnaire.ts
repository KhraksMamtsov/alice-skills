// Additions to `@app/domain/Questionnaire` for the Alice skill: what Alice asks
// and expects at each step, the speech input cleanup, the language model output
// format and the template questionnaire.
import { QuestionIndexSchema } from "@app/domain/QuestionIndex"
import * as Questionnaire from "@app/domain/Questionnaire"
import { Option, Result, Schema, Tuple } from "effect"

export * from "@app/domain/Questionnaire"

// Lowercase words without punctuation, as speech recognition may write them.
export const normalize = (text: string): string =>
  text.toLowerCase().replaceAll("ё", "е").replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()

const trimPunctuation = (text: string): string =>
  text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")

// The control phrase to repeat, without the surrounding punctuation and extra
// spaces.
export const controlPhrase = (phrase: string): string =>
  trimPunctuation(phrase).replace(/\s+/g, " ")

// The word or the repeated phrase the step at `index` must be answered with.
export const expected = (
  questionnaire: Questionnaire.Questionnaire,
  index: number
): string => {
  const questionIndex = QuestionIndexSchema.fromNumber(index)
  return Result.match(questionIndex, {
    onSuccess: (questionIndex) =>
      Questionnaire.word(questionnaire, questionIndex),
    onFailure: () =>
      Array<string>(Questionnaire.phraseRepeats).fill(questionnaire.phrase)
        .join(" ")
  })
}

// What Alice shows and says at `index`: the word before its first question,
// after a pause.
export const ask = (
  questionnaire: Questionnaire.Questionnaire,
  index: number
): { readonly text: string; readonly tts: string } => {
  const questionIndex = QuestionIndexSchema.fromNumber(index)
  if (Result.isFailure(questionIndex)) {
    const text =
      `Повторите фразу ${Questionnaire.phraseRepeats} раза: «${questionnaire.phrase}».`
    return { text, tts: text }
  }

  const { question, word } = Questionnaire.ask(
    questionnaire,
    questionIndex.success
  )

  if (Option.isNone(word)) {
    return { text: question, tts: question }
  }

  return {
    text: `${word.value}. ${question}`,
    tts: `${word.value}. sil <[700]> ${question}`
  }
}

// Reads the test as the language model writes it: sentences ending in "?" are
// questions and the others are words, "Word.Question?Question?Question?" for
// each word, then the whole phrase. Takes the first three questions of each
// word; none when a word has fewer.
export const parse = (
  text: string
): Option.Option<Questionnaire.Questionnaire> => {
  const blocks: Array<{ word: string; questions: Array<string> }> = []
  for (const match of text.matchAll(/[^.?!]+[.?!]*/g)) {
    const sentence = match[0].replace(/^[\s\d.)*-]+/, "").trim()
    if (sentence.endsWith("?")) {
      blocks.at(-1)?.questions.push(sentence.replace(/\?+$/, "?"))
      continue
    }
    const word = trimPunctuation(sentence)
    if (word !== "") {
      blocks.push({ word, questions: [] })
    }
  }
  const last = blocks[Questionnaire.wordCount]
  if (
    blocks.length !== Questionnaire.wordCount + 1 || last === undefined ||
    last.questions.length ||
    blocks.some(({ questions }, index) =>
      index < Questionnaire.wordCount &&
      questions.length < Questionnaire.questionsPerWord
    )
  ) {
    return Option.none()
  }
  const block = (index: number): typeof Questionnaire.Block["Encoded"] => {
    const { questions, word } = blocks[index]!
    return {
      word,
      questions: Tuple.make(questions[0]!, questions[1]!, questions[2]!)
    }
  }
  return Schema.decodeOption(Questionnaire.Questionnaire)({
    blocks: Tuple.make(block(0), block(1), block(2)),
    phrase: last.word
  })
}
