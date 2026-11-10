import * as Axiom from "@alchemy.run/axiom"
import * as Alchemy from "alchemy"
import { Effect } from "effect"

// Dataset names are global to the Axiom org, so each stage gets its own.
const datasetName = (signal: string) =>
  Effect.gen(function*() {
    const stack = yield* Alchemy.Stack
    const stage = yield* Alchemy.Stage
    return `${stack.name}-${stage}-${signal}`.toLowerCase().replaceAll(
      /[^a-z0-9-]/g,
      "-"
    )
  })

export const Traces = Axiom.Dataset(
  "Traces",
  Effect.map(datasetName("traces"), (name) => ({
    name,
    kind: "otel:traces:v1" as const
  }))
)

export const Logs = Axiom.Dataset(
  "Logs",
  Effect.map(datasetName("logs"), (name) => ({
    name,
    kind: "otel:logs:v1" as const
  }))
)

// Can only ingest into the datasets above.
export const Ingest = Axiom.ApiToken(
  "Ingest",
  Effect.all([
    datasetName("ingest"),
    datasetName("traces"),
    datasetName("logs")
  ])
    .pipe(Effect.map(([name, traces, logs]) => ({
      name,
      datasetCapabilities: {
        [traces]: { ingest: ["create" as const] },
        [logs]: { ingest: ["create" as const] }
      }
    })))
)
