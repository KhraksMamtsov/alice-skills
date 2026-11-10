import * as Alchemy from "alchemy"
import { Config, Effect } from "effect"

// Web gets a fixed name instead of a generated one, so that `Api` can derive
// the Web URL without depending on the `Web` resource, which depends on `Api`.
export const webName = Effect.gen(function*() {
  const stack = yield* Alchemy.Stack
  const stage = yield* Alchemy.Stage
  return `${stack.name}-web-${stage}`.toLowerCase().replaceAll(
    /[^a-z0-9-]/g,
    "-"
  )
})

// `https://<script>.<subdomain>.workers.dev`, as Cloudflare serves it.
export const webOrigin = Effect.gen(function*() {
  const name = yield* webName
  const subdomain = yield* Config.String("CLOUDFLARE_WORKERS_SUBDOMAIN")
  return `https://${name}.${subdomain}.workers.dev`
})
