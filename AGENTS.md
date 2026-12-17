# Project

pnpm monorepo on TypeScript and Effect v4.

- `apps/server` - HTTP server implementing the API spec; runs on Node with SQLite, or on a Cloudflare Worker with D1
- `apps/web` - Nuxt client
- `apps/alice-ping` - Yandex Alice skill that pings the sites the user names
- `apps/alice-test-replicant` - Yandex Alice skill running the replicant baseline test; keeps the questionnaires in a `KeyValueStore`
- `apps/presentation` - [Slidev](https://sli.dev) slides of the Effect workshop on `apps/alice-test-replicant`; `slides.md` imports one file per slide from `slides/`
- `packages/api-spec` - `HttpApi` definition shared by server and client
- `packages/ui` - shared Vue components
- `packages/alice-shared` - schemas of the Yandex Alice webhook request and response, shared by the Alice skills
- `packages/domain` - domain of the replicant baseline test: `Questionnaire` is three blocks of a control word and its questions plus the control phrase, with getters by step index (`apps/alice-test-replicant/src/Questionnaire.ts` mirrors it with what Alice asks and expects, the input cleanup, the language model parser and the template), `Fallback` is the film questions used when the language model fails
- `infra/cloudflare` - [alchemy](https://alchemy.run) stack deploying `apps/server` to a Cloudflare Worker with a D1 database and `apps/web` to a Nuxt Worker that gets the API URL from the stack; the Api exports traces and logs to Axiom (`src/Observability.ts`) (stack in `alchemy.run.ts`)
- `infra/replicant-test-cloudflare` - separate alchemy stack deploying `apps/alice-test-replicant` to a Cloudflare Worker with a KV namespace for the questionnaires (stack in `alchemy.run.ts`); `KVQuestionnaireRepository` is the Cloudflare KV implementation of the skill's `QuestionnaireRepository`
- `packages/unit-of-work` - Unit of Work (hello world placeholder for now)
- `packages/effect` - additions to Effect, such as ports of unmerged upstream PRs; each module mirrors the `effect` module it extends (`Context.ts` adds to `effect/Context`)

## Commands

- `pnpm dev` - run the server (:3001) and the web app (:3000)
- `pnpm test` - run Vitest across workspaces
- `pnpm lint` - run ESLint
- `pnpm typecheck` - run tsc / vue-tsc with Effect diagnostics
- `pnpm build` - build the apps with Vite
- `pnpm db:generate` - generate a Drizzle migration in `apps/server/drizzle` from the table schemas; the Node server applies pending migrations on startup, `pnpm infra:deploy` applies them to D1
- `pnpm db:studio` - open Drizzle Studio on the server database
- `pnpm infra:plan` / `pnpm infra:deploy` / `pnpm infra:destroy` - preview, deploy or remove the Cloudflare stack; reads `infra/cloudflare/.env` (see `.env.example`), `--stage` defaults to `live_$USER`
- `pnpm replicant:plan` / `pnpm replicant:deploy` / `pnpm replicant:destroy` - the same for the replicant test stack; reads `infra/replicant-test-cloudflare/.env`
- `pnpm effect:update` - pull the latest Effect sources into `repos/effect`

## Conventions

- Keep API definitions in `packages/api-spec`; it must not import server code.
- Workspace packages export TypeScript sources and are bundled by the apps.
- In `packages/api-spec` and `apps/web` import from `effect/http-api/<Module>`, not the `effect/http-api` barrel: it pulls in Swagger UI, which breaks the Nitro build.
- Use plain `Schema.Struct` for API responses: Nuxt has to serialize them from server to client.
- Server code reached from `apps/server/src/Http.ts` must run on both Node and workerd: keep Node-only modules (`node:sqlite`, `node:http`, filesystem) in `main.ts` and `SqliteDatabase.ts`.
- Stay on TypeScript 6.0: `@effect/language-service` and `typescript-eslint` do not support TS 7.

## Vendored Repositories

This project vendors external repositories under @repos/

- Use vendored repositories as read-only reference material when working with related libraries
- Prefer examples and patterns from the vendored source code over generated guesses or web search results
- Do not edit files under @repos/ unless explicitly asked
- Do not import from @repos/ - application code should continue importing from normal package dependencies

When writing Effect code, inspect @repos/effect/ for examples of idiomatic usage, tests, module structure, and API design. Treat it as the source of truth for Effect patterns.

Always read @repos/effect/LLMS.md before writing any Effect code.
