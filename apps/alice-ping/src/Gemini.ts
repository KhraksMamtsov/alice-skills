import { OpenAiClient, OpenAiLanguageModel } from "@effect/ai-openai-compat"
import { Config, Effect, Layer, Option } from "effect"
import { FetchHttpClient } from "effect/http"

const GeminiConfig = Config.all({
  url: Config.URL("GEMINI_API_URL").pipe(
    Config.withDefault(
      new URL("https://generativelanguage.googleapis.com/v1beta/openai")
    )
  ),
  model: Config.String("GEMINI_MODEL").pipe(
    Config.withDefault("gemini-3.5-flash")
  ),
  apiKey: Config.option(Config.Redacted("GEMINI_API_KEY"))
})

// The Gemini language model when `GEMINI_API_KEY` is set, e.g. on Cloudflare,
// and none otherwise, e.g. in local development. `GEMINI_MODEL` and
// `GEMINI_API_URL` override the defaults above.
export const languageModel = Effect.map(
  GeminiConfig,
  ({ apiKey, model, url }) =>
    Option.map(apiKey, (apiKey) =>
      OpenAiLanguageModel.model(model).pipe(
        Layer.provide(
          OpenAiClient.layer({ apiKey, apiUrl: url.toString() })
        ),
        Layer.provide(FetchHttpClient.layer)
      ))
)
