import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    name: "alice-ping",
    include: ["test/**/*.test.ts"]
  }
})
