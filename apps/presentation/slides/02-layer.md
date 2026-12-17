<div class="eyebrow">Основы · Layer&lt;ROut, E, RIn&gt;</div>

# `Layer<ROut, E, RIn>`

- в Effect фаза **конструкции** отделена от фазы **исполнения**
- зависимости приложения собирают из слоёв
- слои похожи на эффекты и просты в освоении

```ts
declare const layerA: Layer<A, ErrorA, B>
declare const layerB: Layer<B, ErrorB, never>

const app = Layer.provide(layerA, layerB)
//   Layer<A, ErrorA,          B    >
// + Layer<B, ErrorB,          never>
// ---------------------------------
// = Layer<A, ErrorA | ErrorB, never>
```

<!--
Effect для зависимостей.

- рецепт: как собрать сервисы ROut из сервисов RIn
- сервис = Context.Service (интерфейс) + Layer (реализация)
- Layer.provide подставляет зависимости, Layer.mergeAll объединяет
- сервис строится один раз и шарится всеми, кому нужен
-->
