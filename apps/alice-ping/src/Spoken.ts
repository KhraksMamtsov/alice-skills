// Turns URLs read aloud into written ones: "yandex dot com" -> "yandex.com",
// "эйч ти ти пи эс двоеточие слэш слэш ya точка ру" -> "https://ya.ru".

const notWordBefore = "(?<![\\p{L}\\p{N}])"
const notWordAfter = "(?![\\p{L}\\p{N}])"

const words = (variants: ReadonlyArray<string>) =>
  // Longest first, so "двойной слэш" wins over "слэш".
  [...variants].sort((a, b) => b.length - a.length).map((word) =>
    word.replaceAll(" ", "\\s+")
  ).join("|")

// Spoken separators, glued to their neighbours.
const separators: ReadonlyArray<readonly [string, ReadonlyArray<string>]> = [
  [".", ["точка", "dot", "point"]],
  ["-", ["дефис", "тире", "минус", "чёрточка", "черточка", "dash", "hyphen"]],
  ["_", [
    "нижнее подчёркивание",
    "нижнее подчеркивание",
    "подчёркивание",
    "подчеркивание",
    "underscore"
  ]],
  ["//", ["двойной слэш", "двойной слеш", "double slash"]],
  ["/", ["слэш", "слеш", "косая черта", "slash"]],
  [":", ["двоеточие", "colon"]]
]

// Whole words replaced in place.
const terms: ReadonlyArray<readonly [string, ReadonlyArray<string>]> = [
  ["www", [
    "дабл ю дабл ю дабл ю",
    "дабл в дабл в дабл в",
    "три дабл ю",
    "ве ве ве",
    "w w w"
  ]],
  ["https", ["эйч ти ти пи эс", "аш ти ти пи эс"]],
  ["http", ["эйч ти ти пи", "аш ти ти пи"]]
]

// Top-level domains as Alice spells them in Cyrillic, only right after a dot.
const topLevelDomains: ReadonlyArray<readonly [string, ReadonlyArray<string>]> =
  [
    ["ru", ["ру"]],
    ["com", ["ком"]],
    ["net", ["нет"]],
    ["org", ["орг"]],
    ["info", ["инфо"]],
    ["io", ["ио"]],
    ["dev", ["дев"]],
    ["by", ["бай"]],
    ["kz", ["кз", "ка зэ"]]
  ]

const rules: ReadonlyArray<readonly [RegExp, string]> = [
  ...terms.map(([term, variants]) =>
    [
      new RegExp(
        `${notWordBefore}(?:${words(variants)})${notWordAfter}`,
        "giu"
      ),
      term
    ] as const
  ),
  ...separators.map(([symbol, variants]) =>
    [
      new RegExp(
        `\\s*${notWordBefore}(?:${words(variants)})${notWordAfter}\\s*`,
        "giu"
      ),
      symbol
    ] as const
  ),
  ...topLevelDomains.map(([tld, variants]) =>
    [
      new RegExp(`(?<=\\.)(?:${words(variants)})${notWordAfter}`, "giu"),
      tld
    ] as const
  )
]

export const writeSpokenUrls = (text: string): string =>
  rules.reduce(
    (result, [pattern, replacement]) => result.replace(pattern, replacement),
    text
  )
