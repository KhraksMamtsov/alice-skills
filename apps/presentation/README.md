# Presentation

Slides of the Effect workshop on `apps/alice-test-replicant`, built with [Slidev](https://sli.dev).

- `pnpm --filter @app/presentation dev` - open the slides on :3030
- `pnpm --filter @app/presentation build` - build a static site into `dist`
- `pnpm --filter @app/presentation export` - export to PDF (needs `playwright-chromium`)

`slides.md` holds the deck settings and imports each slide from `slides/*.md`. `style.css` and `global-bottom.vue` follow the look of [effect.website](https://effect.website): zinc on near-black (the grid and glow only on the cover), Inter and JetBrains Mono, mono `// eyebrow` labels and the emerald brand accent.
