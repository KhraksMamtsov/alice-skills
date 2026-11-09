# Project

pnpm monorepo on TypeScript and Effect v4.

- `apps/server` - Node HTTP server implementing the API spec
- `apps/web` - Nuxt client
- `packages/api-spec` - `HttpApi` definition shared by server and client
- `packages/ui` - shared Vue components
- `packages/effect` - additions to Effect, such as ports of unmerged upstream PRs; each module mirrors the `effect` module it extends (`Context.ts` adds to `effect/Context`)

## Commands

- `pnpm dev` - run the server (:3001) and the web app (:3000)
- `pnpm test` - run Vitest across workspaces
- `pnpm lint` - run ESLint
- `pnpm typecheck` - run tsc / vue-tsc with Effect diagnostics
- `pnpm build` - build the apps with Vite
- `pnpm db:generate` - generate a Drizzle migration in `apps/server/drizzle` from the table schemas; the server applies pending migrations on startup
- `pnpm db:studio` - open Drizzle Studio on the server database
- `pnpm effect:update` - pull the latest Effect sources into `repos/effect`

## Conventions

- Keep API definitions in `packages/api-spec`; it must not import server code.
- Workspace packages export TypeScript sources and are bundled by the apps.
- In `packages/api-spec` and `apps/web` import from `effect/http-api/<Module>`, not the `effect/http-api` barrel: it pulls in Swagger UI, which breaks the Nitro build.
- Use plain `Schema.Struct` for API responses: Nuxt has to serialize them from server to client.
- Stay on TypeScript 6.0: `@effect/language-service` and `typescript-eslint` do not support TS 7.

## Vendored Repositories

This project vendors external repositories under @repos/

- Use vendored repositories as read-only reference material when working with related libraries
- Prefer examples and patterns from the vendored source code over generated guesses or web search results
- Do not edit files under @repos/ unless explicitly asked
- Do not import from @repos/ - application code should continue importing from normal package dependencies

When writing Effect code, inspect @repos/effect/ for examples of idiomatic usage, tests, module structure, and API design. Treat it as the source of truth for Effect patterns.

Always read @repos/effect/LLMS.md before writing any Effect code.
