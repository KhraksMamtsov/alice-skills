import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    name: "effect",
    include: ["test/**/*.test.ts"]
  }
})
