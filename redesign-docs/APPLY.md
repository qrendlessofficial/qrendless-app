# QREndless UI Redesign 2026 — Apply Guide

Full repo synced from `github.com/qrendlessofficial/qrendless-app` (read-only,
shallow clone). This kit redesigns the **presentation layer only**.

## Safety guarantee

| Untouched (byte-identical) | Why it's safe |
|---|---|
| All 120+ routes / URLs | No `src/app/*/page.tsx` file is modified → zero SEO impact |
| All metadata, JSON-LD, sitemap, verification tags | layout.tsx head section untouched |
| GA4 consent, AdSense loader, CSP, geo scripts | layout.tsx scripts untouched |
| Auth / security / Prisma / workers / API | Not in this kit at all |
| Tool logic (QR, barcode, calculators, PDF…) | Only shared *shell presentation* changed, same props |
| PWA, offline, service worker | Untouched |

## Files to copy into your repo (overwrite)

```
redesign/src/app/globals.css                          → src/app/globals.css
redesign/src/app/layout.tsx                           → src/app/layout.tsx
redesign/src/components/shared/ToolHero.tsx           → src/components/shared/ToolHero.tsx
redesign/src/components/shared/MobileDrawerHeader.tsx → src/components/shared/MobileDrawerHeader.tsx
redesign/src/components/shared/PdfUploadDropzone.tsx  → src/components/shared/PdfUploadDropzone.tsx
redesign/src/components/shared/ImageToolShell.tsx     → src/components/shared/ImageToolShell.tsx
redesign/FIX-MAP.md                                   → FIX-MAP.md (reference doc, path doesn't matter)
```

Note on the two shell files: prop contracts, refs, handlers and all logic are
unchanged — only the dropzone presentation blocks were restyled (dashed border,
dot-grid texture, hard-shadow icon tile & browse button, mono format chips).

## What changes visually (site-wide, automatic)

1. **Type system** — Geist → Bricolage Grotesque (display/headings) + IBM Plex
   Sans (body) + JetBrains Mono (code/labels). All `h1–h4` across 120+ pages
   switch to the display face via one base rule.
2. **Palette** — brand indigo `#2224d4` kept as primary; surfaces shift to a
   blueprint-tinted paper (light) / deep indigo-navy (dark); new `signal`
   orange accent token (`bg-signal`, `text-signal` utilities now available).
3. **Ambient texture** — faint indigo drafting-grid + soft glows on `body`,
   visible only in unpainted gaps (opaque sections unaffected).
4. **Motion** — cards lift on hover, buttons press, SEO content blocks fade-up
   on load, pulsing live-dot utility (`.qre-live-dot`), all
   `prefers-reduced-motion` safe.
5. **Tool hero** — badge pill with signal dot + mono label, display-face H1,
   indigo→signal signature rule (same single-H1 contract).
6. **Drawer header** — hard-shadow logo tile + display wordmark + "PRO" mark.

## Opt-in utilities for phase 2 (use when touching PremiumHomePage etc.)

- `font-display` — display face on any element
- `bg-signal` / `text-signal` / `border-signal` — orange accent
- `qre-hard` / `qre-hard-sm` — signature hard offset shadow
- `qre-lift` — hover lift + shadow
- `qre-rv` + `qre-in` — scroll reveal (needs tiny IntersectionObserver)
- `qre-pop` — mount pop-in
- `qre-live-dot` — pulsing status dot

## Apply & verify

```bash
# from repo root
cp redesign/src/app/globals.css src/app/globals.css
cp redesign/src/app/layout.tsx src/app/layout.tsx
cp redesign/src/components/shared/ToolHero.tsx src/components/shared/ToolHero.tsx
cp redesign/src/components/shared/MobileDrawerHeader.tsx src/components/shared/MobileDrawerHeader.tsx

bun install
bun run build      # same build script as production
bun run dev        # visual check: /, /image-resizer, /bmi-calculator, any QR page
```

## Rollback (30 seconds)

```bash
git checkout src/app/globals.css src/app/layout.tsx \
  src/components/shared/ToolHero.tsx src/components/shared/MobileDrawerHeader.tsx
```

## Notes

- Tailwind stays v4 CSS-first (`tailwind.config.ts` stays empty — untouched).
- `--font-geist-sans/--font-geist-mono` references were confined to
  `layout.tsx` + `globals.css` (verified via repo-wide grep); both updated in
  sync. The only other use (`.blog-prose code`) now points at `--ff-mono`.
- Dark mode fully supported (tokens provided for `.dark`).
- No new npm dependencies — fonts are self-hosted by `next/font`.
