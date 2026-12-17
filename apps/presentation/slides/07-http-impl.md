<div class="eyebrow">Приложение · apps/alice-test-replicant</div>

# `HttpApiBuilder`

- `HttpRouter` — маршрутизация запросов к обработчикам
  - иерархия `HttpApi` становится плоской: каждый эндпоинт — отдельный маршрут
- `HttpApiBuilder.layer(api)` — корень: `Layer<never, never, HttpRouter | группы>`
  - требует слои обработчиков всех групп `HttpApi`
  - «когда я запустился, все обработчики уже в контексте — я знаю, как их зарегистрировать»
- `HttpApiBuilder.group` — слой обработчиков одной группы, обработчики проверяются по спеке

<!--
- обработчик webhook только достаёт index из состояния и зовёт reply
- AllRoutes — Layer с API и /docs, готовый к запуску где угодно
- QuestionnaireRepository не предоставлен: его даёт платформа
-->
