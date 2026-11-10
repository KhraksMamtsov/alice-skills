import * as Cloudflare from "@alchemy.run/cloudflare"
import * as Output from "alchemy/Output"
import { Effect } from "effect"
import Api from "./Api.ts"
import { webName } from "./WebUrl.ts"

export default Effect.gen(function*() {
  const api = yield* Api
  return yield* Cloudflare.Website.Nuxt(
    "Web",
    Effect.map(webName, (name) => ({
      name,
      // Relative to `infra/cloudflare`, where `alchemy deploy` runs.
      rootDir: "../../apps/web",
      env: {
        // Service binding the BFF reaches the Api through, see
        // `apps/web/server/api-client/ApiClient.ts`.
        API: api,
        // Nitro overrides `runtimeConfig.public.apiBaseUrl` from this binding.
        NUXT_PUBLIC_API_BASE_URL: api.url.pipe(
          Output.mapEffect((url) =>
            url === undefined
              ? Effect.die("The Api Worker has no public URL")
              : Effect.succeed(url)
          )
        )
      }
    }))
  )
})
