import * as Cloudflare from "@alchemy.run/cloudflare"
import {
  QuestionnaireRepository,
  QuestionnaireRepositoryContext,
  timeout
} from "@app/alice-test-replicant/QuestionnaireRepository"
import { type SessionId } from "@app/alice-test-replicant/SessionId"
import { Questionnaire } from "@app/domain/Questionnaire"
import { RuntimeContext } from "alchemy/RuntimeContext"
import { Duration, Effect, Layer, Option, Schema } from "effect"

// Questionnaires of the replicant baseline tests in progress.
export const Questionnaires = Cloudflare.KV.Namespace("Questionnaires")

// A test lasts a few minutes; KV drops the abandoned ones.
const questionnaireTtl = Duration.hours(1)

const QuestionnaireJson = Schema.fromJsonString(Questionnaire)

const key = (sessionId: SessionId) => `questionnaire:${sessionId}`

declare module "@app/alice-test-replicant/QuestionnaireRepository" {
  interface QuestionnaireRepositoryContextAugmented {
    readonly cloudflare: RuntimeContext["Service"]
  }
}

export const layer = Layer.effect(
  QuestionnaireRepository,
  Effect.gen(function*() {
    const kv = yield* Cloudflare.KV.ReadWriteNamespace(Questionnaires)

    const save = Effect.fn("QuestionnaireRepository.save")(
      function*(sessionId: SessionId, questionnaire: Questionnaire) {
        const { cloudflare } = yield* QuestionnaireRepositoryContext
        const json = yield* Schema.encodeEffect(QuestionnaireJson)(
          questionnaire
        )
        yield* (
          kv.put(key(sessionId), json, {
            expirationTtl: Duration.toSeconds(questionnaireTtl)
          }).pipe(
            Effect.provideService(
              RuntimeContext,
              cloudflare
            )
          )
        )
      },
      Effect.orDie,
      // Answering in time matters more: the next step reports the test lost.
      Effect.timeoutOrElse({
        duration: timeout,
        orElse: () => Effect.logWarning("Saving the questionnaire timed out")
      })
    )

    // A questionnaire that no longer decodes, or does not load in time, is as
    // good as a missing one.
    const find = Effect.fn("QuestionnaireRepository.find")(
      function*(sessionId: SessionId) {
        const { cloudflare } = yield* QuestionnaireRepositoryContext
        const json = yield* (kv.get(key(sessionId)).pipe(
          Effect.provideService(RuntimeContext, cloudflare)
        ))
        if (json === null) {
          return Option.none<Questionnaire>()
        }
        return Option.some(
          yield* Schema.decodeEffect(QuestionnaireJson)(json)
        )
      },
      Effect.catchTag(
        "SchemaError",
        (error) =>
          Effect.logWarning("Undecodable questionnaire", error).pipe(
            Effect.as(Option.none())
          )
      ),
      Effect.orDie,
      Effect.timeoutOrElse({
        duration: timeout,
        orElse: () =>
          Effect.logWarning("Loading the questionnaire timed out").pipe(
            Effect.as(Option.none<Questionnaire>())
          )
      })
    )

    return QuestionnaireRepository.of({ save, find })
  })
)
