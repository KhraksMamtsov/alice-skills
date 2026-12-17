import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    name: "alice-test-replicant",
    include: ["test/**/*.test.ts"]
  }
})
