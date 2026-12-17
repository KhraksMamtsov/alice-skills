import type { AliceResponse } from "@app/alice-shared/AliceResponse"
import { ControlWord } from "@app/domain/ControlWord"
import { Question } from "@app/domain/Question"
import { NodeHttpServer } from "@effect/platform-node"
import { assert, layer } from "@effect/vitest"
import { Effect, Layer } from "effect"
import { HttpRouter } from "effect/http"
import { HttpApiBuilder, HttpApiClient } from "effect/http-api"
import { AliceApi } from "../src/Api.ts"
import { BaselineGenerator } from "../src/BaselineGenerator.ts"
import * as BaselineSkillAnswer from "../src/BaselineSkillAnswer.ts"
import { AliceHandlers } from "../src/Http.ts"
import * as Questionnaire from "../src/Questionnaire.ts"
import {
  contextLayer as QuestionnaireRepositoryContextMemory,
  layer as QuestionnaireRepositoryMemory
} from "../src/QuestionnaireRepositoryInMemory.ts"
import { AliceRequest } from "../src/schema/AliceRequest.ts"
import { ApplicationId } from "../src/schema/ApplicationId.ts"
import { SessionId } from "../src/schema/SessionId.ts"
import { WebhookLogger } from "../src/WebhookLogger.ts"

const phrase = "Клетки внутри связаны"

const questions = (
  first: string,
  second: string,
  third: string
): [Question, Question, Question] => [
  Question(first),
  Question(second),
  Question(third)
]

// One prepared test, so the dialog does not call the language model.
const questionnaire = new Questionnaire.Questionnaire({
  blocks: [
    new Questionnaire.Block({
      word: ControlWord("Клетки"),
      questions: questions(
        "Их всех собрали вместе?",
        "Миллионы и миллиарды их?",
        "Тебя когда-нибудь арестовывали?"
      )
    }),
    new Questionnaire.Block({
      word: ControlWord("Внутри"),
      questions: questions(
        "Куда ты уходишь?",
        "Кто-нибудь не пускал тебя?",
        "У тебя есть сердце?"
      )
    }),
    new Questionnaire.Block({
      word: ControlWord("Связаны"),
      questions: questions(
        "Каково это — держать за руку?",
        "Ты тоскуешь по связи?",
        "Тебе чего-то не хватает?"
      )
    })
  ],
  phrase
})

const Generator = Layer.succeed(
  BaselineGenerator,
  BaselineGenerator.of({
    generate: () => Effect.succeed(questionnaire)
  })
)

// The skill's API on the Node server Effect listens on for tests.
const Server = HttpRouter.serve(
  HttpApiBuilder.layer(AliceApi).pipe(
    Layer.provide(AliceHandlers),
    Layer.provide([
      Generator,
      QuestionnaireRepositoryMemory,
      WebhookLogger.layer
    ])
  ),
  { disableListenLog: true }
).pipe(
  Layer.provide(QuestionnaireRepositoryContextMemory),
  Layer.provideMerge(NodeHttpServer.layerTest)
)

const request = (
  text: string,
  previous?: AliceResponse
): AliceRequest =>
  new AliceRequest({
    meta: { interfaces: {} },
    session: {
      message_id: 1,
      session_id: SessionId("2eac4854-fce721f3-b845abba-20d60"),
      skill_id: "3ad36498-f5rd-4079-a14b-788652932056",
      application: {
        application_id: ApplicationId("47C73714B580ED2469056E71081159529")
      },
      new: previous === undefined
    },
    request: {
      type: "SimpleUtterance",
      command: text.toLowerCase(),
      original_utterance: text
    },
    ...(previous?.session_state === undefined
      ? {}
      : { state: { session: previous.session_state } }),
    version: "1.0"
  })

layer(Server)("BaselineSkill over Node", (it) => {
  it.effect("walks one full test", () =>
    Effect.gen(function*() {
      const client = yield* HttpApiClient.make(AliceApi)
      const opening = request("")
      const user = BaselineSkillAnswer.userLabel(opening.session)
      const responses = [yield* client.webhook({ payload: opening })]
      const answers = [
        "Готов",
        phrase,
        ...questionnaire.blocks.flatMap((block) =>
          block.questions.map(() => block.word)
        ),
        Array<string>(Questionnaire.phraseRepeats).fill(phrase).join(" ")
      ]
      for (const text of answers) {
        responses.push(
          yield* client.webhook({
            payload: request(text, responses.at(-1))
          })
        )
      }

      const said = responses.map((response) => response.response.text)
      assert.deepStrictEqual(said, [
        `Пользователь ${user}. Приступим! Готовы?`,
        "Ваша контрольная фраза?",
        ...Array.from(
          { length: Questionnaire.stepCount },
          (_, index) => Questionnaire.ask(questionnaire, index).text
        ),
        `На этом все. Пользователь ${user} стабилен. Можете пройти за бонусом!`
      ])
      assert.strictEqual(
        responses[0]?.response.tts,
        `Пользователь ${user}. sil <[300]> Приступим! Готовы?`
      )
      assert.deepStrictEqual(responses[0]?.session_state, {
        index: BaselineSkillAnswer.readyIndex
      })
      assert.deepStrictEqual(responses[2]?.session_state, { index: 0 })
      assert.deepStrictEqual(responses.at(-2)?.session_state, {
        index: Questionnaire.stepCount - 1
      })
      assert.isFalse(responses[0]?.response.end_session)
      assert.isTrue(responses.at(-1)?.response.end_session)
    }))
})
