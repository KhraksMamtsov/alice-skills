import { Questionnaire } from "@app/domain/Questionnaire"
import { Effect, Layer, Option } from "effect"
import { KeyValueStore } from "effect/persistence"
import {
  QuestionnaireRepository,
  QuestionnaireRepositoryContext
} from "./QuestionnaireRepository.ts"

// Questionnaires of the local server. Lost on restart.
export const layer = Layer.effect(
  QuestionnaireRepository,
  Effect.gen(function*() {
    const kv = yield* KeyValueStore.KeyValueStore
    const kvWithPrefix = KeyValueStore.prefix(kv, "questionnaire:")
    const store = KeyValueStore.toSchemaStore(
      kvWithPrefix,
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

// Node gives the repository nothing per request.
export const contextLayer = QuestionnaireRepositoryContext.noopLayer
