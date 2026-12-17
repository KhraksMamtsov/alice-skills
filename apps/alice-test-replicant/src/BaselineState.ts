import { Effect, Option, Schema } from "effect"
import * as BaselineSkillAnswer from "./BaselineSkillAnswer.ts"

// The questionnaire itself is in `QuestionnaireRepository`.
export const BaselineState = Schema.Struct({
  // Of the question waiting for an answer.
  index: Schema.Int.pipe(
    Schema.withDecodingDefaultKey(
      Effect.succeed(BaselineSkillAnswer.phraseIndex)
    )
  )
})

// Alice sends no state until the skill saves one.
export const decode = (session: unknown) =>
  Schema.decodeUnknownOption(BaselineState)(session ?? {}).pipe(
    Option.getOrElse(() => ({ index: BaselineSkillAnswer.phraseIndex }))
  )
