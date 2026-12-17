import { writeSpokenUrls } from "./Spoken.ts"

// Labels of letters and digits joined by dots, ending in a letter-only TLD:
// "www.yandex.ru", "https://google.com/search", "яндекс.рф".
const hostPattern =
  /(?<![\p{L}\p{N}.-])(?:https?:\/\/)?((?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?\.)+\p{L}{2,63})(?![\p{L}\p{N}-])/giu

export interface Site {
  // As the user wrote it; `url` holds Cyrillic hosts in punycode.
  readonly name: string
  readonly url: URL
}

// Sites mentioned in the text, written or read aloud, without duplicates; each
// is pinged at `https://<host>/`.
export const extractSites = (text: string): ReadonlyArray<Site> => {
  const sites = new Map<string, Site>()
  for (const match of writeSpokenUrls(text).matchAll(hostPattern)) {
    const name = match[1]!.toLowerCase()
    const url = URL.parse(`https://${name}/`)
    if (url !== null && !sites.has(url.href)) {
      sites.set(url.href, { name, url })
    }
  }
  return [...sites.values()]
}
