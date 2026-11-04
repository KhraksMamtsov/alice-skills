export default defineNuxtConfig({
  compatibilityDate: "2026-11-01",
  devtools: { enabled: true },
  build: {
    transpile: ["@app/ui", "@app/api-spec"]
  },
  runtimeConfig: {
    public: {
      apiBaseUrl: "http://localhost:3001"
    }
  },
  typescript: {
    strict: true,
    tsConfig: {
      compilerOptions: {
        plugins: [{ name: "@effect/language-service" }]
      }
    }
  }
})
