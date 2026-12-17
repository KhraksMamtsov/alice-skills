<div class="eyebrow">Приложение · apps/alice-test-replicant</div>

# `BaselineSkill.reply` — диалог с Алисой

«Готовы?» → контрольная фраза → 9 вопросов → фраза ×3 → стабилен / нестабилен

- Алиса без состояния: храним только `index` шага в `session_state`
- анкета — в `QuestionnaireRepository` по `session_id`
- «Помощь» и «Что ты умеешь» работают на любом шаге
- LLM упала → `catchTag("BaselineError")` → вопросы из фильма
- первая ошибка в ответе заканчивает тест
