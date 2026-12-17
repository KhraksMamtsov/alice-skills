import { NodeHttpServer, NodeRuntime } from "@effect/platform-node"
import { Config, Layer } from "effect"
import { HttpRouter } from "effect/http"
import { createServer } from "node:http"
import { AllRoutes } from "./Http.ts"
import {
  contextLayer as QuestionnaireRepositoryContextInMemory,
  layer as QuestionnaireRepositoryInMemory
} from "./QuestionnaireRepositoryInMemory.ts"

const HttpServerLayer = HttpRouter.serve(AllRoutes)
  .pipe(
    Layer.provide(QuestionnaireRepositoryInMemory),
    Layer.provide(NodeHttpServer.layerConfig(createServer, {
      port: Config.Port("PORT").pipe(Config.withDefault(3003))
    })),
    Layer.provide(QuestionnaireRepositoryContextInMemory)
  )

const program = Layer.launch(HttpServerLayer)

NodeRuntime.runMain(program)
