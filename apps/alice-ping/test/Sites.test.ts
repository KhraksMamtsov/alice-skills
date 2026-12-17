import { assert, describe, it } from "@effect/vitest"
import { extractSites } from "../src/Sites.ts"

const names = (text: string) => extractSites(text).map((site) => site.name)

describe("extractSites", () => {
  it("finds hosts with and without www", () => {
    assert.deepStrictEqual(
      names("проверь www.yandex.ru и google.com"),
      ["www.yandex.ru", "google.com"]
    )
  })

  it("pings the root of the host over https", () => {
    assert.deepStrictEqual(
      extractSites("Открой http://GitHub.com/effect-ts, пожалуйста.").map((
        site
      ) => site.url.href),
      ["https://github.com/"]
    )
  })

  it("keeps Cyrillic names for the answer and punycode for the request", () => {
    const [site] = extractSites("а президент.рф?")
    assert.strictEqual(site?.name, "президент.рф")
    assert.strictEqual(site?.url.hostname, "xn--d1abbgf6aiiy.xn--p1ai")
  })

  it("finds sites read aloud", () => {
    assert.deepStrictEqual(
      names("пингани yandex dot com и дабл ю дабл ю дабл ю точка ya точка ру"),
      ["yandex.com", "www.ya.ru"]
    )
  })

  it("dedupes sites", () => {
    assert.deepStrictEqual(names("ya.ru, ya.ru и YA.RU"), ["ya.ru"])
  })

  it("ignores numbers, abbreviations and plain words", () => {
    assert.deepStrictEqual(
      names("версия 1.0, т.е. 16.5 и т.д. привет ping"),
      []
    )
  })
})
