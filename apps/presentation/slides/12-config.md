<div class="eyebrow">Приложение · apps/alice-test-replicant</div>

# `Config`

Эффект чтения конфигурации на основе схем

- `Config.URL`, `Config.String`, `Config.Redacted` — типизированные значения
- `Config.withDefault` — необязательные ключи, `Config.all` — собрать объект
- `Redacted` не печатается в логах и трейсах
- источник — `ConfigProvider`: env на Node, биндинги на Worker, объект в тестах
