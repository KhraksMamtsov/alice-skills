import js from "@eslint/js"
import vue from "eslint-plugin-vue"
import globals from "globals"
import tseslint from "typescript-eslint"

export default tseslint.config(
  {
    ignores: [
      "repos/**",
      "**/dist/**",
      "**/.nuxt/**",
      "**/.output/**",
      "**/.alchemy/**",
      "**/coverage/**"
    ]
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  vue.configs["flat/recommended"],
  {
    files: ["**/*.vue"],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser
      }
    }
  },
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node }
    },
    rules: {
      "no-undef": "off",
      "vue/multi-word-component-names": "off",
      "@typescript-eslint/no-empty-object-type": "off"
    }
  }
)
