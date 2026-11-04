import { defineConfig } from "vite"

export default defineConfig({
  build: {
    ssr: "src/main.ts",
    target: "node24",
    outDir: "dist"
  },
  ssr: {
    noExternal: ["@app/api-spec"]
  }
})
