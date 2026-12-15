# Task 2 — Whole-Codebase SECURITY Audit (READ-ONLY)

Repo: /home/z/my-project (Next.js 16.2.12 App Router, React 19, static export → Cloudflare Pages, 103 tools).
Scope: `src/`, `public/`, `functions/`, `next.config.ts`, `package.json`, `.env` presence, plus spot checks of `chrome-extension/` and `wordpress-plugin/`.
Method: ripgrep sweeps over the whole repo + targeted `Read` confirmation of every hit that could be a real sink. No source modifications were made.

Overall verdict: **No CRITICAL, no HIGH findings.** The codebase shows mature, previously-applied security fixes (M1/M2/M3/L1/L2/H1 markers in-code). 2 MEDIUM, 6 LOW, several INFO. Most checklist areas verified CLEAN.

---

## 1. XSS surfaces

### 1.1 dangerouslySetInnerHTML inventory (282 hits)
- ~272 of 282 are `type="application/ld+json"` script tags rendering `JSON.stringify(<static object>)` — layout.tsx:347/376/418/487/526, ToolSeoContent.tsx:71/97, and every tool `page.tsx` (e.g. gs1-digital-link/page.tsx:192-204). **CONFIRMED safe** (static first-party data, JSON.stringify escapes `</script>` in strings via `<` handling caveat noted: JSON.stringify does not escape `</script>` — but none of the static schema objects contain user input, so no vector today; INFO).
- Human-readable sinks (all confirmed by Read):
  - `src/components/blog/BlogArticlePage.tsx:251` — `__html: safeContent` where content passes `sanitizeHtmlSync()` (DOMPurify, explicit allowlist, iframe-src allowlist hook, regex fallback) — `secure-utils.ts:161-207`. **CONFIRMED safe.**
  - `src/components/qr/DecoderApp.tsx:1026` — `highlightCode(codeOutput, activeFormat)`. `codeOutput` is attacker-controllable (decoded QR payload). Verified `highlightCode` **HTML-escapes `& < >` first** (DecoderApp.tsx:224-227) before adding color spans. **CONFIRMED safe.**
  - `src/app/pdf-add-text/PdfAddTextClient.tsx:1043`, `pdf-watermark:1795` (static `FONT_FACE_CSS`), `uuid-generator:248` (static CSS). **Safe.**
  - `CustomizeDownloadPanel.tsx:511, 1138, 1180, 1202, 2243` — `sanitizeSVG(previewSvg)` where previews are first-party static template strings (`dotPreviewSvg`, `arrangementPreviewSvg`, `framePreviewHtml` from qr-frame-templates.ts). No user input in these strings. **Safe today.**

### 1.2 innerHTML / document.write / insertAdjacentHTML
- No `insertAdjacentHTML`, no `outerHTML=` assignments, no `document.write` in src except:
  - `src/lib/qr-generator.ts:1226-1243` `printQR()` — `printDoc.write` writes only static scaffolding; QR content injected via `createElement` + `container.innerHTML = qrContent` where qrContent = `sanitizeSVG(svgString)` (app-generated SVG with XML-escaped user text — see 1.4) or `<img src="${dataUrl}">` where dataUrl is a locally generated canvas PNG data URL. **CONFIRMED safe** (document.write is used but only for static strings — note as style, not vuln).
  - `src/app/barcode-embed/BarcodeEmbedClient.tsx:464-481` — M2 SECURITY FIX verified: DOM API only, `img.src = renderResult.dataUrl` (canvas data URL), title via `doc.title` property. **CONFIRMED safe.**
- QRPreview.tsx:423 and CustomizeQRPreview.tsx:539 — comments confirm the old innerHTML path was replaced by DOM API (values numeric). **Verified-clean.**

### 1.3 javascript: / data: URI sinks
- All QR/barcode **decoded-URL opening** paths go through `getSafeUrl()` / `sanitizeHref()`:
  - `src/lib/scanner-store.ts:54, 110-121` — blocks `javascript:, data:, vbscript:, file:`, http/https only, plus `isUrlSafe()` SSRF guard (blocks localhost/private IP ranges).
  - `src/lib/decoder-store.ts:171-176, 283-288, 456-500` — `sanitizeHref()` applied before any HTML/JS output format; `escapeHtml`/`escapeForCode` for code outputs.
  - ScannerApp.tsx:1756, BulkScanner.tsx:617, 729 — `window.open(safeUrl, '_blank', 'noopener,noreferrer')`.
- SVG `xlink:href` — only in static logo presets (logo-presets.ts:41) and in the sanitizer regex itself. No user-controlled `xlink:href`.

### 1.4 User text → SVG paths (QR labels / frame text)
- `src/lib/qr-custom-renderer.ts:6497-6528` — `escapeXml()` applied to all user text before `<text>` interpolation (lines 6375, 9529, 9632, 9644); color values pass allowlist regex + XML escape (6171-6173 "M2 SECURITY FIX"). **CONFIRMED safe.**
- `src/lib/secure-utils.ts:78-88` — `sanitizeSVG()` is **regex-based** (strips `<script>` blocks, `on*` attrs, `javascript:`/`data:text/html` hrefs). Regex sanitizers are bypassable in general (e.g. it does **not** strip `<iframe>`, `<foreignObject>`, `<animate attributeName="href">`, or nested `<scr<script>ipt>` tricks).

**F-LOW-1 — PROBABLE — sanitizeSVG (regex) is the only sanitizer on innerHTML paths.**
- Evidence: `src/lib/secure-utils.ts:78-88`; consumed at `src/lib/qr-generator.ts:1216,1232` and `CustomizeDownloadPanel.tsx:511...`.
- Impact: today every injected user string is XML-escaped upstream and templates are first-party, so no live vector; a future code path that interpolates raw user SVG/text into an "SVG string" would bypass it.
- Fix: route SVG strings through `DOMPurify` with `USE_PROFILES: {svg: true, svgFilters: true}` instead of regex; keep regex as fallback only.

**F-LOW-2 — CONFIRMED — HTML-to-PDF preview iframe.** `HtmlToPdfClient.tsx:668-674`: `<iframe srcDoc={htmlInput} sandbox="">` — `sandbox=""` disables scripts AND same-origin; DOMParser path strips script/style/template (line 374) before jsPDF text extraction. **Verified safe** (listed here because it is the most dangerous-looking sink — it is correctly sandboxed).

---

## 2. Code execution (eval / new Function / string timers)

**VERIFIED CLEAN.**
- Zero hits for `eval(`, `new Function(`, `Function('...')`, `setTimeout('...')`, `setInterval('...')` in `src/` (regex sweep of whole tree).
- `ScientificCalculatorClient.tsx:95-116` and `BasicCalculatorClient.tsx:31` explicitly document the "M3 SECURITY FIX": dynamic expression evaluation replaced by a pure recursive-descent parser. The old evaluator also whitelisted globals (ScientificCalculatorClient.tsx:36).
- CSP (`public/_headers:331`) removes `'unsafe-eval'` from script-src — a second layer that would catch regressions.

---

## 3. Hard-coded secrets

**VERIFIED CLEAN.**
- Pattern sweep `ghp_…|github_pat_…|sk-…|AKIA…|AIza…` across the whole repo (excluding node_modules/.git): **0 hits**.
- `.env` exists at repo root (50 bytes) but is covered by `.gitignore` rule `.env*` and is **not git-tracked** (`git ls-files` shows no .env). Read-only presence noted; contents not needed for this audit.
- `next.config.ts`: only `process.env.NODE_ENV`; no secrets inlined. Notable: `allowedDevOrigins` contains a sandbox preview host (dev-only, no secret).
- Server-side secrets are all env bindings: `functions/api/contact.ts:35-41` (`TURNSTILE_SECRET_KEY`, `ADMIN_TOKEN`, `EMAIL_SECRET`, `DB`). No literals.
- `public/` service-worker-related files (`sw.js`, `update-guard.js`, `js/ga-consent-default.js`): no config keys, no tokens.
- Expected public identifiers (not findings): AdSense `ca-pub-2238618379690676` (layout.tsx:339, AdSenseFooter.tsx:44, public/ads.txt) and GA4 `G-QS7J65TD6G` (GoogleAnalytics.tsx:42 hardcoded fallback — **F-INFO-1**: public measurement ID, fine to publish; recommend keeping it in env anyway).
- `wrangler.jsonc`, `cloudflare/*` workers: token names only, values from env.

---

## 4. Randomness: password / passphrase / UUID / hash generators

**VERIFIED CLEAN — all four security-relevant generators use Web Crypto.**
- Password: `PasswordGeneratorClient.tsx:26-35` — `crypto.getRandomValues` with rejection sampling (unbiased), Fisher–Yates shuffle. **CONFIRMED.**
- Passphrase: `PassphraseGeneratorClient.tsx:72-81` — unbiased `crypto.getRandomValues` integer per word. **CONFIRMED.**
- UUID: `UuidGeneratorClient.tsx:58-114` — v4 from `crypto.getRandomValues(bytes)`, v7 timestamp+random from same. **CONFIRMED.**
- Hash: `HashGeneratorClient.tsx:142` — `crypto.subtle.digest` (SHA-*) + pure-JS MD5; file hashing local only. **CONFIRMED.**
- Shared ID generation: `secure-utils.ts:26-56` — `crypto.getRandomValues` + rejection sampling; `bulk-store.ts:323` "no Math.random" row IDs; `worker-pool.ts:185` `crypto.randomUUID()`.
- Remaining `Math.random()` uses are **non-security** (verified each): canvas noise for artistic effects (`ImageToOilPaintingClient.tsx:154`, `qr-custom-renderer.ts:5359,5838`), local temp file IDs (`ImageToPdfClient.tsx:86`, `ImageCollageClient.tsx:152`, `JpgToPdfClient.tsx:197`, `ImageCombinerClient.tsx:162`), room IDs in square-footage calculator, and a DOM-id fallback in `RobotsTxtGeneratorClient.tsx:62` (crypto.randomUUID preferred, Math.random fallback — ids only, not tokens). No security token uses Math.random. **No HIGH finding.**

---

## 5. window.open / target="_blank"

- All 30+ JSX `target="_blank"` anchors carry `rel="noopener noreferrer"` (checked every multi-line hit: ExifViewerClient:685, BarcodeLookupClient:760/919, WordPressPluginClient:180/196, BlogArticlePage:120, LegalContent 20×, gs1-digital-link 4×, barcode-embed 2×, etc.). **VERIFIED CLEAN.**
- blog-data.ts (9,459 lines) and qr-types.ts (13,381 lines): link-containing content is rendered through React components / DOMPurify-sanitized blog HTML — no raw anchors bypass rel.

**F-LOW-3 — CONFIRMED — `window.open` without `noopener` (3 sites, inconsistent with the rest).**
- `src/components/qr/DownloadPanel.tsx:966` — `window.open('https://wa.me/?text='+encodeURIComponent(encodedContent), '_blank')`.
- `src/components/qr/BulkDownloadPanel.tsx:1739` — same wa.me pattern.
- `src/components/shared/GlobalPersistenceUI.tsx:253` — `window.open(url, '_blank')` (same-origin share URL).
- Impact: opened page gets `window.opener` to the app tab (reverse-tabnabbing). Destinations are wa.me (trusted) and the site itself — low practical risk, but inconsistent with the hardened call sites (ScannerApp.tsx:1756 etc.).
- Fix: append `'noopener,noreferrer'` third arg everywhere (window.open accepts it like a features string).
- Note: `QualityConverterApp.tsx:1571`, `CustomizeDownloadPage.tsx:407`, `GS1DigitalLinkClient.tsx:614`, `WordPressPluginClient.tsx:126` already pass noopener — copy that pattern.

**F-INFO-2 — NEEDS-RUNTIME-CHECK — Safari download path opens data: URL in a tab.** `src/lib/download-utils.ts:67` `window.open(dataUrl, '_blank')` for raster downloads on Safari. Content is a locally generated PNG/JPEG data URL (cannot script); Chrome blocks top-level data: navigation entirely. Functional-availability check, not a vuln.

**F-INFO-3 — printQR / BarcodeEmbed open `window.open('','_blank')` then write static scaffolding — safe.**

---

## 6. postMessage

**VERIFIED CLEAN.**
- All `postMessage` / `message` listeners are **own Web Workers** (zxing-worker.ts, enhance-worker.ts, worker-pool.ts:265, qr-processing-engine.ts:470-471, BulkDownloadPanel.tsx:25 MessageChannel). No `window.addEventListener('message', …)` anywhere in `src/` or `public/`; no third-party iframes posting messages.

---

## 7. External network calls — full destination inventory

| Destination | Trigger | Data sent | Where |
|---|---|---|---|
| www.googletagmanager.com, www.google-analytics.com | GA4 (consent-gated) | events w/ tool names, formats, timings — **no QR content, no PII** | analytics.ts, GoogleAnalytics.tsx |
| pagead2.googlesyndication.com, googleads.g.doubleclick.net, tpc.googlesyndication.com, www.googleadservices.com | AdSense (layout.tsx:337-341 + AdSenseFooter, consent-gated) | ad request | layout.tsx |
| static.cloudflareinsights.com / cloudflareinsights.com / /cdn-cgi/rum | CF Web Analytics | metrics | CSP allowlist, _headers |
| fonts.googleapis.com, fonts.gstatic.com | Google Fonts | standard font fetch | lazy-fonts.ts, _headers |
| challenges.cloudflare.com | Turnstile (contact form) | CAPTCHA token | ContactForm.tsx → contact.ts |
| world.openfoodfacts.org, openlibrary.org (+ images.openfoodfacts.org, covers.openlibrary.org img) | Barcode lookup (T11) | the barcode digits the user searches | BarcodeLookupClient.tsx:242 (with `isUrlSafe` guard, H1 SECURITY FIX) |
| **api.labelary.com** | **ZPL preview (T19) — user clicks "Labelary"** | **the user's ZPL file content (labels can contain addresses/PII)** | ZPLGeneratorClient.tsx:1293-1302 hidden form POST |
| qrendless.pro `/api/contact/` | Contact form (explicit) | name/email/message + IP (CF header) stored in D1 | ContactForm.tsx:117 → functions/api/contact.ts |
| qrendless.pro `/api/qr/share` (POST) + `/api/qr/share/:id` (GET) | Design share link >6KB | **compressed visual design JSON (≤256KB), incl. `frameText` user text + logo dataURL — NOT QR payload/formData** | CustomizeDownloadPage.tsx:594, CustomizeQRApp.tsx:966, functions/api/qr/share*.ts |
| User-supplied URLs | QRExpiryChecker reachability ping (no-cors HEAD/GET, 8s timeout) | URL itself to its own host | QRExpiryChecker.tsx:139 |
| User-supplied URLs | BulkScanner "from URLs" image fetch (CORS) | URL itself | BarcodeScannerClient.tsx:1196 |
| User-supplied Google Sheets CSV URL | Bulk QR import | URL itself | BulkDataEntry.tsx:1370 |
| User-supplied page URL | HTML-to-PDF "Enter URL" mode (CORS) | URL itself | HtmlToPdfClient.tsx:342 |

- **PDF tools verified local-only**: `pdf-protect`, `pdf-unlock`, `pdf-compressor`, `pdf-merger`, `pdf-splitter`, `pdf-rotator`, `pdf-crop` — **zero** fetch/XHR in the clients; pdf-lib/@cantoo/pdf-lib/pdfjs-dist bundled (`public/pdf-worker.min.mjs` local). **CONFIRMED "100% browser-based" for all PDF tools.**
- **Image tools verified local-only**: all exports via canvas/blob; the `fetch()` hits in image clients fetch local blob: data URLs (ImageExifRemoverClient:440, ImageFlipperClient:532, BarcodeVerifierClient:766, QualityConverterApp:1527, converter-store:188 — data-URL→Blob fast path).
- **QR decode verified local-only**: jsQR/zxing in workers; no upload of scanned images.
- `logger.ts` — **no network**, dev-only console wrapper (logger.ts:18-26). `analytics.ts` — gtag events with tool names/types only, no content. `pwa-analytics.ts` — see F-LOW-4. `geo-detect.ts` — **no network** (edge-set cookie, fail-closed GDPR default; v2 removed /cdn-cgi/trace fetch). `idb-storage.ts` — local IndexedDB only.

**F-MEDIUM-1 — CONFIRMED — ZPL Labelary preview uploads user label content to a third party, contradicting the "100% browser-based / data never leaves your device" promise for T19.**
- Evidence: `src/app/zpl-generator/ZPLGeneratorClient.tsx:1293-1302` — hidden `<form action="https://api.labelary.com/v1/printers/..." method="post" encType="application/octet-stream" target="_blank">` triggered by the Labelary button.
- Impact: ZPL (often shipping addresses, patient/asset IDs) is POSTed to labelary.com; also the spawned tab retains `window.opener` (forms cannot set rel=noopener).
- Fix: label the button explicitly "Preview on Labelary.com (external)" + one-click consent, and/or switch to `window.open('','_blank','noopener,noreferrer')` + programmatic POST; alternatively render ZPL locally (canvas) and drop the external call.

**F-MEDIUM-2 — CONFIRMED — unauthenticated, unthrottled D1 write endpoint (`POST /api/qr/share`).**
- Evidence: `functions/api/qr/share.ts:23-102` — only protections are an Origin allowlist (absent on non-browser clients → bypassable with curl) and a blacklisted-substring check (`'<script'`, `'onerror='`… — line 69-75; largely ineffective because payloads are LZ-compressed and the check is not the real defense). No rate limit, no CAPTCHA, no size accounting beyond the 256KB cap; each hit inserts a row with 30-day TTL (lazy-deleted only on read of the same ID).
- Impact: cheap DB-flood/cost abuse (256KB rows × unthrottled), D1 free-tier exhaustion. Contrast: `contact.ts` has Turnstile + honeypot + per-IP AND per-email rate limits (contact.ts:64-66) — the share endpoint has none of it.
- Fix: apply the same per-IP rate limit pattern used in contact.ts (D1 count on `(ip, created_at)`), and/or a Turnstile gate, and a global expired-row sweep.

**F-LOW-4 — CONFIRMED — pwa-analytics stores and ships `location.href` (incl. query strings) to GA4.**
- Evidence: `src/lib/pwa-analytics.ts:87` `source: location.href`, sent as GA4 event param (line 96-101).
- Impact: any UTM/campaign params leak to GA with install events; not tool content, but URL params can occasionally carry user-typed values (e.g. `?q=` SearchAction target defined in layout.tsx:361).
- Fix: send `location.pathname` only.

**F-INFO-4 — share-link server state includes user `frameText` + logo dataURL stored in D1 for 30 days** (functions/api/qr/share.ts:81-86). QR **payload** (form data) is verified NOT serialized (`CustomizeDownloadPage.tsx:560-580` keys list is visual-only) — good privacy design; noted for the privacy policy page.

---

## 8. File handling (uploads)

- **Size limits present where risk is highest**: Image Resizer 50MB (`ImageResizerClient.tsx:332-340`); every image tool client has a `file.size >` check (21 files verified by sweep); bulk scanner enforces `MAX_FILE_SIZE` + canvas-memory guard `MAX_CANVAS_BYTES` (`BulkScanner.tsx:912-950, 1120-1122`); CSV import 5MB / 10k rows / 4k-char fields (`bulk-store.ts:46-49`); logo upload 5MB + 800KB recompress + load-probe (`CustomizeDownloadPanel.tsx:705-729`).
- **SVG uploads rejected for logos** — MIME and extension check (`CustomizeDownloadPanel.tsx:705-708`, "L2 SECURITY FIX"; DownloadPanel consistent). SVG is never rendered inline from user files.
- **Type validation**: every PDF client requires `type === 'application/pdf' || /\.pdf$/i` (verified across merger/compressor/to-jpg/protect/unlock/splitter/rotator/crop). A mis-typed file fails pdf-lib parsing with user-visible errors — no execution surface.

**F-LOW-5 — CONFIRMED — PDF tools have no file size cap (deliberate).**
- Evidence: FAQ text in `PdfMergerClient.tsx:80` / `PdfCompressorClient.tsx:98` "no hard limit … device memory"; no `size >` guard in any PDF client.
- Impact: a multi-hundred-MB PDF can OOM the tab (self-DoS only, nothing is uploaded).
- Fix: soft warning threshold (e.g. >150MB) before readAsArrayBuffer.

**F-INFO-5 — NEEDS-RUNTIME-CHECK — pdfjs-dist 6.3.289 parses untrusted PDF bytes in a worker.** No known-bad API usage found (no `disableWorker`, worker served same-origin `public/pdf-worker.min.mjs`); keep the dependency patched — pdf.js historically ships fixes for malicious-PDF parsing bugs.

---

## 9. Downloads (blob/data URLs, filenames)

- All downloads use `URL.createObjectURL` + anchor `download` (or data: on Safari) — safe primitive. Object URLs revoked on reset across clients (verified pattern; known orphan count 116/264 is a functional, not security, issue).
- Filenames: fixed tool names (`qrendlesspro-qr-code`), original-file basenames (PDF tools), and sanitized user text in BarcodeEmbedClient (`data.replace(/[^a-zA-Z0-9-]/g,'_')`, BarcodeEmbedClient.tsx:454).

**F-LOW-6 — CONFIRMED — user-typed text flows into `download` filename un-sanitized in Customize tools.**
- Evidence: `CustomizeDownloadPanel.tsx:645-649` — `name = filename || 'qrendlesspro-custom-qr'` then `getFilename().${ext}`; `filename` is a free-text input.
- Impact: cosmetic only — browsers strip path separators from the `download` attribute; a name like `../x` collapses to `.._x`. No path traversal in any modern browser.
- Fix: apply the same `[a-zA-Z0-9-_]` whitelist used by BarcodeEmbedClient for consistency.

---

## 10. JSON.parse / structuredClone crash risk

**VERIFIED CLEAN.** Every user-influenced `JSON.parse` is inside try/catch with shape validation:
- Cookie consent: `CookieConsentProvider.tsx:80-90`, `GoogleAnalytics.tsx:170-178` (try/catch).
- Session restore: `CustomizeQRApp.tsx:596-610` (per-key try/catch, corrupt-entry purge), `:670-682`; `QREndlessApp.tsx:523-535` (try/catch + state guards).
- History: `BarcodeLookupClient.tsx:258-268` (try/catch + array/shape filter).
- Design-file import: `design-file.ts:155-156` (try/catch), `UploadJsonButton.tsx:114-192` (full try/catch + confirm dialog + version/logo warnings + clamping).
- Share links: `tool-collections.ts:325-340` (`parseShareLink` try/catch; LZ decompress + JSON.parse guarded; 8000-char cap on generate side, line 308).
- Server share import: `CustomizeQRApp.tsx:943-987` — applies state through an **allowlisted setter map** (930-940), each setter individually try/caught; decompress failure caught (984-986).
- `structuredClone`: zero hits — n/a.
- CSV import path is hand-rolled with truncation caps (bulk-store.ts:658+). Server-side `request.json()` all wrapped (contact.ts:114, share.ts:42).

---

## 11. localStorage / sessionStorage / IndexedDB

Key inventory (verified):
- localStorage: `qrendless-cookie-consent`, `qrendless-geo-is-eu`, `qrendless-pwa-installs`, `qrendless-pwa-sessions`, `qrendless-pwa-install-dismissed`, `qrendless-recent-types`, `qrendless-my-designs`, `qrendless-history`, `qrep:barcode-lookup:history:v1`, `qrendless-storage-persist-requested`, `qrendless-compat-warning-dismissed`, `pdf-nav-rail-open`, `pdfDash`.
- sessionStorage: `qrendless-customize-session`, `qrendless-customize-formdata-<typeId>` (QR form data incl. potentially WiFi passwords / vCard fields — **session-only, own device**; F-INFO-6: consider not persisting password-type fields, or document it).
- IndexedDB (idb-keyval): zustand-persisted design stores + auto-save drafts (`qrendless-autosave-*`) — design JSON + logo dataURL.
- **No tokens, secrets, or third-party identifiers stored.** Quota-failure handling: every write wrapped (pwa-analytics `safeWrite`, tool-collections try/catch, idb-storage warns + rethrows for caller fallback, customize-session purges corrupt entries).

---

## 12. Service worker (`public/sw.js`, registration, offline pack)

- **Scope/registration**: `/sw.js` scope `/` with `Service-Worker-Allowed: /`, `updateViaCache:'none'`, production-only, no-store header (`_headers:48-52`); `SWCustomRegister.tsx:55-64`. Storage persistence requested. **Clean.**
- **Caching policy** (sw.js:291-323): HTML/RSC network-first (3.5s slow-network guard), static assets cache-first, **cross-origin touched only for fonts.googleapis/gstatic**; GA/AdSense/API responses are never intercepted → **CONFIRMED: no API responses can go stale in the SW cache** (POST never handled; GET /api/* is pure passthrough, line 321-322).
- **Cache poisoning**: caches are buildId-namespaced from `/version.json` (no-store); `warmPageAssets` only fetches same-origin paths matched by a strict regex from first-party HTML (sw.js:112-148); `purgeNonCurrent` clears old builds. Poisoning would require HTTPS MITM on the origin. **LOW risk by design.**
- **Update flow**: `update-guard.js` — toast-only (no auto-reload), `textContent`-built toast (no innerHTML), 5-min throttle; `pwa-analytics` events for update lifecycle. **Clean.**
- **OfflinePackButton.tsx**: same-origin only (asset-manifest/sitemap-driven), requires `navigator.serviceWorker.controller` before packing (silent-fail guard, lines 77-103), tiered quota gating for the 525MB tier (149-157), verified count from Cache Storage. **Clean.** F-INFO-7: single click can fire ~6,000 requests / ~600MB — consider a confirm() with estimated size.

---

## 13. AdSense / third-party isolation

- `layout.tsx:337-341`: async adsbygoogle loader with `crossOrigin="anonymous"`, loaded unconditionally in head (comment documents the consent design: no ad request until AdSenseFooter mounts post-consent). SRI is not applicable to Google's rotating script (SRI enabled for first-party bundles via `next.config.ts:56-58` `experimental.sri`).
- CSP allowlists only Google ad/GA/Turnstile/CF endpoints (script-src, frame-src, connect-src — `_headers:331`); no generic `https:` sources. `'unsafe-inline'` in script-src is a documented Next.js RSC requirement (`_headers:267-272`) — **F-INFO-8** (known, accepted trade-off; JSON-LD scripts are `application/ld+json` and unaffected).
- `frame-ancestors 'self' https://www.google.com` — deliberate Google-caching allowance; X-Frame-Options:SAMEORIGIN also present (redundant, harmless).
- AdSenseFooter injects `<ins>` + pushes to `adsbygoogle` only after consent (`AdSenseFooter.tsx:40-130`); GA consent mode v2 default-denied with GPC support and fail-closed GDPR handling (`ga-consent-default.js`). **Privacy posture verified strong.**

---

## 14. npm scripts / build pipeline

**VERIFIED CLEAN.** `package.json:6-20`: dev/build/lint/db*/index* — no `curl|bash`, no postinstall, no network in build; `scripts/generate-*.js` (run by build) contain no fetch/exec/spawn (verified). `build:cf` runs wrangler from local devDependency. Standalone repo-root scripts (`svn-upload-webdav.py`, `fix-encode.mjs`, etc.) are not wired into npm lifecycle.

**Bonus (adjacent codebases, out of strict scope, spot-checked):**
- `chrome-extension/popup/popup.js:387` builds history rows with `innerHTML` — user text passes through local `escapeHtml()` (line 154); `item.dataUrl` is locally generated. F-INFO-9: fine as-is; DOM API would be safer.
- `wordpress-plugin/*.php`: no eval/base64_decode/unserialize patterns found.
- `functions/api/_middleware.js` forces ACAO `https://qrendless.pro` on all API responses (belt-and-suspenders over per-endpoint Origin checks). `security-headers.ts` exports an `isUrlSafe()` SSRF guard and constant-time compare — used by barcode lookup. **Good.**

---

## Findings table

| # | Severity | Status | Location | Issue | Impact | Fix recommendation |
|---|---|---|---|---|---|---|
| F-MEDIUM-1 | MEDIUM | CONFIRMED | src/app/zpl-generator/ZPLGeneratorClient.tsx:1293-1302 | ZPL label content POSTed to api.labelary.com; form target=_blank keeps opener | User label data (addresses/PII) leaves the device on T19, contradicting the privacy promise | Consent-labeled button or local ZPL renderer; window.open with noopener |
| F-MEDIUM-2 | MEDIUM | CONFIRMED | functions/api/qr/share.ts:23-102 | Unthrottled unauthenticated D1 write; Origin-only CSRF (bypassable off-browser); weak blacklist check | DB-flood / free-tier cost abuse | Per-IP rate limit (reuse contact.ts pattern) + optional Turnstile + expired-row sweep |
| F-LOW-1 | LOW | PROBABLE | src/lib/secure-utils.ts:78-88 (+ qr-generator.ts:1232, CustomizeDownloadPanel.tsx:511) | Regex-only SVG sanitizer on innerHTML paths (no iframe/foreignObject/animate stripping) | Latent XSS if future code feeds raw user SVG/text | Use DOMPurify SVG profile; keep regex as fallback |
| F-LOW-2 | LOW | CONFIRMED | DownloadPanel.tsx:966; BulkDownloadPanel.tsx:1739; GlobalPersistenceUI.tsx:253 | window.open('_blank') without noopener | Reverse-tabnabbing to wa.me / same-origin share URL | Add 'noopener,noreferrer' third arg |
| F-LOW-3 | LOW | CONFIRMED | All PDF tool clients (e.g. PdfMergerClient.tsx:80) | No upload size cap (device-memory policy) | Tab OOM / crash on huge PDFs | Soft warning threshold before ArrayBuffer read |
| F-LOW-4 | LOW | CONFIRMED | src/lib/pwa-analytics.ts:87,96-101 | location.href (with query) stored + sent to GA4 | URL-param leakage to analytics | Send location.pathname only |
| F-LOW-5 | LOW | CONFIRMED | CustomizeDownloadPanel.tsx:645-649 | User-typed `filename` used in download attribute un-sanitized | Cosmetic only (browsers strip path chars) | Whitelist [a-zA-Z0-9-_] like BarcodeEmbedClient.tsx:454 |
| F-LOW-6 | LOW | NEEDS-RUNTIME-CHECK | src/lib/download-utils.ts:67 | Safari fallback opens data: URL in new tab | Chrome blocks it; Safari behavior varies; image-only content is non-executable | Verify on Safari; prefer anchor download universally |
| F-INFO-1 | INFO | CONFIRMED | GoogleAnalytics.tsx:42 | Hardcoded GA ID fallback G-QS7J65TD6G | Public identifier, expected | Keep env-first |
| F-INFO-2 | INFO | CONFIRMED | functions/api/qr/share.ts:69-75 | Substring blacklist on compressed state is decorative (payload is LZ-compressed) | None (client applies via allowlisted setters) | Remove or document; real defense is allowlisted applyState |
| F-INFO-3 | INFO | CONFIRMED | functions/api/qr/share.ts:81-86 | frameText + logo dataURL stored in D1 30 days | Design data on server (no QR payload) | Mirror in privacy policy |
| F-INFO-4 | INFO | CONFIRMED | sessionStorage qrendless-customize-formdata-* | QR form data (may incl. WiFi passwords) in sessionStorage | Own-device session only | Document; consider skipping password fields |
| F-INFO-5 | INFO | NEEDS-RUNTIME-CHECK | pdfjs-dist 6.3.289 dependency | Parses untrusted PDF bytes | Patch-management surface | Keep pdfjs-dist updated |
| F-INFO-6 | INFO | CONFIRMED | public/_headers:331 | script-src retains 'unsafe-inline' (Next RSC requirement) | Weakened CSP injection buffer | Nonces/narrowing is impractical for static export — accept |
| F-INFO-7 | INFO | CONFIRMED | OfflinePackButton.tsx | Single click downloads up to ~600MB / ~6k requests | User-initiated bandwidth spike | Confirm dialog with estimated size |
| F-INFO-8 | INFO | CONFIRMED | chrome-extension/popup/popup.js:387 | innerHTML template w/ escapeHtml'd text | Fine; extension out of web scope | Prefer DOM API |
| F-INFO-9 | INFO | CONFIRMED | .env at repo root | Present but gitignored + untracked | None | None |

---

## Verified-clean areas (explicitly checked, no findings)

1. **eval / new Function / string-arg timers** — zero in src; calculators use pure parsers; CSP blocks eval.
2. **Hard-coded secrets** — no key patterns anywhere; `.env` untracked; server secrets env-only.
3. **Password/passphrase/UUID/hash randomness** — all Web Crypto (`getRandomValues`/`randomUUID`/`subtle.digest`); all `Math.random()` hits are non-security (noise/file IDs).
4. **postMessage** — worker-only; no window message listeners.
5. **target="_blank" anchors** — all have rel="noopener noreferrer" (incl. blog-data/qr-types rendered links).
6. **Decoded-QR URL opening** — `getSafeUrl`/`sanitizeHref` block javascript:/data:/vbscript:/file: + private IPs (scanner-store.ts, decoder-store.ts, qr-expiry paths).
7. **Decoder output rendering** — highlightCode escapes before decorating (DecoderApp.tsx:223-253).
8. **Blog HTML** — DOMPurify allowlist + iframe-src allowlist hook (secure-utils.ts:98-207, BlogArticlePage.tsx:251).
9. **HTML-to-PDF preview** — fully sandboxed iframe (`sandbox=""`) + inert DOMParser (HtmlToPdfClient.tsx:366-374, 668-674).
10. **User text in QR SVGs** — escapeXml + color allowlist (qr-custom-renderer.ts:6171-6173, 6497-6528, 9529).
11. **SVG logo uploads** — rejected outright (L2 fix, CustomizeDownloadPanel.tsx:705-708).
12. **JSON.parse of user input** — all try/caught with shape validation (6 sites verified + design-file + share-link parse).
13. **PDF/image tool network isolation** — zero fetch/XHR in any PDF/image/decode client; workers local; `pdf-worker.min.mjs` same-origin.
14. **Service worker** — API responses never cached; cross-origin cache limited to Google Fonts; buildId-namespaced caches; no-store on sw.js; updateViaCache:'none'.
15. **logger.ts / geo-detect.ts / idb-storage.ts** — no network; geo fail-closed GDPR default; IDB writes guarded.
16. **analytics.ts / pwa-analytics.ts payloads** — event names + tool types only (except F-LOW-4 URL note); consent-gated (GA Consent Mode v2, GPC honored).
17. **Contact form** — Turnstile + honeypot + per-IP (3/h) + per-email (2/h) rate limits + Origin check + parameterized D1.
18. **npm scripts** — no network/exec in build path; no postinstall hooks.
19. **CSP/security headers** — hardened set on /* (HSTS preload, nosniff, COOP/CORP, Permissions-Policy, object-src 'none', base-uri 'self', frame-ancestors self+google) + identical set on API functions.
20. **WordPress plugin + Chrome extension spot-check** — no eval/decode patterns; extension HTML escaped.
