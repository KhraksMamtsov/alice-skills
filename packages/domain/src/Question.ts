import { Brand, Schema } from "effect"

// A question asked about a control word.
export type Question = Brand.Branded<string, "Question">
export const Question = Brand.nominal<Question>()

export const QuestionSchema = Schema.fromBrand("Question", Question)(
  Schema.String
)
