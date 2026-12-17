import { AliceRequest } from "@app/alice-shared/AliceRequest"
import { AliceResponse } from "@app/alice-shared/AliceResponse"
import {
  HttpApi,
  HttpApiEndpoint,
  HttpApiGroup,
  OpenApi
} from "effect/http-api"
import { WebhookLogger } from "./WebhookLogger.ts"

export class AliceGroup
  extends HttpApiGroup.make("alice", { topLevel: true }).add(
    // The skill's webhook URL in the Yandex Dialogs console.
    HttpApiEndpoint.post("webhook", "/", {
      payload: AliceRequest,
      success: AliceResponse
    })
  ).middleware(WebhookLogger)
{}

export class AliceApi extends HttpApi.make("alice-ping")
  .add(AliceGroup)
  .annotateMerge(OpenApi.annotations({ title: "Alice Ping" }))
{}
