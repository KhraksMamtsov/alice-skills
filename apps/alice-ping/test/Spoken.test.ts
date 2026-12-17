import { assert, describe, it } from "@effect/vitest"
import { writeSpokenUrls } from "../src/Spoken.ts"

describe("writeSpokenUrls", () => {
  it("turns spoken dots into dots", () => {
    assert.strictEqual(
      writeSpokenUrls("проверь yandex dot com и google точка com"),
      "проверь yandex.com и google.com"
    )
  })

  it("maps hyphens, underscores, slashes and colons", () => {
    assert.strictEqual(
      writeSpokenUrls(
        "https двоеточие двойной слэш my дефис site точка com слэш a нижнее подчёркивание b"
      ),
      "https://my-site.com/a_b"
    )
  })

  it("spells out www and the scheme", () => {
    assert.strictEqual(
      writeSpokenUrls(
        "эйч ти ти пи эс двоеточие слэш слэш дабл ю дабл ю дабл ю точка ya точка ру"
      ),
      "https://www.ya.ru"
    )
  })

  it("maps Cyrillic top-level domains only after a dot", () => {
    assert.strictEqual(
      writeSpokenUrls("github точка ком, а сайта example нет"),
      "github.com, а сайта example нет"
    )
    assert.strictEqual(writeSpokenUrls("habr точка ком"), "habr.com")
    assert.strictEqual(writeSpokenUrls("президент точка рф"), "президент.рф")
  })

  it("leaves words that merely contain a keyword", () => {
    assert.strictEqual(
      writeSpokenUrls("точками минусовка slashdot"),
      "точками минусовка slashdot"
    )
  })
})
