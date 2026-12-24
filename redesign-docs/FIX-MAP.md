# QREndless UI/UX Fix Map — simple guide

## The golden rule (why fixes are easy on your site)

Your site has **3 layers**. Fix the highest layer possible — one file changes the whole site:

```
Layer 1 · src/app/globals.css            → every page (colors, fonts, motion)   ✅ in kit
Layer 2 · src/components/shared/*        → whole tool families                 ✅ in kit
Layer 3 · src/components/ui/*  (shadcn)  → buttons, cards, inputs everywhere
Layer 4 · individual tool pages          → ONLY if nothing above can do it
```

Example: to restyle every upload box on the site you edit **2 files**
(`ImageToolShell.tsx` + `PdfUploadDropzone.tsx`) — not 60 tool pages. Both are
already redesigned in this kit.

---

## Prioritized fixes (biggest user value first)

### 1 · Upload boxes — ✅ DONE in this kit
`shared/ImageToolShell.tsx` (18 image tools) + `shared/PdfUploadDropzone.tsx` (45 PDF tools).
Now: dashed workshop border, dot-grid texture, hard-shadow icon tile, mono format
chips, kbd paste hint, hover lift.

### 2 · Download / primary action buttons — 5 min, high value
The #1 repeated action on every tool is **Download**. Make it unmissable:
- File: `shared/DownloadPanel.tsx` (QR family) + each shell's action bar.
- Fix: give the main Download button `bg-signal text-signal-foreground` +
  `qre-hard` (hard shadow) + `hover:-translate-y-0.5`. Secondary buttons stay
  `bg-primary`. Users find the action instantly.

### 3 · Result feedback — 10 min, high value
After processing, users need a clear "it worked" moment.
- Success: flash a green ring on the result canvas/preview
  (`outline outline-2 outline-ok/60` for 800 ms) + sonner toast (already installed).
- Processing: keep spinners but add a mono status line ("Rendering 512×512…") —
  cheap, feels pro.

### 4 · Sticky mobile action bar — 20 min, high value
On phones the Download button scrolls out of view. In each workspace shell add:
`sticky bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur px-4 py-3`
containing the primary action. Thumb-reach = more completed conversions.

### 5 · Empty / idle states — copy the dropzone pattern
Every tool that waits for input should use the same dashed-box language (the
kit's dropzone). Consistency makes the site feel like one product, not 120 pages.

### 6 · Related-tools strip — already improved by kit (cards lift on hover).
Optional: add small mono category tags on each card for scanability.

### 7 · Dark mode polish — ✅ mostly done by kit tokens.
Scan once: any component using hard-coded `bg-white` (like the old dropzone had)
should become `bg-card`. Find them all with:
`grep -rn "bg-white" src/components | grep -v dark:`

### 8 · Loading skeletons for heavy tools (PDF dashboard) — 30 min
Replace blank waits with `animate-pulse` blocks shaped like the coming UI.
shadcn pattern: a few `div className="h-24 rounded-lg bg-muted animate-pulse"`.

---

## How to verify any fix safely

```bash
bun run build        # must pass (same script as production)
bun run dev          # click through: /, one image tool, one PDF tool, dark mode
git diff --stat      # confirm ONLY the files you meant to change
```

Rollback any single file: `git checkout <file> && git push`
