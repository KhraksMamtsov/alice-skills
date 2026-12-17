import * as Axiom from "@alchemy.run/axiom"
import * as Cloudflare from "@alchemy.run/cloudflare"
import * as Alchemy from "alchemy"
import { Effect, Layer } from "effect"
import * as AliceTestReplicant from "./src/AliceTestReplicant.ts"

export default Alchemy.Stack(
  "ReplicantTest",
  {
    // Only to delete the Axiom token and datasets an earlier deploy created:
    // without their provider alchemy cannot plan. Drop after the next deploy,
    // along with `@alchemy.run/axiom` in `package.json`.
    providers: Axiom.providers().pipe(
      Layer.provideMerge(Cloudflare.providers())
    ),
    state: Cloudflare.state()
  },
  Effect.gen(function*() {
    const replicant = yield* AliceTestReplicant.Worker
    return { aliceTestReplicantUrl: replicant.url }
  })
)
