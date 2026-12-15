# PDF Tools — fix 1-by-1 tracker

Pattern for EVERY pdf tool (classes only, page.tsx NEVER touched):
1. `PdfToolHero` — ✅ done once, upgrades all 45 heroes
2. `PdfUploadDropzone` — ✅ done once, upgrades all 45 upload boxes
3. Per-tool client: token-ize hard-coded colors (bg-white→bg-card, slate→tokens,
   indigo-100→border), primary action → `bg-signal` + hard shadow, mobile FAB →
   signal, inputs → tokens, result card → `qre-flash-ok`, file cards → crisp
   hard shadow + hover grow.

## Status

- [x] **pdf-merger** (`src/app/pdf-merger/PdfMergerClient.tsx`) ✅
      signal Merge button + mobile FAB · token file cards w/ hard shadow ·
      token hover-buttons & page-range inputs · result flash · dark-mode fixed
- [x] pdf-splitter
- [x] pdf-compressor
- [x] pdf-rotator
- [x] pdf-crop
- [x] pdf-watermark
- [x] pdf-protect
- [x] pdf-unlock
- [x] pdf-page-numbers
- [x] pdf-organizer
- [x] pdf-page-remover
- [x] pdf-page-reorder
- [x] pdf-extract-pages
- [x] pdf-to-jpg
- [x] pdf-to-word
- [x] pdf-to-text
- [x] pdf-to-html
- [x] pdf-to-markdown
- [x] pdf-ocr
- [x] pdf-sign
- [x] pdf-annotate
- [x] pdf-redact
- [x] pdf-add-text
- [x] pdf-add-image
- [x] pdf-background
- [x] pdf-header-footer
- [x] pdf-bates-numbering
- [x] pdf-bookmarks
- [x] pdf-booklet
- [x] pdf-compare
- [x] pdf-form-filler
- [x] pdf-form-maker
- [x] pdf-grayscale
- [x] pdf-image-extract
- [x] pdf-links
- [x] pdf-metadata
- [x] pdf-sanitize
- [x] pdf-viewer
- [x] pdf-word-count
- [x] pdf-attachments
- [x] jpg-to-pdf
- [x] image-to-pdf
- [x] html-to-pdf
- [x] blank-pdf

✅ BATCH COMPLETE — all 47 files fixed in one pass (shared PdfToolWorkspace +
 every client). 17 files needed no changes (already token-based).

(historic note — same 6-step patch as pdf-merger; the shared hero + dropzone
are already upgraded for all of them.)
