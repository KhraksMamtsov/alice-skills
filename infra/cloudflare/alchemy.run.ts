import * as Axiom from "@alchemy.run/axiom"
import * as Cloudflare from "@alchemy.run/cloudflare"
import * as Alchemy from "alchemy"
import { Effect, Layer } from "effect"
import AlicePing from "./src/AlicePing.ts"
import Api from "./src/Api.ts"
import Web from "./src/Web.ts"

export default Alchemy.Stack(
  "Todos",
  {
    // Axiom's providers use the `HttpClient` that Cloudflare's provide.
    providers: Axiom.providers().pipe(
      Layer.provideMerge(Cloudflare.providers())
    ),
    state: Cloudflare.state()
  },
  Effect.gen(function*() {
    const api = yield* Api
    const web = yield* Web
    const alicePing = yield* AlicePing
    return {
      apiUrl: api.url,
      webUrl: web.url,
      alicePingUrl: alicePing.url
    }
  })
)
