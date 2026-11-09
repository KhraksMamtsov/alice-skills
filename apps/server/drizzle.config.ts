import { defineConfig } from "drizzle-kit"
import { existsSync } from "node:fs"

// drizzle-kit does not load `.env` itself.
if (existsSync(".env")) process.loadEnvFile(".env")

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db-schema",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_PATH ?? "todos.db"
  }
})
