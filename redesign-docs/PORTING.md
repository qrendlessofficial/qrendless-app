# PORTING GUIDE — A to Z
### Move the "Blueprint Bench" design (reference demo site) into qrendless-app, area by area

> **Agent contract:** one area per commit · presentation classes only · NEVER
> touch routes (`src/app/*/page.tsx`), metadata, SEO scripts, auth, Prisma,
> workers, or any SVG icon that already exists. `bun run build` must pass after
> every area. Tokens/fonts/colors were owner-approved — use them as defined in
> THEME.md, do not invent new ones.

## Stack mapping (demo → official repo)

| Reference demo (Vite/React) | Official site (Next.js 15) |
|---|---|
| `src/index.css` (@theme tokens) | `src/app/globals.css` ✅ already ported in kit |
| Google Fonts link | `next/font/google` in `src/app/layout.tsx` ✅ already ported |
| `src/lib/core.tsx` (Btn/Panel/Seg/Toggle/Stat…) | `src/components/ui/*` (shadcn) — restyle via tokens, not rewrite |
| `src/components/Home.tsx` | `src/components/qr/PremiumHomePage.tsx` + `PremiumHomeBelowFold.tsx` |
| `src/App.tsx` header/footer | `AppPageShell` AppHeader + `shared/PremiumFooter.tsx` + `MobileDrawerHeader` |
| hash routing | Next routes — IGNORE, never change URLs |

## Areas — fix in this exact order

### Area 1 · Theme tokens + fonts — ✅ DONE (kit files, deploy first)
`globals.css` + `layout.tsx`. Whole site switches to Blueprint Bench instantly.

### Area 2 · Upload boxes — ✅ DONE (kit files + CSS auto-upgrade)
`ImageToolShell.tsx`, `PdfUploadDropzone.tsx`, `UploadDropzone.tsx`,
global dropzone CSS. See DROPZONE-UNIFY.md for the 6 custom overlays (QR family first).

### Area 3 · Tool page hero
Look at: demo hero + `reference-demo-site/src/lib/core.tsx → ToolShell`.
Touch: `shared/ToolHero.tsx` ✅ in kit (badge pill, display H1, indigo→signal rule).

### Area 4 · Cards & grids — ✅ DONE (kit file: `src/components/ui/card.tsx`)
Global `[data-slot="card"]` hover-lift (globals.css) + display-face CardTitle +
relaxed CardDescription in the kit's card.tsx. Every card on the site upgrades
automatically. For richer grids later: icon tile pattern (THEME.md §5.2).

### Area 5 · Section headers (home + category pages)
Look at: demo Home "The full bench" headers (mono orange index + display H2 +
count pill + border-b-2).
Touch: `PremiumHomePage.tsx` section headers, `CategoryMarketingSections.tsx`,
`SectionWrapper.tsx` — classes only, recipe THEME.md §5.7.

### Area 6 · Buttons & actions — ✅ DONE (kit file: `src/components/ui/button.tsx`)
New `signal` variant (orange + hard shadow) for the ONE primary action per tool
(Download/Generate: `<Button variant="signal">`). default/secondary/outline now
carry the signature hard shadow + tactile press. ghost/link stay quiet.

### Area 7 · Header + drawer + footer — ✅ DONE (kit files)
· `AppPageShell.tsx` — header bar: border-b-2 ink edge + backdrop blur, logo
  tile hard shadow (×3 spots), active nav pills get hard shadows, display-face
  wordmark. All nav logic / instant-mode-switch code untouched.
· `PremiumFooter.tsx` — bg-card surface, 2px ink top border, 10 mono uppercase
  column headers, hard-shadow logo tile, display wordmark, mono trust badges.
  Every link & legal overlay untouched.
· `MobileDrawerHeader.tsx` — already in kit.

### Area 8 · Motion & feedback polish — ✅ DONE (kit CSS + overlays)
· Sonner toasts restyled site-wide: ink 2px border, hard shadow, green/red
  type tints (globals.css — no component change needed).
· `qre-flash-ok` success-flash utility for result canvases.
· Section reveals already exist natively (SectionWrapper uses framer-motion
  fadeUp — kept as-is, it's good).
· 6 custom QR/barcode overlay drop areas (DecoderApp, ScannerApp, BulkScanner,
  QRExpiryChecker, QualityConverterApp ×2) now show the SIGNAL drag state
  (orange "release to drop" + hard shadow) + Blueprint idle state + dot-grid
  texture. All icons, handlers, busy states preserved.

## Definition of done (every area)

```
[ ] classes-only diff (git diff shows no logic/prop/route changes)
[ ] all existing SVG icons present (grep count before == after)
[ ] light + dark mode checked · 375px mobile checked
[ ] prefers-reduced-motion respected
[ ] bun run build passes
[ ] committed: fix(ui): area-N <name> · blueprint bench
```
