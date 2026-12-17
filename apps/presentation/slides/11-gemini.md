<div class="eyebrow">Приложение · apps/alice-test-replicant</div>

# `Gemini.ts`

Реализация `LanguageModel`

- у Gemini OpenAI-совместимый API → `@effect/ai-openai-compat`
- `OpenAiLanguageModel.model` поверх `OpenAiClient` и `FetchHttpClient`
- `Layer.unwrap`: сначала читаем конфиг, потом строим Layer
- сменить провайдера = подставить другой Layer, генератор не меняется
