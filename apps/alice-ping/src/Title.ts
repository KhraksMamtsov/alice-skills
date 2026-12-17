const titlePattern = /<title[^>]*>([\s\S]*?)<\/title>/i

const namedEntities: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: "\"",
  apos: "'",
  nbsp: " ",
  laquo: "«",
  raquo: "»",
  mdash: "—",
  ndash: "–",
  hellip: "…"
}

const decodeEntities = (text: string): string =>
  text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, code: string) => {
    if (code.startsWith("#")) {
      const point = code[1] === "x" || code[1] === "X"
        ? Number.parseInt(code.slice(2), 16)
        : Number.parseInt(code.slice(1), 10)
      return point <= 0x10ffff ? String.fromCodePoint(point) : entity
    }
    return namedEntities[code.toLowerCase()] ?? entity
  })

// Long enough to recognize a site, short enough to say aloud.
const maxLength = 80

// The page's <title>, unescaped and on one line; undefined when absent or
// empty.
export const extractTitle = (html: string): string | undefined => {
  const raw = titlePattern.exec(html)?.[1]
  if (raw === undefined) {
    return undefined
  }
  const title = decodeEntities(raw).replace(/\s+/g, " ").trim()
  if (title === "") {
    return undefined
  }
  return title.length > maxLength
    ? `${title.slice(0, maxLength - 1).trimEnd()}…`
    : title
}
