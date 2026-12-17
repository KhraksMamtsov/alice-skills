<div class="eyebrow">Инфраструктура · infra/replicant-test-cloudflare</div>

# `QuestionnaireRepository.ts`

- `Cloudflare.KV.Namespace("Questionnaires")` объявлен рядом с реализацией
- реализует порт `QuestionnaireRepository` прямо поверх `Cloudflare.KV.ReadWriteNamespace`
- `Schema.fromJsonString(Questionnaire)` — та же доменная схема кодирует в JSON и декодирует обратно
- ключ `questionnaire:<sessionId>`, TTL час — KV сам убирает брошенные анкеты
- методы KV требуют `RuntimeContext` запроса, а слой строится один раз
  - `CurrentRuntimeContext` из alchemy — контекст текущего запроса
- анкета не декодируется или не успела загрузиться → `Option.none()`
- `timeoutOrElse(500ms)` — ответ Алисе важнее
