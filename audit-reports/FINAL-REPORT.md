# QREndless — Extreme Full-Software Audit: FINAL CONSOLIDATED REPORT
**Date:** 2025-10-25 · **Mode:** READ-ONLY (zero source changes) · **Repo:** /home/z/my-project (Next.js 16.2.12, React 19, static export, ~226k lines, 103 tools)
**Verdict in one line:** The software is fundamentally healthy — no CRITICAL security hole, no data-exfiltration, all 8 runtime golden paths pass — but it carries **1 CRITICAL silent data-loss bug, 7 HIGH performance/silent-failure risks, and 37 MEDIUM defects** that must be fixed to honor the "no crash, no lag, no silent failure" promise.

---

## 1. EXECUTIVE SUMMARY

| Domain | CRITICAL | HIGH | MEDIUM | LOW | INFO | Report |
|---|---|---|---|---|---|---|
| Security (whole codebase) | 0 | 0 | 2 | 6 | 9 | audit-reports/2-security.md |
| Silent failures / error handling | 1 | 2 | 12 | 7 | 30+ | audit-reports/3-silent-failures.md |
| Performance (whole codebase) | 0 | 5 | 7 | 4 | 11 | audit-reports/4-performance.md |
| SEO (whole site) | 0 | 0 | 7 | 7 | 11 | audit-reports/5-seo.md |
| Scroll audit T21-T40 (Phase 4 B3-4) | 0 | 0 | 3 | 16 | 1 | audit-reports/1-phase4-batch3-4.md |
| Scroll audit T41-T60 (B5-6) | 0 | 0 | 2 | 19 | 20 | audit-reports/6a-phase4-batch5-6.md |
| Scroll audit T61-T81 (B7-8) | 0 | 0 | 2 | 17 | 4 | audit-reports/6b-phase4-batch7-8.md |
| Scroll audit T82-T103 PDF (B9) | 0 | 0 | 2 | 4 | 2 | audit-reports/7-phase4-batch9-pdf.md |
| **TOTAL (deduped)** | **1** | **7** | **~37** | **~75** | **~88** | this file |

**What's verified GOOD (headline):**
- **Security posture is strong.** 0 CRITICAL/0 HIGH. Password/passphrase/UUID/hash all use `crypto.getRandomValues`/`subtle.digest`; no eval/`new Function`; no hard-coded secrets; hardened CSP/_headers; decoded-QR URLs pass `getSafeUrl`/`sanitizeHref` (blocks `javascript:/data:` + private IPs); SW never caches API responses; GA consent-gated (GDPR fail-closed).
- **100% browser-based claim verified:** zero fetch/XHR in any PDF/image/QR-decode client; pdf-lib/pdfjs all local; local `/pdf-worker.min.mjs` on 22/22 PDF tools.
- **Registry parity perfect:** 112/112 routes exist on disk; sitemap 1,769 URLs all trailing-slash; 1,282 dynamic QR-type URLs 1:1 with `generateStaticParams` (feared soft-404 mass disproved).
- **Runtime golden paths all pass** (headless Chromium, desktop + 375px mobile): QR generate→download, calculator math, password gen, image resize, PDF merge, scroll engines, sticky footer, 404s.
- Scroll architecture on tool routes is clean CSS-based scrolling (dual-engine risk is mode-exclusive, not concurrent).

**What's broken (headline):**
1. **CRITICAL — auto-save silently discards drafts >4 MB** and all auto-save failures are prod-invisible (`auto-save.ts:353,358-360` + `logger.ts:18-25`).
2. **HIGH ×5 performance:** qr-types.ts (~129 KB gz) rides PremiumFooter onto 65 pages incl. every calculator; `QR_TYPES.length` materializes 13k-array at module init; blog-data.ts ~233 KB gz shipped client-side to render 1 article; Lanczos upscaler up to 40 MP synchronous main-thread freeze (2-30 s); lifetime `touchmove {passive:false}` on 2 top QR pages.
3. **HIGH ×2 silent failures:** logger.ts no-ops in prod (amplifies ~40 failure sites into silence); false "Copied!" success shown while clipboard failed (iOS Safari/HTTP) across ~30 tools.
4. **MEDIUM ×37:** from clipboard dead buttons (~30 tools) to unthrottled share endpoint, ZPL third-party upload, unbounded calculator loops (62 number-wheel fields, 2 freeze paths), 7 SEO schema defects, no large-PDF guardrails.

---

## 2. SCOPE & METHOD
- **Static:** 8 parallel/sequential read-only audit passes (scroll ×5 batches, security, silent-failure, performance, SEO). Every tool row backed by actual file reads (not grep-only). Evidence: file:line + snippet + CONFIRMED/PROBABLE/NEEDS-RUNTIME-CHECK.
- **Dynamic:** headless-Chromium runtime verification of 8 golden paths + mobile viewport + 404 + orphan routes + console/error capture.
- **Coverage:** 103/103 tools have individual audit rows (T01-T20 in prior phases; T21-T40, T41-T60, T61-T81, T82-T103 this round). Plus shells (AppPageShell, ContentPageShell, PdfToolWorkspace, ImageToolShell, GeneratorToolShell), lib, SW, functions/.

## 3. CRITICAL (1) — fix immediately
| # | Finding | Evidence | Label |
|---|---|---|---|
| C-1 | **Auto-save silently loses user work.** Drafts >4 MB are never saved (`if (json.length > maxBytes) return; // silent skip`); dual-write failures (localStorage+IndexedDB) are logged only — and logger no-ops in prod. Tab close = work gone, zero feedback. | `src/lib/auto-save.ts:353,358-360`; `src/lib/logger.ts:18-25` | CONFIRMED |
| | **Fix (suggested):** one-time user-visible toast "Draft too large to auto-save — download your work" (toast model already exists at BulkQREndlessApp.tsx:462-483); make logger.error always visible (console.error) in prod. | | |

## 4. HIGH (7)
| # | Finding | Evidence | Label |
|---|---|---|---|
| H-1 | qr-types.ts (~129 KB gz) reaches 65 pages incl. every calculator via PremiumFooter→qr-store chain | `PremiumFooter.tsx:22` → `qr-store.ts:8` → `qr-types.ts:13353`; rendered `BasicCalculatorClient.tsx:512` | CONFIRMED |
| H-2 | "Lazy" 13k-array defeated: `QR_TYPES.length` allocates all 1,459 types at module init on home + customize | `PremiumHomePage.tsx:69`, `CustomizeQRApp.tsx:81`, Proxy `qr-types.ts:13341` | CONFIRMED |
| H-3 | blog-data.ts ~233 KB gz of HTML shipped to client on /blog + every article (whole array to render 1 post) | `BlogPage.tsx:1/22`, `BlogArticlePage.tsx:1/21` ('use client') | CONFIRMED |
| H-4 | Lanczos upscale up to 40 MP synchronous on main thread (~300-400 MB buffers, 2-30 s freeze, no Worker) | `ImageUpscalerClient.tsx:52-56,341-351` | CONFIRMED (freeze threshold NEEDS-RUNTIME-CHECK) |
| H-5 | Lifetime window `touchmove {passive:false}` + mousemove on 2 top QR pages for preview-drag's whole life | `QRPreview.tsx:465-468`, `CustomizeQRPreview.tsx:578-581` | CONFIRMED |
| H-6 | logger.ts prod no-op makes ~40 failure sites invisible (idb-storage, download-utils, worker-pool, design-file…) | `logger.ts:18-25` | CONFIRMED |
| H-7 | False "Copied!" on clipboard failure: unawaited `navigator.clipboard?.writeText` + unconditional `setCopied(true)`; same in hash/password/uuid fallbacks ignoring `execCommand` result | `WordPressPluginClient.tsx:88-90` + ~30 tool copy buttons | CONFIRMED |

## 5. MEDIUM (37 — grouped)
**Security (2):** M-1 ZPL tool hidden form POSTs user label content to api.labelary.com (contradicts "data never leaves device"; `ZPLGeneratorClient.tsx:1293-1302`); M-2 unauthenticated/unthrottled 256 KB D1 write endpoint (`functions/api/qr/share.ts:23-102`).
**Silent failures (12):** clipboard catch-silent dead Copy buttons ~30 tools; DownloadPanel logo-composite `Image.onload` without onerror → hang forever (`DownloadPanel.tsx:322-326,358-362`); pdf-merger blank-thumbnail `catch{/*skip*/}` + unguarded `await import('pdf-lib')` (`PdfMergerClient.tsx:165,167,190`); shared-design link restore yields default QR silently (`qr-custom-renderer.ts:9285-9288`); QRErrorBoundary only on 3 of 103 tools; qr-expiry-checker uses jsDelivr CDN pdfjs worker (`pdf-render.ts:38`); image-collage empty-cell silent skip; hash-generator 500 MB → ~1 GB transient allocation; base64 tool no input cap (200 MB file → OOM); + 3 more in report.
**Performance (7):** jsPDF/JSZip eager in ~14 tools; dead MutationObserver with empty callback observing scroll subtree (`is-nested-scroll-blocker.ts:223-243`); BulkQRPreview ResizeObserver never disconnected (`BulkQRPreview.tsx:703-713`); whole-store zustand subscriptions without useShallow (4 sites); pdf-lib `save()` sync serialization burst; AppPageShell statically imports all 7 stores (`AppPageShell.tsx:128-136`); unbounded calculator rendering: compound-interest year table (`CompoundInterestClient.tsx:158,165-173,284-306`) + retirement `Math.max(...rows.map)` RangeError (`RetirementCalculatorClient.tsx:208,237-249,259-261`).
**SEO (7):** global FAQPage on every page without visible Q&As (`layout.tsx:416-482`); BreadcrumbList position-2 = homepage on 12 routes (`ToolSeoContent.tsx:86`); SoftwareApplication url hardcoded to homepage on 12 routes (`ToolSeoContent.tsx:111`); /qr-expiry-checker ships 3 app entities + 2 BreadcrumbLists (`expiry-schemas.ts:146/189/208`); lastmod = build date on all 1,769 URLs (`sitemap.ts:24`); 4 noindex legal pages in sitemap (`sitemap.ts:143-150`); 5 broken blog links + /pdf/ hub missing from sitemap (`part-3.ts:380,388,410`; `blog-data.ts:2989,3058`; route-config.ts).
**Scroll/UX (8):** T21/T23/T24 base64-in-state up to ~100 MB strings (`ImageResizerClient.tsx:601-608`, `ImageRotatorClient.tsx:375`, `ImageFlipperClient.tsx:306-309`); 62 `type="number"` fields without onWheel guard across 20 calculator tools (value spins on scroll); PDF tools lack large-file guardrails (T82/T85/T94/T99/T100/T101 unbounded loops); T85 result grid eager `<img>` for every page; T47/T48 file-size pre-checks missing.
**Full per-item detail with file:line in the 8 domain reports.**

## 6. LOW / INFO (selected)
- LOW: `window.open('_blank')` without noopener ×3 (DownloadPanel:966, BulkDownloadPanel:1739, GlobalPersistenceUI:253); GA4 sends location.href incl. query params (`pwa-analytics.ts:87`); regex-only sanitizeSVG as sole innerHTML sanitizer (latent; current inputs escaped upstream `qr-custom-renderer.ts:6497/9529`); copyTimer unmount leaks ×16 tools; scientific-calculator keydown resubscribed per keystroke + framer-motion on 33 keys; blog `<img>` no width/height (CLS); age-calculator build-date hydration mismatch (`AgeCalculatorClient.tsx:153-157`); 15 number-wheel fields (T53/T56/T58/T60); T62 sticky-thead correct but unbounded rows.
- INFO: backdrop-blur actually **25** in src (mobile-disabled via `globals.css:429-437`) — prior ×177 figure retracted; dual scroll engines are **mode-exclusive** (AppPageShell=home/QR-app only, ContentPageShell=tools) — CRITICAL #1 downgraded to transient-risk; invalid schema enum `UtilitiesApplication` ×17; stale T92/T93 crypto prose vs real AES-256 code; doc-drift "silently ignored" comments ×4 (errors ARE surfaced); dev-server Turbopack dropped 2 connections during rapid cold-compile (dev-only, 200 on retry).

## 7. PER-TOOL COVERAGE (103/103)
| Batch | Tools | Result |
|---|---|---|
| T01-T20 QR/barcode (prior phases) | 20 | dual-engine zone; engines mode-exclusive; prior CRITICAL #1/#2 documented |
| T21-T30 image core | 10 | 0C/0H/3M (T21,T23,T24 base64-state)/7L — touchmove:2511 re-classified drag-scoped |
| T31-T40 image utils + pwd | 10 | 0C/0H/0M/9L/1I — cleanest batch; T40 uses crypto RNG ✓ |
| T41-T50 generators/encoders | 10 | 0C/0H/2M (T47 hash 1GB, T48 base64 no-cap)/19L |
| T51-T60 text tools + calc 1 | 10 | 0C/0H/0M/19L — 15 number-wheel fields; T59 hydration |
| T61-T71 calculators | 11 | 0C/0H/2M (T62 unbounded table, T70 RangeError)/7L |
| T72-T81 calculators | 10 | 0C/0H/0M/10L — cleanest calculator batch |
| T82-T103 PDF tools | 22 | 0C/0H/2M (guardrails, T85 grid)/4L — PdfToolWorkspace 100% presentational ✓ |

## 8. RUNTIME VERIFICATION (headless Chromium — all PASS)
| Path | Result | Notes |
|---|---|---|
| Home render + scroll engine + footer | PASS | wheel scrolled inner container 0→1200; footer visible at bottom (maxScroll 10,339) |
| QR generator: select type → live preview → Generate → Download PNG | PASS | 29×29 modules, LIVE/ECC-M badges; zero page errors |
| Basic calculator 2+3=5 | PASS | recursive-descent evaluator (no eval) |
| Password generator | PASS | 16-char crypto password output |
| Image resizer: upload 64×64 → width 32 → Resize | PASS | 32×32 output rendered |
| PDF merger: 2 uploads → Merge → Download | PASS | page counts live; <2 files correctly disabled with message |
| Mobile 375px loan calculator | PASS | no horizontal overflow; footer reachable at bottom of 16k-px scroll |
| Blog index | PASS | H1 + 55 cards |
| /pdf/ hub, /api-docs/ (orphans) | RENDER OK | 200; flagged separately for sitemap/SEO (M, SEO) |
| 404 handling | PASS | nonexistent URL → 404 |
| Console hygiene | 2 benign warnings | non-static-position scroll hint; "Temporary Storage" notice |

## 9. RETRACTED FINDINGS (false positives — excluded from all counts)
1. **`pb-ax` (AppPageShell.tsx:504)** — not a real issue; misread earlier.
2. **ToolPersistenceUI.tsx "syntax error"** — file compiles clean; dev.log shows no syntax error; retracted.
3. **backdrop-blur ×177** — actual count **25** in src; no blur-2xl/3xl; disabled on mobile by CSS.
4. **Dual scroll engines always-on (prior CRITICAL #1)** — engines are mode-exclusive (home-only vs tool-only); re-classified transient risk, not concurrent double-scroll.
5. **`touchmove {passive:false}` "permanent engines" ×5** — re-verified: ImageResizerClient:2511, PdfAddTextClient:638, PdfWatermarkClient:1001 are drag-scoped with full cleanup (re-classified LOW); QRPreview:465/CustomizeQRPreview:578 remain lifetime listeners (now H-5, perf framing).
6. **type-sitemap-urls.json soft-404 mass** — disproved: 1,282/1,282 URLs map to generated routes.
7. **"Barbara" scrolling library** — grep artifact (barba), no such dependency.

## 10. REMEDIATION ROADMAP (suggested order, not applied)
1. **P0 (user-data loss):** C-1 auto-save toast + logger prod visibility (H-6) — 2 small edits.
2. **P1 (perf, biggest wins):** store-agnostic PremiumFooter (H-1), hardcode TOTAL_TYPES (H-2), split blog meta/content (H-3), move Lanczos to existing enhance-worker (H-4), drag-scope QRPreview listeners (H-5).
3. **P1 (trust):** shared `safeCopyToClipboard` (H-7, ~30 tools), consent-label or localize ZPL Labelary (M-1), rate-limit share endpoint (M-2).
4. **P2 (correctness):** 62 number-wheel fields via shared NumberInput; clamp T62/T70 loops; DownloadPanel onerror+timeout; wrap pdf-merger addFiles; QRErrorBoundary in Pdf/Image/Content shells; local pdfjs worker in pdf-render.ts.
5. **P2 (SEO):** ToolSeoContent URL props (1 file/12 routes), /pdf/ into route-config, sitemap noindex filter + real lastmod, 5 blog links, enum rename.
6. **P3:** base64-in-state → blob URLs (T21/T23/T24), onerror revoke paths, delete dead code (MutationObserver, T83 Reorder import), stale prose refresh.

## 11. ARTIFACTS
- 8 domain reports: `/home/z/my-project/audit-reports/1…7-*.md` (per-tool full-row matrices with file:line evidence)
- Runtime screenshots: `audit-reports/rt-qr-gen-1.png`
- Shared worklog: `/home/z/my-project/worklog.md` (8 agent sections)
- **Zero source files modified** during this audit.
