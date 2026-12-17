import {
  isHelp,
  isWhatCanYouDo,
  utterance
} from "@app/alice-shared/AliceRequest"
import { answer } from "@app/alice-shared/AliceResponse"
import * as Fallback from "@app/domain/Fallback"
import { Effect, Option } from "effect"
import { BaselineGenerator } from "./BaselineGenerator.ts"
import * as BaselineSkillAnswer from "./BaselineSkillAnswer.ts"
import * as Questionnaire from "./Questionnaire.ts"
import { QuestionnaireRepository } from "./QuestionnaireRepository.ts"
import type { AliceRequest } from "./schema/AliceRequest.ts"

// "Готов", "готова", "да" or "готовы", but not "не готов".
const isReady = (text: string) => {
  const words = Questionnaire.normalize(text).split(" ")
  return words.some((word) => word === "да" || word.startsWith("готов")) &&
    !words.includes("не")
}

const ask = (questionnaire: Questionnaire.Questionnaire, index: number) => {
  const { text, tts } = Questionnaire.ask(questionnaire, index)
  return answer(text, { tts, sessionState: { index } })
}

// Greets the user, asks for the control phrase, then walks them through the
// test. "Помощь" and "Что ты умеешь" at any step explain the test and start
// it over.
export const reply = Effect.fn("BaselineSkill.reply")(
  function*(request: AliceRequest, index: number) {
    const generator = yield* BaselineGenerator
    const repository = yield* QuestionnaireRepository
    const sessionId = request.session.session_id

    const text = utterance(request)
    if (request.session.new) {
      return BaselineSkillAnswer.greet(request)
    }
    if (isHelp(request)) {
      return BaselineSkillAnswer.help()
    }
    if (isWhatCanYouDo(request)) {
      return BaselineSkillAnswer.brief()
    }

    if (index === BaselineSkillAnswer.readyIndex) {
      return isReady(text)
        ? BaselineSkillAnswer.askForPhrase()
        : BaselineSkillAnswer.notReady()
    }

    if (index === BaselineSkillAnswer.phraseIndex) {
      if (Questionnaire.normalize(text) === "") {
        return BaselineSkillAnswer.askForPhrase()
      }
      // Asks the prepared blocks when the language model fails.
      return yield* generator.generate(text).pipe(
        Effect.catchTag(
          "BaselineError",
          ({ reason }) =>
            Effect.logWarning("Falling back to the prepared blocks", reason)
              .pipe(
                Effect.andThen(
                  Fallback.random(Questionnaire.controlPhrase(text))
                )
              )
        ),
        Effect.tap((questionnaire) =>
          repository.save(sessionId, questionnaire)
        ),
        Effect.map((questionnaire) => ask(questionnaire, 0))
      )
    }

    const questionnaire = yield* repository.find(sessionId)
    if (Option.isNone(questionnaire)) {
      return BaselineSkillAnswer.testLost()
    }
    const userName = BaselineSkillAnswer.userLabel(request.session)
    if (
      Questionnaire.normalize(text) !==
        Questionnaire.normalize(
          Questionnaire.expected(questionnaire.value, index)
        )
    ) {
      return BaselineSkillAnswer.unstable(userName)
    }
    if (index + 1 === Questionnaire.stepCount) {
      return BaselineSkillAnswer.stable(userName)
    }

    return ask(questionnaire.value, index + 1)
  }
)
