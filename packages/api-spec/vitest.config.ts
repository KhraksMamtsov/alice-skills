import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    name: "api-spec",
    include: ["test/**/*.test.ts"]
  }
})
