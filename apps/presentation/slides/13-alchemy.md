<div class="eyebrow">Инфраструктура · infra/replicant-test-cloudflare</div>

# Alchemy

Infrastructure as Code на TypeScript и Effect

- `pnpm replicant:plan` — diff кода и состояния, ничего не меняет
- `pnpm replicant:deploy` / `destroy` — применить / снести
- `--stage` — изолированная копия стека (по умолчанию `live_$USER`)
- один модуль — и ресурс на деплое, и код рантайма Worker'а
