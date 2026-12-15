# Task 4 — Whole-Codebase PERFORMANCE Audit (READ-ONLY)

- **Scope**: static analysis only. No source changes, no builds, no runtime profiling.
- **Repo**: /home/z/my-project — Next.js 16.2.12 App Router, React 19, `output: 'export'`, Tailwind 4, framer-motion 12, @tanstack/react-virtual, pdf-lib + pdfjs-dist (~226k lines, 103 tools).
- **Method**: Grep sweep → targeted Read of every cited file/line. Labels: CONFIRMED / PROBABLE / NEEDS-RUNTIME-CHECK. No finding is derived from grep alone; all `file:line` refs below were opened and read.
- **Verdict up front**: no CRITICAL *new* crash-level issues beyond the two already known scroll-engine defects carried in worklog.md. The dominant performance risk class is **bundle weight via transitive eager imports** (qr-types 878 KB, blog-data 826 KB, jsPDF/JSZip eager in image tools), plus **two always-attached non-passive window listeners** and **one main-thread Lanczos upscaler** that can freeze multi-seconds on large photos.

Legend: sev = CRITICAL / HIGH / MEDIUM / LOW / INFO.

---

## 1. Giant data modules — import graph & barrel files

### Module sizes (measured)
| Module | Source lines | Source bytes | gzip estimate |
|---|---|---|---|
| src/lib/qr-types.ts | 13,381 | 878,833 | **~129 KB** |
| src/lib/blog-data.ts | 9,459 | 825,982 | **~233 KB** |
| src/lib/gs1-prefixes.ts | 341 | small | trivial |
| src/lib/barcode-types.ts | 74 | small | trivial |
| src/lib/barcode-catalog.ts | 238 | small | trivial |
| src/lib/pdf-fonts.ts | 320 | small | trivial (TTFs fetched on demand from /fonts/) |
| src/lib/dynamic-qr-domains.json | 49 | 4 KB | trivial |
| public/type-sitemap-urls.json | 6,411 lines | 196 KB | build-time only (read by sitemap.ts:78, server) |

### 1.1 qr-types.ts reaches ~65 pages through PremiumFooter — CONFIRMED HIGH
Chain (every hop statically imported):
- `src/components/shared/PremiumFooter.tsx:22` → `import { useQRStore } from '@/lib/qr-store'`
- `src/lib/qr-store.ts:8` → `import { getTypeById } from '@/lib/qr-types'`
- `getTypeById` (qr-types.ts:13353) calls `getQRTypes()` whose body contains the entire 1,459-item array literal (qr-types.ts:38-13337) → **not tree-shakeable**; the whole 878 KB module rides in the PremiumFooter chunk.
- PremiumFooter is rendered unconditionally at the bottom of **65 files** (`rg -l PremiumFooter` = 65), including all calculators (e.g. `src/app/basic-calculator/BasicCalculatorClient.tsx:9` `dynamic(() => import(...))` + `:512 <PremiumFooter />`), pdf pages, image pages, blog. `next/dynamic` code-splits it, but because the footer is in the initial JSX tree the chunk downloads right after hydration — so **every tool page pays ~129 KB gz + parse of the giant array for a footer**.
- The 10 most-trafficked tools: qr-generator / bulk-qr / qr-customize / qr-scanner load it *twice over*: `AppPageShell.tsx:128-136` statically imports **all 7 stores** (qr, bulk, customize, converter, scanner, decoder, expiry) + `use-auto-save-restore` → `tool-collections.ts:19` → qr-types. The calculator/pdf/image/generator tools get it via PremiumFooter only. **No calculator page imports qr-types transitively via ContentPageShell** (checked `ContentPageShell.tsx:3-109` imports — no tool-collections/qr-types). The only barrel file is `src/lib/scroll/index.ts` (4 re-exports, harmless).

**Impact**: +~130 KB gz & parse on ~65 routes that never render a QR type. On mid-tier mobile this is ~100-200 ms parse+compile, and it delays LCP-adjacent hydration.
**Fix (suggest only)**: make PremiumFooter import a store-agnostic footer (pure links) and lift the My-Designs/History buttons' store wiring behind `next/dynamic` on click; or move `getTypeById` usage out of qr-store module scope (inject lazily); or split qr-types into `qr-types-meta.json` + tiny accessor.

### 1.2 The "lazy array" is defeated on home + customize pages — CONFIRMED HIGH
- qr-types.ts:30-38 wraps the array in `getQRTypes()` so it is *allocated* lazily — good — but:
  - `src/components/qr/PremiumHomePage.tsx:69` → `const TOTAL_TYPES = QR_TYPES.length;` — module-level property read on the `Proxy` (qr-types.ts:13341-13351) → **full array allocation + full function-body parse on home page load**.
  - `src/components/qr/CustomizeQRApp.tsx:81` → renders `{QR_TYPES.length}` → same effect on /qr-customize.
- **Impact**: the primary mitigation (lazy 14k array) is nullified on the two highest-traffic QR pages; ~8-25 MB transient heap for the array + object graph, and a long main-thread allocation burst during hydration.
- **Fix**: hardcode `TOTAL_TYPES = 1459` as a const in `qr-categories.ts` (it already owns counts) and avoid `QR_TYPES.length` in render paths.

### 1.3 blog-data.ts ships to the browser on /blog and every article — CONFIRMED HIGH
- `src/components/blog/BlogPage.tsx:1` (`'use client'`) + `:22` `import { BLOG_POSTS, QR_CATEGORIES, BARCODE_CATEGORIES } from '@/lib/blog-data'` — the listing page pulls **all 50 posts' full HTML content** (~233 KB gz) to render title cards.
- `src/components/blog/BlogArticlePage.tsx:1` (`'use client'`) + `:21` `import { getBlogPost, BLOG_POSTS }` — every article page ships **all** articles to find one + compute related.
- Server pages (`app/blog/page.tsx`, `app/blog/[slug]/page.tsx`, `app/sitemap-page/page.tsx:10` "no 'use client'") keep it build-time only — fine.
- Also: BlogPage.tsx:25 imports PremiumFooter **statically** (not `dynamic`), merging the PremiumFooter+qr-store+qr-types chain into the blog chunk (compounding 1.1).
- **Impact**: /blog initial JS carries ~250-300 KB gz of HTML strings that are never displayed on the listing; article pages ship 50 articles to render 1.
- **Fix**: split `blog-data-meta.ts` (slug/title/desc/category/dates/images) from `blog-content/<slug>.ts` (HTML); import content per-article via `next/dynamic` or keep articles server-side; make PremiumFooter dynamic like every other page.

### 1.4 jsPDF / JSZip eager in image tools — CONFIRMED MEDIUM
- `src/lib/image-formats.ts:7` → `import { jsPDF } from 'jspdf'` (static, in a **lib** used by image-to-oil-painting:7, image-to-bw:7, image-flipper:23, …) → jsPDF (~100-130 KB gz) is parsed on page load, before the user ever clicks export.
- Direct static imports: image-resizer (`ImageResizerClient.tsx:52-53` jsPDF + JSZip), image-rotator:35, image-to-pixel:7, image-watermark:16, image-cropper:65, image-exif-remover:8, image-border:7, image-splitter:6, bulk-image-resizer:5, bulk-barcode:5, pdf-splitter:418(dynamic at use? no — line 5 static), qr DownloadPanel:5-6 & BulkDownloadPanel:5-6 (JSZip static; jsPDF there is dynamic:685,750 — good), QualityConverterApp:68-69 (QRCodeMod + JSZip static).
- Counter-examples (correct pattern): pdf-lib / pdfjs-dist are `await import()` in **all** PDF clients (grep: PdfMergerClient.tsx:140/190/305, PdfRedactClient 191/271/357/453/468, etc.); barcode-labels does `await import('jspdf')` inside the handler (BarcodeLabelsClient.tsx:306); QRGeneratorLandingPage/QREndlessApp `await import('@/lib/qr-generator')` (QREndlessApp.tsx:327).
- **Fix**: convert the 14 static jsPDF/JSZip imports to `await import()` inside the export handlers (pattern already proven in barcode-labels).

### 1.5 gs1-prefixes / barcode-catalog / pdf-fonts / dynamic-qr-domains — INFO (no action)
All small (74-341 lines) and imported only by their own tool clients (`GS1PrefixLookupClient.tsx:33`, `BarcodeGeneratorClient.tsx:44`, `PdfAddTextClient.tsx:21`, `qr-type-detection.ts:15`). pdf-fonts.ts TTF bytes are fetched on demand (`pdf-fonts.ts:10`, `/fonts/*.ttf` 44-860 KB each, only when custom PDF text is used). type-sitemap-urls.json (196 KB) is read only by `sitemap.ts:78` at build. No issue.

---

## 2. Event-listener & observer leaks

Totals: 107 `addEventListener` across 57 files vs 104 `removeEventListener` across 55 files. Files with 1 add/1 remove are paste/keydown handlers each verified to clean up in the same effect (e.g. PdfMergerClient.tsx:269+275, ScientificCalculatorClient.tsx:551, BasicCalculatorClient.tsx:373, WordPressPluginClient.tsx:79, ChromeExtensionClient.tsx:51). Detailed results:

### 2.1 BulkQRPreview ResizeObserver never disconnected — CONFIRMED MEDIUM (leak)
```tsx
// src/components/qr/BulkQRPreview.tsx:703-713
const ro = new ResizeObserver(measure);
ro.observe(el);            // ← no roCleanupRef, no disconnect
...
return () => cancelAnimationFrame(timer1);   // cleanup does NOT disconnect ro
```
Every remount of the bulk preview (step changes, mode switches, showcase toggles — deps `[showcase, isMobile]`) leaks one ResizeObserver holding `measure` → `el`. Sibling components do it correctly (QRPreview.tsx:248-260 via `roCleanupRef`, CustomizeQRPreview.tsx:376-390, QualityConverterApp.tsx:763-765, PdfAddTextClient.tsx:573-581, PdfWatermarkClient.tsx:478-503 callback-ref pattern).
**Fix**: mirror QRPreview's `roCleanupRef.current = () => ro.disconnect()`.

### 2.2 Dead MutationObserver burning CPU on every DOM mutation — CONFIRMED MEDIUM (known, location corrected)
```ts
// src/lib/scroll/is-nested-scroll-blocker.ts:224-240
const observer = new MutationObserver(() => {
  // ... comments only — callback body is EMPTY
});
observer.observe(scrollEl, { childList: true, subtree: true, attributes: true, attributeFilter: [...] });
```
`setupBlockerCacheInvalidation()` is called from AppPageShell.tsx:962 and ToolPersistenceUI (cleanupCacheObserver). The observer is wired to the *entire* scroll container subtree incl. `attributes: true`, and its callback does nothing (the WeakMap relies on the 2 s TTL by design, see comment 226-232). Every React commit inside the tool area therefore serializes a MutationRecord batch and fires a no-op microtask. Worklog said "AppPageShell.tsx:207-227" — the actual dead code is **is-nested-scroll-blocker.ts:223-243**; AppPageShell:962 is just the call site.
**Fix**: delete the observer + function (TTL alone is the documented strategy), or make the callback actually evict changed elements via `MutationRecord.target`.

### 2.3 window `touchmove {passive:false}` + `mousemove` attached for the whole component lifetime — CONFIRMED HIGH (mobile scroll cost; known, re-verified with lifecycle detail)
- `src/components/qr/QRPreview.tsx:465-468`: `window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp); window.addEventListener('touchmove', onMove, { passive: false }); window.addEventListener('touchend', onUp, { passive: false });` with effect deps **`[setDownloadSize, isMobile]`** — i.e. attached whenever the generator preview is mounted, not only during a drag (onMove early-returns via `dragStateRef.current.active`). A non-passive window touchmove forces every page scroll to round-trip the main thread on the whole /qr-generator page.
- Same pattern: `src/components/qr/CustomizeQRPreview.tsx:578-581` (deps `[setDownloadSize, isMobile]`).
- Drag-scoped (correct): ImageResizerClient.tsx:2509-2519 (deps include `drag`), PdfAddTextClient.tsx:636-640, PdfWatermarkClient.tsx:999-1003 (attach-on-drag, onUp removes).
- This is the main-thread side of the known "5× document-level touchmove" finding; severity here is about scroll cost on the two most-trafficked QR pages.
**Fix**: attach mousemove/touchmove inside the handle's pointerdown handler (drag-scoped), or at minimum add `{ passive: true }` for the non-drag case and only call preventDefault while `active`.

### 2.4 orientationchange listener never removed — CONFIRMED LOW
`src/components/shared/SWCustomRegister.tsx:41-43`: `window.addEventListener('orientationchange', () => { setTimeout(lockOrientation, 100); })` — anonymous fn, no cleanup. Mitigations: component is mounted once in the root layout (`layout.tsx:11`, effect `[]`) and never unmounts, so it cannot accumulate; it is a lifetime-constant 1-listener cost, not a growing leak. The sibling `load` listener uses `{ once: true }` (SWCustomRegister.tsx:63) — fine.

### 2.5 Observer hygiene elsewhere — CLEAN (verified)
ResizeObserver disconnect: QRPreview:248→259, CustomizeQRPreview:376→390, QualityConverterApp:763→765, ImageResizer:530→533, PdfAddText:573→580, PdfWatermark callback-ref:478-503. IntersectionObserver disconnect: CustomizeQRApp:326-344, QREndlessApp:302-320, BulkQREndlessApp:276-294. ScannerApp devicechange:677→679, visibilitychange:993→1000, paste:1600→1601. PWAInstallBanner 169/188→removed (PWAInstallBanner.tsx:193-205). GlobalPersistenceUI 3/3. AppPageShell popstate 1607→1608 and wheel/touch forwarders 1051-1054→1057-1060. ToolPersistenceUI 5/5. worker-pool abort `{once:true}`. **Only 2.1 and 2.4 are defects.**

### 2.6 Dual scroll engines — verified, contextual severity downgraded (known #1)
AppPageShell.tsx:1051-1054 (wheel `passive:false` + touchstart/move/end on `[data-scroll-root]`) is registered by `HomeScrollContainer` **only when mode==='home'** (ToolContentRouter:1115-1119). ToolPersistenceUI.tsx:184-187 registers the mirror engine only for tool modes. Both use the same cleanup pattern. They are mutually exclusive by mode, so the "double engine" can only coincide transiently during SPA mode swaps (unmount ordering), not persistently. Keep as PROBABLE/LOW-MEDIUM for transient double-handling during mode transition; not a steady-state cost.

---

## 3. Canvas / image memory & main-thread pixel work

### 3.1 Workers: who uses them
- **Used**: QR enhancer → `lib/qr-processing-engine.ts:402-451` (`OffscreenCanvas` + `new Worker` at :410, `createImageBitmap` :441) and scanner/decoder/bulk-scanner → `lib/worker-pool.ts:89` (`new Worker(new URL('../workers/zxing-worker.ts'))`, pool size `max(2, hardwareConcurrency)`, preWarm on scanner mount :62-67). Workers exist: `src/workers/zxing-worker.ts`, `src/workers/enhance-worker.ts`.
- **Not used**: the entire /image-* tool family (bw, pixel, blur, upscaler, oil-painting) does pixel loops on the **main thread**. See 3.2-3.4.

### 3.2 image-upscaler — Lanczos up to 40 MP on main thread — CONFIRMED HIGH (freeze risk), timing NEEDS-RUNTIME-CHECK
- `src/app/image-upscaler/ImageUpscalerClient.tsx:52-56`: `MAX_OUTPUT_DIM = 8192; MAX_OUTPUT_PIXELS = 40_000_000` — up to 40 M output px allowed.
- :341-351 reads full-res `getImageData(0,0,originalDims.width,originalDims.height)` then runs `lanczosResample` (:129+, separable 6-tap, 2 passes ≈ 24 mul-adds per output px) synchronously on the main thread.
- Estimate for a 12 MP photo → ×2 = 48 MP requested → capped to 40 MP: dst ImageData **160 MB** + src 48 MB + temp (dstW×srcH×4 ≈ 70-100 MB) ⇒ **~300-400 MB transient buffers**, ~1e9 mul-adds ⇒ **~2-6 s desktop, 10-30 s mobile** frozen tab; mobile Safari likely kills the tab (matching "no crash" requirement risk). The guard at :319-321 only rejects >40 MP, it does not yield.
- **Fix**: move lanczosResample to an enhance-worker-style OffscreenCanvas worker (module already exists), or yield per row-block (`await scheduler.yield()`/setTimeout every N rows), and cap output to ~16 MP on mobile UA.

### 3.3 image-to-bw — full-res getImageData loop, capped — CONFIRMED MEDIUM
- `ImageToBwClient.tsx:12` `MAX_OUTPUT_SIDE = 4096` → worst case 4096² = 16.7 M px (67 MB ImageData); per-pixel threshold loop at :124-160 ≈ 0.3-1.5 s block on mobile. Acceptable-ish but one long frame. Downscale-first + worker would remove it.

### 3.4 image-to-oil-painting — guarded but still main-thread — CONFIRMED, MEDIUM
- Working-canvas cap 800/1200 px + ops budget + radius clamp: `ImageToOilPaintingClient.tsx:253-270` (`PAINT_OPS_BUDGET`-based maxR; notice message). Kuwahara O(w·h·r²) still runs synchronously after a single `setTimeout 0` yield (:276-282) ⇒ up to ~1 s freeze by design budget. Watercolor separable blur is cheaper. On 12 MP input the *preview* is cheap (capped canvas), but the **export path** re-renders at up to 4096 px (`:283-` "Cap output canvas to 4096px") — export click can block for seconds. NEEDS-RUNTIME-CHECK for exact export cost.

### 3.5 image-to-pixel — clean — INFO
Downsamples to the mosaic grid first (`ImageToPixelClient.tsx:256-257` `sCtx.drawImage(img,0,0,cols,rows)` then small `getImageData`), output capped 4096 (:236-238). No issue.

### 3.6 Canvas accumulation — LOW (no leak found)
Canvases are created per-op and dropped (`document.createElement('canvas')` sites: barcode-labels:264, image tools ~1-4 each, pdf-render:72). No module-level canvas registries found; canvases without appended DOM are GC-eligible once their ctx/dataURL are released. ImageResizer's crop overlay uses a live `<img>` + ResizeObserver (525-533) rather than stacked canvases. OK.

### 3.7 toDataURL vs toBlob — LOW
56 `toDataURL` vs 45 `toBlob` (grep counts). QR-sized canvases with toDataURL are fine (DownloadPanel.tsx ×21 are small QR PNG/SVG strings). The expensive ones are pdf-render.ts:91 (full 2× page → base64 PNG, ~2-8 MB string, single-shot on upload — LOW) and barcode-labels per-label `canvas.toDataURL('image/png')` (BarcodeLabelsClient.tsx:278) — bounded to one page of labels and yields every 6 labels (:368-371). Image tools use toBlob for results (bulk-image-resizer:2, image-resizer:4…) — good.

### 3.8 createObjectURL/revoke — consistent with worklog (116/264 repo-wide) — INFO
Spot-checked: PdfMergerClient revokes merged blob on unmount (PdfMergerClient.tsx:283-289); ImageToOilPainting revokes on reset (:233-238). Revokes outnumber creates repo-wide → no systemic leak. NEEDS-RUNTIME-CHECK only for BulkScanner row-image churn.

---

## 4. Render-loop hot paths & virtualization

### 4.1 Virtualization IS used — CONFIRMED (good)
- `src/components/qr/BulkDataEntry.tsx:546` `useVirtualizer({ count: displayRows.length, … })` + `:620` virtual rows; stats (`validRowCount`, `sizeEstimate`, `displayRows`) are `useMemo`'d (:945-1002). CSV parsing on paste is O(n) once, not per render.
- Blog listing uses `content-visibility: auto` (globals.css:701-705) for off-screen cards.

### 4.2 Where large lists are NOT virtualized — PROBABLE MEDIUM
- `TypeList.tsx:215` searchResults render **all** matches (`searchTypes` over 1,459 types, qr-types.ts:13374) as `motion.button` items with stagger variants; an empty-ish query like "a" can match hundreds → hundreds of animated mounts per keystroke (memoized `searchResults` at :141, but the mount cost per keystroke stands). Same for `groupedTypes` grid :288-297 (largest categories = hundreds of cards).
- Barcode generator/type grids (BarcodeLabelsClient.tsx:522-524 `BARCODE_CATEGORIES.map(cat => cat.types.map(...))`) — bounded (~100+), acceptable.
- `BarcodeLabelsClient.tsx:658` `Array.from({length: total}).map` grid visualization — bounded by one sheet (≤ ~80 cells). OK.
- **Fix**: debounce search 150 ms + cap rendered results (e.g. first 60 + "refine"); consider `content-visibility:auto` on type cards instead of per-card motion variants.

### 4.3 PremiumHomePage (3,581 lines) — INFO (better than expected)
No framer-motion at all (imports verified :1-18; zero `motion.` hits). All `.map()`s are over static const arrays (WHATS_NEW_CARDS:2880, FEATURE_CARDS:3010/3517, POPULAR_TYPES.slice(0,18):3186, CATEGORIES:3220). Uses `ScrollFadeSection` + `useInViewViewport` (once-style reveal, :5-6, 1889). The only real hotspots are 1.2's `QR_TYPES.length` and per-keystroke re-render of the hero input (bounded, small tree). No useMemo necessary.

### 4.4 pdf-page-reorder thumbnails — INFO (well-bounded)
`PdfPageReorderClient.tsx:93` `MAX_THUMBS` cap (30) + render scale 0.4 (:186-194), sequential `await page.render()` loop — naturally chunked by pdf.js's async rasterization; no `requestIdleCallback` but no unbounded loop either. Longer PDFs get numbered placeholders (:584). Good pattern.

### 4.5 BulkQRPreview / DownloadPanel grids — PROBABLE LOW-MEDIUM
`BulkQRPreview.tsx:579` whole-store subscription (see 9.2) re-renders the preview panel on every progress tick during generation; `validRows` is memoized (:605). DownloadPanel per-format rows are static. Acceptable, fix comes free with 9.2.

---

## 5. CSS cost

Verified counts (this audit, src only): `backdrop-blur*` = **25 in .tsx + 4 refs in globals.css** — the worklog's "×177" does not reproduce in current source (likely counted dist/arbitrary-value variants earlier). **No `backdrop-blur-2xl/3xl` anywhere** (grep 0 hits).

### 5.1 backdrop-filter is already neutralized on mobile — CONFIRMED LOW
`globals.css:429-437`: on ≤767px, `backdrop-filter: none !important` for all elements — the only expensive case (large fixed areas on touch) is disabled by policy. Remaining desktop usages are small chips (`backdrop-blur-sm` on 2×2 toolbar buttons across pdf clients, e.g. PdfCompressorClient.tsx:713/721, PdfMergerClient.tsx:557/565) plus sticky full-width headers on 3 static pages (`terms/page.tsx:35`, `sitemap-page/page.tsx:88`, `disclaimer/page.tsx:36` `backdrop-blur-md` on `bg-background/95` — cheap, mostly-opaque). BarcodeScannerClient has 5 (chips over camera preview — 1 persistent while scanning; smallest blur). Impact: LOW.

### 5.2 will-change — CLEAN (INFO)
All `will-change` occurrences are inside drawer-animation `<style>` scopes (`will-change: transform !important` on `.pdf-drawer-panel` etc., 12+ files, e.g. PdfRotatorClient.tsx:551/557) and two deliberate resets (`globals.css:426`, `globals.css:709` `will-change: auto !important` for blog images). The hamburger sets inline willChange on 3 tiny 2-px bars (AppPageShell.tsx:387-417) — negligible. No permanent promotion of large surfaces.

### 5.3 Universal selectors — LOW (documented, cheap)
- `globals.css:96-98` `* { @apply border-border outline-ring/50 }` — shadcn default, one-time style resolution.
- `globals.css:104-110` `* { scrollbar-width: none }` + `*::-webkit-scrollbar { display: none }` — universal but static property; no layout cost; per-element matched set is the whole tree (style recalc scope only).
- `globals.css:151-156` reduced-motion `*` block (media-scoped), `globals.css:162-164` mobile tap-highlight, `globals.css:713-715` `* { scroll-behavior: auto !important }` — harmless.
- **No `* { transition: all }` / `transition-all` on body-level universal rules found** (grep: `transition: all` 0 hits in globals.css; `transition-all` appears only on small interactive cards, e.g. GeneratorToolShell.tsx:105/162 — hover-scoped, fine).

### 5.4 :has() — LOW
Only `html:has([data-scroll-root])` and `body:has([data-scroll-root])` (globals.css:273-276) — the known pattern; predicate is a single class-ish attribute check evaluated on the root element children — cheap, and it gates `overflow:hidden` for the SPA shell. No other :has() with heavy predicates.

### 5.5 Scrollbar styling — INFO
Hidden globally + `.custom-scrollbar` opt-in (globals.css:112-138). Zero paint cost vs default; no `::-webkit-scrollbar` per-list restyling in lists.

---

## 6. framer-motion

- 30 files import framer-motion (grep). Heaviest: landing pages + ScannerApp (4 AnimatePresence) + BulkScanner (`mode="popLayout"` on scanned-rows list :1821/:1952 — bounded by rows shown).
- **No `layout` / `layout="position"` props anywhere** (grep `layout=` → 0 prop usages) → no layout-projection measurements; good.
- `whileInView` is centralized: `SectionWrapper.tsx:24-33` uses `viewport={{ once: true, margin: '-60px' }}` through `useInViewViewport` (custom root = the scroll container, so IntersectionObserver roots work inside the custom scroll shell — correct, and `once:true` unobserves after reveal).
- AnimatePresence trees are small (banners, dialogs, drawers). `ToolPersistenceUI.tsx:274/323` wraps only a single banner div each. CustomizeCategoryGrid/SingleCategoryGrid/BulkCategoryGrid deliberately avoid `mode="wait"` (:288/:325/:293 comments).
- Motion list mounts in TypeList/BulkTypeList are the only list-scale animation cost — see 4.2.
- **Verdict**: no HIGH framer-motion risk found. INFO overall.

---

## 7. PDF pipeline

### 7.1 Worker config — mostly excellent, one outlier — CONFIRMED MEDIUM
- All PDF tools set the **local** worker: `GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs'` (file exists at `public/pdf-worker.min.mjs`) — verified in 14 clients (PdfRotatorClient.tsx:203, PdfMergerClient.tsx:142, PdfCompressorClient.tsx:204, PdfRedactClient.tsx:193/273/359/470, PdfToJpgClient.tsx:186/303, PdfUnlockClient.tsx:243, PdfPageReorderClient.tsx:172, PdfOrganizerClient.tsx:212/357/410/446, PdfToHtmlClient.tsx:275/373, PdfToMarkdownClient.tsx:296/397, PdfAddTextClient.tsx:511, PdfMetadataClient.tsx:285, PdfExtractPagesClient.tsx:233, PdfProtectClient.tsx:223, PdfSplitterClient.tsx:439/577, PdfCompareClient.tsx:299/355/394/489, PdfCropClient.tsx:267, PdfPageNumbersClient.tsx:229).
- **Outlier**: `src/lib/pdf-render.ts:38-42` (used by QR Expiry Checker PDF upload) sets `workerSrc = https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/build/pdf.worker.min.mjs`. Offline PWA usage or a blocked CDN silently degrades pdf.js to the **fake worker on the main thread** (parse+render of the whole page on main). Inconsistent with the rest of the repo.
- **Fix**: use `/pdf-worker.min.mjs` like every other tool.

### 7.2 Render scales — capped, small — INFO
- pdf-render.ts:69 uses fixed `scale: 2.0` (no dpr multiplication) — fine for QR detection; canvas ≈ 1190×1684.
- Preview pipelines use tiny scales: pdf-compressor targetWidth 120 px (PdfCompressorClient.tsx:230-236), pdf-page-reorder 0.4, pdf-add-text caps dpr at 2.5 (`Math.min(2.5, max(1, dpr))`, PdfAddTextClient.tsx:521). **No uncapped devicePixelRatio multiplication found anywhere** (grep devicePixelRatio → 1 hit).

### 7.3 Thumbnail loops — INFO
Sequential `await page.render()` loops (page-reorder :180-206, pdf-compressor renderAllPreviews :199-260) — pdf.js rasterizes off-main-thread with per-page awaits; no requestIdleCallback but no jank-level burst. Fine.

### 7.4 pdf-lib save() on main thread — PROBABLE MEDIUM / NEEDS-RUNTIME-CHECK
`merged.save()` (PdfMergerClient.tsx:305+, same pattern in splitter/organizer/extract-pages) serializes the whole output synchronously — for a 50-100 MB merged doc this is a multi-second freeze (pdf-lib is single-threaded by design). copyPages loops yield between files (:305-330 `await item.file.arrayBuffer()`), so the *assembly* is chunked; only the final save bursts.
**Fix (suggest)**: none trivial in-browser; mitigate via progress UI + a pre-save size warning for >25 MB outputs.

---

## 8. React 19 / Next 16 specifics

### 8.1 Client content pages — MEDIUM
- Blog listing/article: `'use client'` trees importing 826 KB of content (see 1.3). Legal pages are server components rendering `'use client'` `LegalContent.tsx` (LegalContent.tsx:1) — static HTML prerendered, hydration cost only — acceptable. `terms/page.tsx` is server + `LegalContent` client.
- Tool pages are thin server `page.tsx` + client `XClient` (verified for all 10 top tools) — correct split.

### 8.2 next/dynamic & React.lazy — widely used (good) — INFO
46 files use `next/dynamic`; heavy libs are `await import()`-ed at interaction time (see 1.4 counter-examples). React.lazy: 0 (next/dynamic covers it). GeneratorToolShell.tsx:23-28 dynamic-imports PremiumFooter (31 consumers). Gaps = 1.1/1.3/1.4.

### 8.3 Metadata generation — INFO
All `generateMetadata`/`metadata` consts are static objects or per-slug lookups (e.g. `blog/[slug]/page.tsx` reads the in-memory array once per page at **build** under static export). `generateStaticParams` loops BLOG_POSTS at build only. No per-request heavy loops. `sitemap.ts` reads a 196 KB JSON at build (sitemap.ts:78) — build-time only.

### 8.4 Config — INFO
`next.config.ts`: `images.unoptimized: true` (required by static export) — heroes serve raw PNG (see 10.2). `experimental.sri`, `typescript.ignoreBuildErrors`, webpack alias for lru-cache — no perf impact. Static export + trailingSlash matches CF Pages. No `optimizePackageImports` override (Next's defaults already cover lucide-react).

---

## 9. Re-render storms (zustand)

### 9.1 Good patterns (verified)
- QRPreview.tsx:93-97 — individual selectors per field.
- CustomizeQRPreview.tsx:210-246 — `useCustomizeStore(useShallow((s) => ({...30 fields})))` — correct shallow subscription.
- AppHeader/ToolContentRouter — `useModeStore((s) => s.mode)` single-field.

### 9.2 Whole-store subscriptions without useShallow — CONFIRMED (3) + hook (1)
- `src/components/qr/BulkDownloadPanel.tsx:240` — `} = useBulkStore();` (30+ fields destructured, no selector) → re-renders on every bulk-store set (any row edit, progress tick while mounted on download step). PROBABLE MEDIUM.
- `src/components/qr/BulkQRPreview.tsx:579` — `} = useBulkStore();` (6 fields) → during generation the store mutates `isGenerating`/progress each tick ⇒ full panel re-render incl. memo-less `getTypeById` scan + grid diff. PROBABLE MEDIUM.
- `src/components/qr/CustomizeDynamicForm.tsx:553` — `} = useCustomizeStore();` → the whole customize form re-renders on any store change (ironic given :554-555 immediately re-subscribes two fields individually with selectors). MEDIUM-LOW.
- `src/lib/use-custom-options.ts:33` — `const s = useCustomizeStore();` with comment claiming "still only re-runs when one of these fields actually changes" — **incorrect without `useShallow`**: any unrelated customize-store change (step, banners, category) re-renders every consumer (CustomizeDownloadPage/Panel/Popup). CONFIRMED (comment-level bug, perf impact bounded by consumer size). 
- **Fix**: wrap each in `useShallow` (pattern already imported in CustomizeQRPreview) or split into per-field selectors.

### 9.3 getTypeById linear scans in render paths — LOW
`CustomizeQRPreview.tsx:250`, `BulkQRPreview.tsx:584`, `BulkDownloadPanel.tsx:241`, `DynamicForm.tsx:6` consumers: `getTypeById(id)` = `getQRTypes().find(...)` over 1,459 items per render (qr-types.ts:13353-13355). ~µs each after first allocation, but runs every render during slider drags. A one-time `Map<number, QRType>` index inside qr-types would make it O(1). LOW.

---

## 10. Fonts & images

### 10.1 lazy-fonts — CONFIRMED good design (INFO)
`lib/lazy-fonts.ts:12-29` injects one Google-Fonts stylesheet (36 families, `display=swap`) only when the customize tool activates (AppPageShell.tsx:721/751 call `loadCustomizeFonts()` on mode==='customize'). No fonts block first paint. `/public/fonts/*.ttf` (44 KB-860 KB, Inter.ttf = 860 KB) are fetched only by pdf-fonts.ts @font-face rules when a user actually adds custom PDF text (`pdf-fonts.ts:306-318`) — on-demand, `font-display: swap`. OK.

### 10.2 next/image vs raw <img> — LOW-MEDIUM
- Heroes use next/image with `priority` where it matters: PremiumHomePage.tsx:3122, BlogArticlePage.tsx:237, PdfHomePageClient.tsx:341, QRDemoImageHero.tsx:189 (`priority={currentMode === 'home'}`).
- Raw `<img>` count in components: ~37 (excluding 60 inside blog-data HTML strings). Tool hero illustrations are raw `<img>` but include explicit `width`/`height` (e.g. BarcodeLabelsClient.tsx:688-694 `width={1344} height={768} loading="eager" decoding="async"`) — no CLS.
- **Blog content images inside HTML strings have no width/height** (`blog-data.ts:79,244,347,495,623,792,…`: `<img src=… style="width:100%;max-width:800px…" loading="lazy">`) ⇒ CLS on every article as lazy images decode. MEDIUM-LOW for LCP/CLS scores on /blog/[slug].
- Because `images.unoptimized: true`, all images ship as original PNGs: largest blog content PNGs 354-496 KB (`public/blog/qr-codes-for-real-estate-content3.png` = 496 KB), heroes 100-400 KB — no WebP/AVIF variants. Suggest pre-converting to WebP at build (script) — biggest byte win on blog routes.

### 10.3 Preload/priority flags — INFO
`<Script>` GA is consent-gated; sw.js registration deferred to load (SWCustomRegister.tsx:62-69). No render-blocking font links in `<head>` (Geist via next/font self-hosted, layout.tsx:18-29). OK.

---

## Top 15 worst performance issues (ranked)

| # | Sev | Label | Issue | Evidence | Est. impact | Fix direction |
|---|---|---|---|---|---|---|
| 1 | HIGH | CONFIRMED | qr-types.ts (878 KB src / ~129 KB gz) transitively in PremiumFooter chunk loaded on ~65 pages incl. all calculators | PremiumFooter.tsx:22 → qr-store.ts:8 → qr-types.ts:13353; BasicCalculatorClient.tsx:9/512 | ~130 KB gz + parse on most routes; delays hydration | Store-agnostic footer; lazy store wiring |
| 2 | HIGH | CONFIRMED | Lazy-array optimization defeated: `QR_TYPES.length` allocates all 1,459 types at module init on home + customize | PremiumHomePage.tsx:69, CustomizeQRApp.tsx:81, qr-types.ts:13341 | 8-25 MB transient heap + long allocation burst on top pages | Hardcode count const |
| 3 | HIGH | CONFIRMED | blog-data.ts (~233 KB gz HTML) shipped to client on /blog + every article (whole BLOG_POSTS for 1 post) | BlogPage.tsx:1/22, BlogArticlePage.tsx:1/21 | +~230 KB gz per blog route | Split meta vs content; server-render article body |
| 4 | HIGH | CONFIRMED | Lanczos upscale up to 40 MP synchronous on main thread (~300-400 MB buffers) | ImageUpscalerClient.tsx:52-56, 341-351 | 2-30 s freeze / tab kill on mobile | OffscreenCanvas worker (enhance-worker exists) |
| 5 | HIGH | CONFIRMED | Window `touchmove {passive:false}` + mousemove attached for full preview lifetime on 2 top QR pages | QRPreview.tsx:465-468 (deps `[setDownloadSize,isMobile]`), CustomizeQRPreview.tsx:578-581 | Disables composited scroll for whole page on mobile | Drag-scoped attach (pattern: ImageResizerClient:2509) |
| 6 | MEDIUM | CONFIRMED | jsPDF/JSZip statically imported in ~14 image/qr tools incl. lib image-formats.ts | image-formats.ts:7; ImageResizerClient.tsx:52-53; DownloadPanel.tsx:5-6; QualityConverterApp.tsx:68-69 | ~100-130 KB gz eager per page before export click | `await import()` in handlers (barcode-labels pattern :306) |
| 7 | MEDIUM | CONFIRMED | Dead MutationObserver observing entire scroll subtree with empty callback | is-nested-scroll-blocker.ts:223-243 (call site AppPageShell.tsx:962) | No-op microtask per DOM commit, forever | Delete observer |
| 8 | MEDIUM | CONFIRMED | BulkQRPreview ResizeObserver never disconnected (leak per remount) | BulkQRPreview.tsx:703-713 | Growing observer set across step/mode switches | roCleanupRef disconnect |
| 9 | MEDIUM | CONFIRMED | pdf-render.ts uses jsDelivr CDN worker → offline/blocked = fake worker on main thread | pdf-render.ts:38-42 vs /pdf-worker.min.mjs used by 14 other tools | Offline PDF upload degrades to main-thread parse | Use local worker file |
| 10 | MEDIUM | CONFIRMED | 3 components + 1 hook subscribe to whole zustand store without useShallow | BulkDownloadPanel.tsx:240; BulkQRPreview.tsx:579; CustomizeDynamicForm.tsx:553; use-custom-options.ts:33 | Re-render large panels on any store change / progress ticks | useShallow or per-field selectors |
| 11 | MEDIUM | NEEDS-RUNTIME-CHECK | pdf-lib save() serializes merged output synchronously | PdfMergerClient.tsx:190/305 (same in splitter/organizer/extract) | Multi-second freeze on 50-100 MB merges | Size warning + progress; chunked save not available |
| 12 | MEDIUM | CONFIRMED | AppPageShell eagerly imports all 7 zustand stores + auto-save chain on every QR page | AppPageShell.tsx:128-136 → tool-collections.ts:19 (+lz-string) | Extra parse on QR routes even when only 1 tool used | Mode-scoped dynamic imports |
| 13 | LOW-MEDIUM | CONFIRMED | Blog article content `<img>` without width/height → CLS; PNG-only assets up to 496 KB (images.unoptimized) | blog-data.ts:79,244,347…; next.config.ts images.unoptimized | CLS on all article pages; heavy bytes | width/height attrs in content; WebP build step |
| 14 | LOW | CONFIRMED | TypeList search renders every match as animated cards (can be hundreds per keystroke) | TypeList.tsx:141,215; qr-types.ts:13374 | Keystroke jank on 1,459-type corpus | Debounce + cap 60 results |
| 15 | LOW | CONFIRMED | SWCustomRegister orientationchange listener never removed (lifetime-constant) | SWCustomRegister.tsx:41-43 | Single stale listener, root lifetime | Named fn + cleanup for hygiene |

Already-known items re-verified but **not** re-counted as new: dual scroll engines (AppPageShell.tsx:1051-1054 + ToolPersistenceUI.tsx:184-187 — now assessed as mode-exclusive, transient risk only), use-scroll-lock module-level state (untouched), 5× document-level touchmove (items #5 above are the two window-level members; ImageResizer:2511, PdfWatermark:1001, PdfAddText:638 are drag-scoped and clean).

## Count summary (this report, excluding retracted/known-only)

- CRITICAL: **0** new (known #1/#2 from worklog remain the only crash-class risks and were re-verified, not re-derived)
- HIGH: **5** (#1, #2, #3, #4, #5)
- MEDIUM: **7** (#6, #7, #8, #9, #10, #11, #12)
- LOW: **3** (#14, #15 + globals universal-selector notes)
- LOW-MEDIUM: **1** (#13)
- INFO: **11** (modules 1.5, observers 2.5, dual-engine context 2.6, canvas 3.5-3.8, toDataURL 3.7, PremiumHomePage 4.3, pdf-reorder 4.4, CSS 5.1-5.5, framer-motion 6, pdf scales 7.2-7.3, metadata 8.3, fonts 10.1, images 10.3)

## Positive findings worth keeping (do not regress)

- `await import()` for pdf-lib/pdfjs-dist in all 21 PDF clients; local `/pdf-worker.min.mjs` everywhere except pdf-render.ts.
- @tanstack/react-virtual used in BulkDataEntry (rows virtualized, stats memoized).
- `content-visibility: auto` blog cards; `backdrop-filter` disabled on mobile by policy; will-change scoped to drawers; `once:true` whileInView with custom scroll-root; PremiumHomePage motion-free; pdf page-reorder 30-thumb cap; oil-painting ops-budget guard; scanner worker pool with preWarm; PII-safe paste handlers with correct cleanups.
