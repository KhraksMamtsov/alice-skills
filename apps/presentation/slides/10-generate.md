<div class="eyebrow">Приложение · apps/alice-test-replicant</div>

# `generate`

- зависит от абстрактного `LanguageModel` из `effect/ai`, не от провайдера
- ответ LLM — строка, `parse` прогоняет её через доменную схему
- таймаут и ошибки — комбинаторами: `timeout`, `catchTags`, `catch`
- `Effect.fn("…generate")` — сразу span в трейсах
