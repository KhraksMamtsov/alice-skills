import { Brand, Schema } from "effect"

export type ControlWord = Brand.Branded<string, "ControlWord">
export const ControlWord = Brand.nominal<ControlWord>()

export const ControlWordSchema = Schema.fromBrand("ControlWord", ControlWord)(
  Schema.String
)
