import * as Axiom from "@alchemy.run/axiom"
import * as Cloudflare from "@alchemy.run/cloudflare"
import * as Alchemy from "alchemy"
import { Effect, Layer } from "effect"
import Api from "./Api.ts"
import Web from "./Web.ts"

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
    return { apiUrl: api.url, webUrl: web.url }
  })
)
