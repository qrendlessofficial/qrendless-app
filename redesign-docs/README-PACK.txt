═══════════════════════════════════════════════════════════════════════
  QRENDLESS · COMPLETE DESIGN PACK (A to Z) · "Blueprint Bench" theme
═══════════════════════════════════════════════════════════════════════

WHAT IS THIS
  The full design the owner approved — everything an AI agent needs to
  redesign qrendless.pro area by area, safely.

FOLDERS
  1-A-TO-Z-DOCS/        ← start reading here
      README-PACK.txt      this file
      PORTING.md           ★ A→Z step-by-step porting guide (8 areas)
      THEME.md             ★ full theme spec (tokens, recipes, rules)
      APPLY.md             how to deploy the kit + rollback
      FIX-MAP.md           prioritized improvement list
      DROPZONE-UNIFY.md    upload-box status map (verified in repo)
      INSTALL.txt          which file goes where

  2-NEXTJS-KIT/         ← drop-in files for the official repo
      src/app/globals.css                  whole-site theme + dropzone CSS
      src/app/layout.tsx                   fonts (SEO scripts untouched)
      src/components/shared/ToolHero.tsx
      src/components/shared/MobileDrawerHeader.tsx
      src/components/shared/ImageToolShell.tsx      (18 image tools)
      src/components/shared/PdfUploadDropzone.tsx   (41 PDF tools)
      src/components/shared/UploadDropzone.tsx      (universal box)
      → unzip 2-NEXTJS-KIT/ at the repo root and files land on their paths.

  3-REFERENCE-DEMO-SITE/  ← the website the owner loves (full source)
      Vite + React + Tailwind v4 reference implementation:
      22 working tools, home workbench, command palette, all components.
      Run locally: npm install && npm run dev
      Use it as the VISUAL TRUTH while porting — match it area by area.

GOLDEN RULES
  · URLs, SEO, metadata, auth, tool logic: NEVER change.
  · Existing SVG icons: NEVER remove.
  · One area per commit · bun run build must pass.
  · Tokens/fonts/colors are owner-approved — do not invent new ones.

═══════════════════════════════════════════════════════════════════════
