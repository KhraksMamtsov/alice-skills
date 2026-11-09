export default defineNuxtConfig({
  compatibilityDate: "2026-11-01",
  devtools: { enabled: true },
  build: {
    transpile: ["@app/ui", "@app/api-spec"]
  },
  runtimeConfig: {
    public: {
      // Set by NUXT_PUBLIC_API_BASE_URL
      apiBaseUrl: ""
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
