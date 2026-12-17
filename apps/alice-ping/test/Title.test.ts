import { assert, describe, it } from "@effect/vitest"
import { extractTitle } from "../src/Title.ts"

describe("extractTitle", () => {
  it("reads the title of a page", () => {
    assert.strictEqual(
      extractTitle(
        "<html><head><meta charset=\"utf-8\"><title>Яндекс</title></head></html>"
      ),
      "Яндекс"
    )
  })

  it("accepts attributes and any case", () => {
    assert.strictEqual(
      extractTitle("<TITLE data-rh=\"true\">GitHub</TITLE>"),
      "GitHub"
    )
  })

  it("unescapes entities and joins lines", () => {
    assert.strictEqual(
      extractTitle(
        "<title>\n  Tom &amp; Jerry &#8212; &laquo;Мультфильм&raquo; &#x2F;\n</title>"
      ),
      "Tom & Jerry — «Мультфильм» /"
    )
  })

  it("shortens long titles", () => {
    const title = extractTitle(`<title>${"a".repeat(200)}</title>`)
    assert.strictEqual(title?.length, 80)
    assert.isTrue(title?.endsWith("…"))
  })

  it("returns undefined without a title", () => {
    assert.isUndefined(extractTitle("<html><body>hi</body></html>"))
    assert.isUndefined(extractTitle("<title>   </title>"))
  })
})
