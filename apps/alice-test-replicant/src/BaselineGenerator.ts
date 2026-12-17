import { Context, Duration, Effect, Layer, Option, Schema } from "effect"
import { LanguageModel, Prompt } from "effect/ai"
import * as Gemini from "./Gemini.ts"
import * as Questionnaire from "./Questionnaire.ts"

class FailedError
  extends Schema.TaggedError<FailedError>()("FailedError", {})
{}
class UnparsableError
  extends Schema.TaggedError<UnparsableError>()("UnparsableError", {})
{}
class TimeoutError
  extends Schema.TaggedError<TimeoutError>()("TimeoutError", {})
{}

export class BaselineError
  extends Schema.TaggedError<BaselineError>()("BaselineError", {
    reason: Schema.Union([
      FailedError,
      UnparsableError,
      TimeoutError
    ])
  })
{}

const instructions = `
You run a test that starts as a conversation about the user's control phrase
and slowly turns into the replicant baseline test from "Blade Runner 2049". The
examiner never explains or comments, only asks.

You receive the control phrase. Come up with 3 control words, 1 to 3 words
each, that capture its meaning: its images, associations and hidden themes, not
necessarily its own words. For each one write the word with a period, then 3
questions, each with a question mark. End with the whole phrase and a period.
Write it all on one line without spaces between sentences:

<Word 1>.<Question>?<Question>?<Question>?<Word 2>.<Question>?<Question>?<Question>?<Word 3>.<Question>?<Question>?<Question>?<Whole phrase>.

- The 9 questions are one arc. The first ones keep the mood and meaning of the
  phrase: warm if it is warm, playful if it is playful, sad if it is sad.
- Each next question drifts towards the baseline test: colder, shorter, more
  rhythmic and more personal. The questions of the second word touch memory
  and feelings, the ones of the third word are the cold baseline test hinting
  at an artificial origin ("Did they make you this way?", "Do they keep you in
  a box?").
- Each question plays on a different sense of the word: literal, bodily,
  everyday, or an association through a homonym or a similar sound.
- At most 6 words per question, none repeating another's meaning.
- No periods or question marks inside the words and questions.
- Write in the language of the control phrase.
- Output only this line, without numbering, headings or explanations.

Example for "Summer morning by the sea":

Salt.Do you taste salt on your lips?Who swam with you that summer?Do you still dream of the shore?Waves.Do the waves come back to you?Did anyone call you from the sea?Were those memories given to you?Horizon.Is there a line you cannot cross?Who decides how far you go?Did they make you this way?Summer morning by the sea.
`.trim()

// Alice drops the answer after 4 seconds. The questionnaire is then saved, see
// `QuestionnaireRepository`, and the rest is left for the network.
const timeout = Duration.seconds(3)

export class BaselineGenerator extends Context.Service<BaselineGenerator, {
  // The questionnaire for the control phrase.
  readonly generate: (
    phrase: string
  ) => Effect.Effect<Questionnaire.Questionnaire, BaselineError>
}>()("alice-test-replicant/BaselineGenerator") {
  //
  //
  static readonly layer = Layer.effect(
    this,
    Effect.gen(function*() {
      //
      const model = yield* LanguageModel.LanguageModel

      const generate = Effect.fn("BaselineGenerator.generate")(
        function*(phrase: string) {
          yield* Effect.annotateCurrentSpan({ phrase })

          const response = yield* model.generateText({
            prompt: [
              Prompt.systemMessage({ content: instructions }),
              Prompt.userMessage({
                content: [Prompt.textPart({ text: phrase })]
              })
            ]
          })

          return yield* Option.match(Questionnaire.parse(response.text), {
            onNone: () =>
              Effect.logWarning("Unparsable questionnaire", response.text).pipe(
                Effect.andThen(
                  new UnparsableError()
                )
              ),
            onSome: (result) => Effect.succeed(result)
          })
        },
        Effect.timeout(timeout),
        Effect.catchTags({
          AiError: (error) =>
            Effect.logWarning("Language model failed", error).pipe(
              Effect.andThen(
                new FailedError()
              )
            )
        }),
        Effect.catch((reason) => new BaselineError({ reason }))
      )

      return BaselineGenerator.of({ generate })
    })
  )

  static readonly layerGemini = this.layer.pipe(
    Layer.provide(Gemini.layer)
  )
}
