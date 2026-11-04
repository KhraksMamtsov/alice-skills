import vue from "@vitejs/plugin-vue"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [vue()],
  test: {
    name: "ui",
    environment: "happy-dom",
    include: ["test/**/*.test.ts"]
  }
})
