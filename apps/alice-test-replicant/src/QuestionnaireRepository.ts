import { Questionnaire } from "@app/domain/Questionnaire"
import { Context, Duration, Effect, Layer, Option } from "effect"
import { type SessionId } from "./schema/SessionId.ts"

// How long `save` and `find` may take: the answer after the language model,
// see `BaselineGenerator`, has to fit in the 4 seconds Alice waits.
export const timeout = Duration.millis(500)

// What a platform gives the repository for each request. Empty on Node; a
// platform augments it, e.g. the Worker adds its `RuntimeContext`.
export interface QuestionnaireRepositoryContextAugmented {}

// Provided around each request, so the routes are built once.
/** @effect-leakable-service */
export class QuestionnaireRepositoryContext extends Context.Service<
  QuestionnaireRepositoryContext,
  QuestionnaireRepositoryContextAugmented
>()("alice-test-replicant/QuestionnaireRepositoryContext") {
  static readonly noopLayer = Layer.succeed(this, this.of({}))
}

// The questionnaire generated for one Alice session.
export class QuestionnaireRepository extends Context.Service<
  QuestionnaireRepository,
  {
    readonly save: (
      sessionId: SessionId,
      questionnaire: Questionnaire
    ) => Effect.Effect<void, never, QuestionnaireRepositoryContext>
    readonly find: (
      sessionId: SessionId
    ) => Effect.Effect<
      Option.Option<Questionnaire>,
      never,
      QuestionnaireRepositoryContext
    >
  }
>()("alice-test-replicant/QuestionnaireRepository") {}
