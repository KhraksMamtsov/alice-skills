import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { UiButton } from "../src/index.ts"

describe("UiButton", () => {
  it("renders the slot and defaults to type=button", () => {
    const wrapper = mount(UiButton, { slots: { default: "Save" } })

    expect(wrapper.text()).toBe("Save")
    expect(wrapper.attributes("type")).toBe("button")
  })
})
