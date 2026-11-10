import * as Cloudflare from "@alchemy.run/cloudflare"
import * as Alchemy from "alchemy"
import { Effect } from "effect"
import Api from "./Api.ts"
import Web from "./Web.ts"

export default Alchemy.Stack(
  "Todos",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state()
  },
  Effect.gen(function*() {
    const api = yield* Api
    const web = yield* Web
    return { apiUrl: api.url, webUrl: web.url }
  })
)
