<div class="eyebrow">Инфраструктура · infra/replicant-test-cloudflare</div>

# Stack — `alchemy.run.ts`

- **state** — где хранится состояние деплоя (`Cloudflare.state()`)
- **providers** — Layer, который умеет создавать ресурсы Cloudflare
- **тело** — `Effect.gen`, который собирает ресурсы стека
- **outputs** — `aliceTestReplicantUrl` идёт в консоль Яндекс Диалогов
