import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    projects: ["packages/*", "apps/server", "apps/alice-ping", "apps/alice-test-replicant"]
  }
})
