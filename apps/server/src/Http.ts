import { Api } from "@app/api-spec"
import { Config, Effect, Layer } from "effect"
import { HttpRouter } from "effect/http"
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api"
import { DrizzleService } from "./Database.ts"
import { TodoRepository } from "./TodoRepository.ts"

const SystemHandlers = HttpApiBuilder.group(
  Api,
  "system",
  (handlers) =>
    Effect.succeed(handlers.handleAll({
      health: () => Effect.void
    }))
)

export const TodosHandlersNoDeps = HttpApiBuilder.group(
  Api,
  "todos",
  Effect.fn(function*(handlers) {
    const todos = yield* TodoRepository

    return handlers.handleAll({
      list: () => todos.list,
      getById: ({ params }) => todos.getById(params.id),
      create: ({ payload }) => todos.create(payload.title)
    })
  })
)

const ApiRoutes = HttpApiBuilder.layer(Api, { openapiPath: "/openapi.json" }).pipe(
  Layer.provide([
    SystemHandlers,
    TodosHandlersNoDeps.pipe(
      Layer.provide(TodoRepository.layerDrizzle), Layer.provide(DrizzleService.layer))
  ])
)

const DocsRoute = HttpApiScalar.layer(Api, { path: "/docs" })

const CorsMiddleware = Layer.unwrap(Effect.gen(function*() {
  const origin = yield* Config.String("WEB_ORIGIN").pipe(Config.withDefault("http://localhost:3000"))
  return HttpRouter.cors({ allowedOrigins: [origin] })
}))

export const AllRoutes = Layer.mergeAll(ApiRoutes, DocsRoute, CorsMiddleware)
