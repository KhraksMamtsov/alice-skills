import { NodeHttpServer, NodeRuntime } from "@effect/platform-node"
import { Config, Layer } from "effect"
import { HttpRouter } from "effect/http"
import { createServer } from "node:http"
import { AllRoutes } from "./Http.ts"
import * as SqliteDatabase from "./SqliteDatabase.ts"

const HttpServerLayer = HttpRouter.serve(AllRoutes).pipe(
  Layer.provide(SqliteDatabase.layer),
  Layer.provide(NodeHttpServer.layerConfig(createServer, {
    port: Config.Port("PORT").pipe(Config.withDefault(3001))
  }))
)

Layer.launch(HttpServerLayer).pipe(NodeRuntime.runMain)
