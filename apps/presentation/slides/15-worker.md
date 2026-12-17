<div class="eyebrow">Инфраструктура · infra/replicant-test-cloudflare</div>

# Worker — `AliceTestReplicant.ts`

- `Cloudflare.Worker` — ресурс как значение: стек делает `yield* Worker`
- `env` описан через `Config`: ключ из `.env` уходит в secret Worker'а
- рантайм берёт тот же `AllRoutes`, что и Node: `fetch` — это просто `handler`
- вместо in-memory — KV-реализация `QuestionnaireRepository`, биндинг `ReadWriteNamespaceBinding`
