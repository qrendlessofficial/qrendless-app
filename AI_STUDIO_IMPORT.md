# AI Studio Import — Read Me First

This branch is a **code-complete, asset-slimmed** copy of `main`, prepared so the
whole repository fits inside Google AI Studio's **1,000-file GitHub import
ceiling** (files past the ceiling are silently skipped on import).

## What is inside (976 files)

- **100% of the application code**: `src/app` (all 298 routes), `src/components`,
  `src/lib`, `src/core`, `src/hooks`, `src/types`, `src/workers`, `src/utils`
- All configs: `package.json`, `next.config.ts`, `tsconfig.json`,
  `tailwind.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`,
  `components.json`, `bun.lock`, `package-lock.json`
- Backend / infra kept intact: `functions/`, `cloudflare/`, `prisma/`,
  `.prisma/`, `d1-migrations/`, `docs/`, `.github/`
- Public runtime files that code references directly:
  `_headers`, `robots.txt`, `sitemap.xml`, `manifest.json`, `sw.js`,
  `llms.txt`, `ads.txt`, `pdf-worker.min.mjs`, `public/js/*`, `public/wasm/*`,
  `type-data.json`, `_routes.json`, `update-guard.js`, `version.json`,
  `offline/`, `admin/`, `.well-known/`

## What was removed here (and why it is safe)

Only **binary asset folders** that exist fully on the `main` branch and are not
needed for reading or editing code in AI Studio:

| Removed folder | Files | Lives on |
| --- | --- | --- |
| `public/cmaps/` | 168 pdf.js CJK cmaps | `main` |
| `public/blog/` | 156 blog article images | `main` |
| `public/images/` | 188 tool card/hero images | `main` |
| `public/fonts/` | 16 brand/PDF fonts | `main` |
| `public/standard_fonts/` | 16 pdf.js standard-14 fonts | `main` |
| `public/vendor/tesseract/` | 3 OCR wasm bundles | `main` |
| `public/downloads/` | 7 downloadable zips | `main` |
| `public/samples/` + root zip | 2 sample files | `main` |

Consequence: image/file references in code (e.g. `/blog/x-hero.png`,
`/images/...`) point to assets present on `main` but absent here — expected.
Preview thumbnails will 404 in this copy only; **nothing changes for the live
website**, which always builds from `main`.

## Workflow

1. Do frontend work in AI Studio on this branch's code.
2. Apply the resulting `src/**` (and config) changes onto `main` — assets and
   full history stay untouched on `main`.
3. The live site (Cloudflare Pages) builds from `main` only.

Branch base: `main` commit `ebfe3973` (repo cleaned of 1,059 unused files —
audit screenshots, temp/debug trees, research dumps, repo-meta folders, dead
code, unused assets — with zero functional impact, verified by full dev-server
and browser smoke test).
