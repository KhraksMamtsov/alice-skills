import type { AliceResponse } from "@app/alice-shared/AliceResponse"
import { ControlWord } from "@app/domain/ControlWord"
import { Question } from "@app/domain/Question"
import { Block, Questionnaire } from "@app/domain/Questionnaire"
import { assert, layer } from "@effect/vitest"
import { Effect, Layer, Option } from "effect"
import { HttpRouter, HttpServer } from "effect/http"
import { HttpApiTest } from "effect/http-api"
import { KeyValueStore } from "effect/persistence"
import { AliceApi } from "../src/Api.ts"
import { BaselineGenerator } from "../src/BaselineGenerator.ts"
import { AliceHandlers } from "../src/Http.ts"
import { QuestionnaireRepository } from "../src/QuestionnaireRepository.ts"
import { contextLayer as QuestionnaireRepositoryContextMemory } from "../src/QuestionnaireRepositoryInMemory.ts"
import { AliceRequest } from "../src/schema/AliceRequest.ts"
import { ApplicationId } from "../src/schema/ApplicationId.ts"
import { SessionId } from "../src/schema/SessionId.ts"
import { WebhookLogger } from "../src/WebhookLogger.ts"

const QuestionnaireRepositoryMemory = Layer.effect(
  QuestionnaireRepository,
  Effect.gen(function*() {
    const store = KeyValueStore.toSchemaStore(
      KeyValueStore.prefix(
        yield* KeyValueStore.KeyValueStore,
        "questionnaire:"
      ),
      Questionnaire
    )
    return QuestionnaireRepository.of({
      save: (sessionId, questionnaire) =>
        store.set(sessionId, questionnaire).pipe(Effect.orDie),
      find: (sessionId) =>
        store.get(sessionId).pipe(
          Effect.catchTag("SchemaError", () => Effect.succeed(Option.none())),
          Effect.orDie
        )
    })
  })
).pipe(Layer.provide(KeyValueStore.layerMemory))

const questions = (
  first: string,
  second: string,
  third: string
): [Question, Question, Question] => [
  Question(first),
  Question(second),
  Question(third)
]

const block = (word: string) =>
  new Block({
    word: ControlWord(word),
    questions: questions(
      `Что вы видите, когда слышите «${word}»?`,
      `Что вы помните о «${word}»?`,
      `Вас создали, чтобы вы знали «${word}»?`
    )
  })

// The language model is not part of this dialog: every phrase yields the same test.
const BaselineGeneratorFixed = Layer.succeed(
  BaselineGenerator,
  BaselineGenerator.of({
    generate: () =>
      Effect.succeed(
        new Questionnaire({
          blocks: [block("Within"), block("Cells"), block("Interlinked")],
          phrase: "Within cells interlinked"
        })
      )
  })
)

const TestLayer = Layer.mergeAll(
  AliceHandlers.pipe(
    Layer.provide([
      BaselineGeneratorFixed,
      QuestionnaireRepositoryMemory
    ]),
    HttpRouter.provideRequest(QuestionnaireRepositoryContextMemory)
  ),
  HttpServer.layerServices
).pipe(Layer.provideMerge(WebhookLogger.layer))

const makeClient = HttpApiTest.groups(AliceApi, ["alice"])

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

// Answers each response with the next text, starting a new session.
const dialog = (texts: ReadonlyArray<string>) =>
  Effect.gen(function*() {
    const client = yield* makeClient
    let response = yield* client.webhook({ payload: request("") })
    const said = [response.response.text]
    for (const text of texts) {
      response = yield* client.webhook({ payload: request(text, response) })
      said.push(response.response.text)
    }
    return { said, last: response }
  })

const answers = [
  ...Array<string>(3).fill("Within"),
  ...Array<string>(3).fill("cells"),
  ...Array<string>(3).fill("Interlinked."),
  "Within cells interlinked, within cells interlinked. Within cells interlinked!"
]

layer(TestLayer)("BaselineSkill", (it) => {
  it.effect("asks the questions of each word, then the phrase", () =>
    Effect.gen(function*() {
      const { last, said } = yield* dialog([
        "Готов",
        "Within cells interlinked",
        ...answers
      ])

      assert.strictEqual(
        said[0],
        "Пользователь 47C737. Приступим! Готовы?"
      )
      assert.deepStrictEqual(said.slice(1, 6), [
        "Ваша контрольная фраза?",
        "Within. Что вы видите, когда слышите «Within»?",
        "Что вы помните о «Within»?",
        "Вас создали, чтобы вы знали «Within»?",
        "Cells. Что вы видите, когда слышите «Cells»?"
      ])
      assert.strictEqual(
        said[11],
        "Повторите фразу 3 раза: «Within cells interlinked»."
      )
      assert.strictEqual(
        said.at(-1),
        "На этом все. Пользователь 47C737 стабилен. Можете пройти за бонусом!"
      )
      assert.isTrue(last.response.end_session)
    }))

  it.effect("fails on a wrong answer", () =>
    Effect.gen(function*() {
      const { last } = yield* dialog([
        "готова",
        "Within cells interlinked",
        "Within",
        "Interlinked"
      ])

      assert.strictEqual(
        last.response.text,
        "На этом все. Пользователь 47C737 не стабилен."
      )
      assert.isTrue(last.response.end_session)
    }))

  it.effect("asks again for an empty phrase", () =>
    Effect.gen(function*() {
      const { last } = yield* dialog(["Да, готов", "..."])

      assert.strictEqual(last.response.text, "Ваша контрольная фраза?")
    }))

  it.effect("pauses only in speech", () =>
    Effect.gen(function*() {
      const { last } = yield* dialog([])

      assert.strictEqual(
        last.response.tts,
        "Пользователь 47C737. sil <[300]> Приступим! Готовы?"
      )
      assert.strictEqual(
        last.response.text,
        "Пользователь 47C737. Приступим! Готовы?"
      )
    }))

  it.effect("ends the session when the user is not ready", () =>
    Effect.gen(function*() {
      const { last } = yield* dialog(["Не готов"])

      assert.strictEqual(
        last.response.text,
        "Возвращайтесь, когда будете готовы."
      )
      assert.isTrue(last.response.end_session)
    }))

  it.effect("explains the rules and the commands, then starts over", () =>
    Effect.gen(function*() {
      const { said } = yield* dialog(["Готов", "Помощь!", "Готов"])

      assert.match(said.at(-2)!, /^Это тест репликанта\./)
      assert.isTrue(
        said.at(-2)!.endsWith("«Алиса, хватит», чтобы выйти. Готовы?")
      )
      assert.strictEqual(said.at(-1), "Ваша контрольная фраза?")
    }))

  it.effect("tells what it does, then starts over", () =>
    Effect.gen(function*() {
      const { last } = yield* dialog(["Готов", "Что ты умеешь?"])

      assert.strictEqual(
        last.response.text,
        "Я провожу тест репликанта: по вашей контрольной фразе задаю вопросы и выясняю, стабильны ли вы. Чтобы узнать правила, скажите «Помощь». Готовы?"
      )
      assert.isFalse(last.response.end_session)
    }))
})
