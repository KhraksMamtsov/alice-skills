<div class="eyebrow">Приложение · apps/alice-test-replicant</div>

# `BaselineGenerator`

Генерация теста по контрольной фразе

- сервис с одним методом: `generate(phrase) → Effect<Questionnaire, BaselineError>`
- одна ошибка наружу, причина — в `reason`: `Failed | Unparsable | Timeout`
- ошибки — `Schema.TaggedError`, ловятся по тегу
- Алиса ждёт **4 с**: 3 с на LLM, 500 мс на хранилище
