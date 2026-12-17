import { AliceResponse } from "@app/alice-shared/AliceResponse"
import {
  HttpApi,
  HttpApiEndpoint,
  HttpApiGroup,
  OpenApi
} from "effect/http-api"
import { AliceRequestFromShared } from "./schema/AliceRequest.ts"
import { WebhookLogger } from "./WebhookLogger.ts"

export class AliceGroup
  extends HttpApiGroup.make("alice", { topLevel: true }).add(
    // The skill's webhook URL in the Yandex Dialogs console.
    HttpApiEndpoint.post("webhook", "/", {
      payload: AliceRequestFromShared,
      success: AliceResponse
    })
  ).middleware(WebhookLogger)
{}

export class AliceApi extends HttpApi.make("alice-test-replicant")
  .add(AliceGroup)
  .annotateMerge(OpenApi.annotations({ title: "Alice Test Replicant" }))
{}
