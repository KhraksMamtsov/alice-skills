<div class="eyebrow">Домен · packages/domain</div>

# `Brand` vs primitive obsession

**Одержимость примитивами**: id, индекс и вопрос — всё `string` / `number`, и их легко перепутать местами

- `Brand.nominal` / `Brand.check` — конструктор бренда, в схему через `Schema.fromBrand`
- `Schema.brand` — бренд прямо на схеме

```ts
type QuestionIndex = Brand.Branded<number, "QuestionIndex">
const QuestionIndex = Brand.check<QuestionIndex>(
  Schema.isInt(),
  Schema.isBetween({ minimum: 0, maximum: 8 })
)

const UserId = Schema.String.pipe(Schema.brand("UserId"))

QuestionIndex.is(3) // true
QuestionIndex.result(42) // Failure<BrandError>
const index = QuestionIndex(3)
const userId = UserId.make("u-1")

// @ts-expect-error: number — не QuestionIndex
const wrong: QuestionIndex = 3
```

<!--
- бренд — номинальный тип поверх string / number: строку нельзя передать как вопрос
- Brand.nominal — просто метка, Brand.check — метка с проверкой
- QuestionIndex — целое 0..8; fromNumber возвращает Result
- Schema.fromBrand — бренд проверяется при декодировании
- в приложении так же: SessionId, UserId, ApplicationId
-->
