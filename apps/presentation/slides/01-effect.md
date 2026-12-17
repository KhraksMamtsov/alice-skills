<div class="eyebrow">Основы · Effect&lt;A, E, R&gt;</div>

# `Effect<A, E, R>`

<div class="formula"><code>(requirements: R) => Promise&lt;A | E&gt;</code></div>

```ts
const program = Effect.fn("program")(function*() {
  const a = yield* effectA
  const b = yield* effectB
  return [a, b] as const
})
//   Effect<A,      ErrorA,          ReqA       >
// + Effect<B,      ErrorB,          ReqB       >
// ----------------------------------------------
// = Effect<[A, B], ErrorA | ErrorB, ReqA | ReqB>
```

<!--
- A — результат, E — ожидаемые ошибки, R — requirements, нужные сервисы
- ленивый: это описание программы, запуск — отдельно
- Effect.gen + yield* читается как async / await
- ошибки и зависимости видны в типе, а не в документации
-->
