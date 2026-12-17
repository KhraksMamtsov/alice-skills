import { Brand, Schema } from "effect"

// One of the nine questions, before the step that asks to repeat the phrase.
export type QuestionIndex = Brand.Branded<number, "QuestionIndex">
export const QuestionIndex = Brand.check<QuestionIndex>(
  Schema.isInt(),
  Schema.isBetween({ minimum: 0, maximum: 8 })
)

export class QuestionIndexSchema extends Schema.fromBrand(
  "QuestionIndex",
  QuestionIndex
)(
  Schema.Number
) {
  public static fromNumber(number: number) {
    return Schema.decodeResult(this)(number)
  }
}
