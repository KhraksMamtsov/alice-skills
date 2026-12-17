<div class="eyebrow">Приложение · apps/alice-test-replicant</div>

# `HttpApi`

<svg class="http-api-flow" viewBox="0 0 760 190" role="img" aria-label="success и error схемы -> Endpoint (схемы + путь) -> HttpApiGroup -> HttpApi">
  <defs>
    <marker id="http-api-flow-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill="#10b981" />
    </marker>
  </defs>
  <text x="75" y="18" class="title">схемы</text>
  <text x="280" y="18" class="title">эндпоинт</text>
  <text x="485" y="18" class="title">группа</text>
  <text x="680" y="18" class="title">апи</text>
  <rect x="10" y="40" width="130" height="48" rx="8" class="box" />
  <text x="75" y="70" class="label">success</text>
  <rect x="10" y="120" width="130" height="48" rx="8" class="box" />
  <text x="75" y="150" class="label">error</text>
  <rect x="216" y="68" width="150" height="84" rx="8" class="box stack" />
  <rect x="205" y="58" width="150" height="84" rx="8" class="box" />
  <text x="280" y="94" class="label">Endpoint</text>
  <text x="280" y="114" class="note">схемы + путь</text>
  <text x="280" y="130" class="note">POST /</text>
  <rect x="421" y="68" width="130" height="84" rx="8" class="box stack" />
  <rect x="410" y="58" width="130" height="84" rx="8" class="box" />
  <text x="475" y="96" class="label">Group</text>
  <text x="475" y="118" class="note">эндпоинты</text>
  <rect x="605" y="58" width="145" height="84" rx="8" class="box brand" />
  <text x="677" y="96" class="label">HttpApi</text>
  <text x="677" y="118" class="note">группы</text>
  <line x1="140" y1="64" x2="203" y2="86" stroke="#10b981" stroke-width="2" marker-end="url(#http-api-flow-arrow)" />
  <line x1="140" y1="144" x2="203" y2="114" stroke="#10b981" stroke-width="2" marker-end="url(#http-api-flow-arrow)" />
  <line x1="366" y1="100" x2="408" y2="100" stroke="#10b981" stroke-width="2" marker-end="url(#http-api-flow-arrow)" />
  <line x1="551" y1="100" x2="603" y2="100" stroke="#10b981" stroke-width="2" marker-end="url(#http-api-flow-arrow)" />
</svg>

- веб-сервер уровня Nest / Hono / Fastify, но сначала **спецификация**
- `payload` и `success` — схемы: валидация, 400 и сериализация бесплатно
- middleware `WebhookLogger` — тоже часть спеки
- из той же спеки:
  - OpenAPI по `openapiPath`
  - UI документации: `HttpApiScalar`, `HttpApiSwagger`
  - типизированный клиент
