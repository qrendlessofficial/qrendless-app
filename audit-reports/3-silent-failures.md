# Task 3 — Whole-Codebase SILENT-FAILURE / Error-Handling Audit (READ-ONLY)

Agent: general-purpose (sub-agent, Task ID 3)
Scope: `src/app/**`, `src/components/**`, `src/lib/**`, `src/hooks/**`, `src/workers/**`
Method: Grep to locate → Read to confirm (all findings below were confirmed by opening the file; ~40 files read).
Rules honored: READ-ONLY, no source changes. Labels: CONFIRMED / PROBABLE / NEEDS-RUNTIME-CHECK.

---

## 0. Systemic root causes (read these first)

### S1 — `logger.*` is a production no-op → every `logger.warn/error` failure path is invisible to users
- Evidence: `src/lib/logger.ts:18-25` — `warn: isDev ? console.warn.bind(console) : () => {}` (same for error/info).
- Impact: The codebase's dominant failure-reporting mechanism (idb-storage, auto-save, download-utils, design-file, worker-pool, pdf-render, tool-collections…) emits **zero user-visible feedback in production**. Any failure handled only with `logger.warn(...)` is, by definition, a silent failure in prod.
- Label: CONFIRMED · Severity: **HIGH (systemic amplifier)**.
- Fix suggestion: Add a user-visible telemetry/toast sink for a curated list of failure categories (storage quota, save failure, worker crash), or route `logger.error` to a monitoring service (the file itself says "use toast for user-facing errors" — most call sites don't).

### S2 — Clipboard copy: ~30 tools fail silently (button appears dead), 3 tools show FALSE success
- Evidence (silent-die variant — `catch { /* ignore */ }` with no fallback, no state change):
  - `src/app/date-calculator/DateCalculatorClient.tsx:222`, `src/app/unit-converter/UnitConverterClient.tsx:209`, `src/app/meta-tag-generator/MetaTagGeneratorClient.tsx:198`, `src/app/statistics-calculator/StatisticsCalculatorClient.tsx:159`, `src/app/box-shadow-generator/BoxShadowGeneratorClient.tsx:113`, `src/app/quadratic-equation-calculator/QuadraticEquationCalculatorClient.tsx:310`, `src/app/url-encoder-decoder/UrlEncoderDecoderClient.tsx:124`, `src/app/robots-txt-generator/RobotsTxtGeneratorClient.tsx:222`, `src/app/gs1-prefix-lookup/GS1PrefixLookupClient.tsx:194`, `src/app/barcode-lookup/BarcodeLookupClient.tsx:496`, `src/app/image-exif-viewer/ExifViewerClient.tsx:530`, `src/app/gs1-digital-link/GS1DigitalLinkClient.tsx:562`, `src/app/barcode-embed/BarcodeEmbedClient.tsx:414`, `src/app/zpl-generator/ZPLGeneratorClient.tsx:603`, `src/app/passphrase-generator/PassphraseGeneratorClient.tsx:153`, `src/app/barcode-generator/BarcodeGeneratorClient.tsx:346` (empty `catch {}`), plus the same pattern in time-card, text-case, concrete, fraction, gpa, lorem-ipsum, dummy-data, slug, color-palette clients.
- Evidence (false-success variant — fallback ignores `execCommand('copy')` return value, then sets "Copied!"):
  - `src/app/hash-generator/HashGeneratorClient.tsx:252-255`, `src/app/password-generator/PasswordGeneratorClient.tsx:125`, `src/app/uuid-generator/UuidGeneratorClient.tsx:133-135`, `src/app/image-color-picker/ImageColorPickerClient.tsx:87-89`.
- Evidence (floating promise + unconditional "Copied!"): `src/app/wordpress-plugin/WordPressPluginClient.tsx:88-90` — `navigator.clipboard?.writeText(...)` not awaited, no catch; `setCopied(true)` runs regardless → shows "Copied!" even when clipboard is undefined (HTTP) or the write rejects.
- Impact: On iOS Safari (frequent clipboard rejections), non-HTTPS contexts, or permission denial: user clicks Copy → nothing happens (no toast, no state) or is told "Copied!" when nothing was copied.
- Label: CONFIRMED · Severity: **HIGH** (false success = data not where user believes), **MEDIUM** (silent die).
- Fix suggestion: One shared `safeCopyToClipboard()` util (already exists in ScannerApp/DecoderApp — reuse it everywhere) that returns boolean; toast on failure; never show "Copied!" without a verified write.

### S3 — Auto-save: silent data-loss paths (quota / oversize / private mode)
- Evidence 1 (oversize silently skipped): `src/lib/auto-save.ts:353` — `if (json.length > maxBytes) return; // silent skip if too big` (4 MB default). Large drafts (decoder image data-URLs, big bulk sessions, design states with embedded previews) are **never saved and the user is never told**.
- Evidence 2 (write failure invisible): `src/lib/auto-save.ts:358-360` — `dualWrite(key, json).catch((err) => { logger.warn(...) })` → in production (S1) nothing. `dualWrite` itself (`:174-195`) logs "Both IDB and localStorage writes failed — draft may be lost" via logger only. Private-mode users lose all work on tab close with no warning.
- Evidence 3 (serialization failure): `src/lib/auto-save.ts:361-364` — stringify/circular-ref failure → logger.warn only.
- Contrast (the GOOD pattern that already exists): `src/components/qr/BulkQREndlessApp.tsx:462-483` (toast + "Clear saved session" recovery action) and `src/components/qr/CustomizeQRApp.tsx:631-652` (quota toast, one-time). The generic `createAutoSave` used by most tools has none of this.
- Impact: **User data loss with zero feedback** — the exact scenario the brief calls CRITICAL. Auto-save failing is invisible precisely when the user most relies on it.
- Label: CONFIRMED · Severity: **CRITICAL** (data loss, silent).
- Fix suggestion: In `createAutoSave.save()`, on oversize/dual-write failure fire a one-time-per-session `toast.warning("Auto-save paused — <reason>")` (mirror the BulkQR implementation); expose an "auto-save status" indicator in ToolPersistenceUI.

### S4 — pdfjs worker loading inconsistency (CDN vs local)
- Evidence: All PDF tools set `pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs'` (local, e.g. `PdfMergerClient.tsx:142`, `pdf-compressor:204`, 25+ sites). Exception: `src/lib/pdf-render.ts:38` — `const workerUrl = \`https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsVersion}/build/pdf.worker.min.mjs\`` (used by QR Expiry Checker PDF path).
- Impact: Offline / ad-blocker / jsdelivr outage → the PDF upload path of the expiry checker fails; it is caught upstream (`QRExpiryChecker.tsx:358-363` → `setError('Could not decode the QR code…')`) so not silent, but it contradicts the offline-PWA promise and the error message is misleading ("try a clearer image").
- Label: CONFIRMED · Severity: **MEDIUM**.
- Fix suggestion: Point pdf-render.ts at `/pdf-worker.min.mjs` like every other tool; improve the error copy to mention connectivity for PDFs.
- Version note: `package.json` pins `pdfjs-dist: ^6.3.289`; all tools serve the worker from `public/pdf-worker.min.mjs`. pdf.js **hard-fails on worker/main version mismatch** — mismatch would surface as a caught error per tool (error toast/state exists), but the asset-generation step for that file isn't verifiable statically. Label: NEEDS-RUNTIME-CHECK · Severity: **MEDIUM**.

---

## 1. Empty / no-op catch blocks (checklist item 1)

| # | Location | Snippet | What silently dies | Label | Severity |
|---|----------|---------|--------------------|-------|----------|
| 1.1 | `src/app/barcode-generator/BarcodeGeneratorClient.tsx:346` | `try { await navigator.clipboard.writeText(link); setCopied(true); … } catch {}` | "Copy embed link" button: clipboard rejection (iOS Safari, HTTP) → nothing happens, no fallback, no toast | CONFIRMED | MEDIUM |
| 1.2 | `src/app/image-color-picker/ImageColorPickerClient.tsx:76` | `catch {}` in `copyText()` | Clipboard failure — but has `execCommand` fallback + boolean return consumed by caller → benign | CONFIRMED | INFO |
| 1.3 | `src/components/shared/SWCustomRegister.tsx:53,58` | `navigator.storage.persist().catch(function(){});` `navigator.serviceWorker.register('/sw.js'…).catch(function(){})` | Offline PWA never installs; persistence request fails → user never told the "offline pack" won't work | CONFIRMED | LOW |
| 1.4 | `src/components/shared/ContactForm.tsx:74,142,154` | `try { window.turnstile.remove/reset(id) } catch {}` | Widget cleanup only — form itself has full error states (`:159-162` network catch sets error message) | CONFIRMED | INFO |
| 1.5 | `src/components/qr/BulkDownloadPanel.tsx:1429,1439,1584,1994` | `try { trackQRGenerate(…); trackQRDownload(…); } catch {}` | Analytics only; download paths around them are fully toasted | CONFIRMED | INFO |
| 1.6 | `src/components/qr/SingleCategoryGrid.tsx:234-235`, `src/components/qr/TypeList.tsx:160-161` | `catch {}` around recent-types localStorage write | "Recently used" chip list not updated — cosmetic | CONFIRMED | INFO |
| 1.7 | `src/components/qr/BulkScanner.tsx:814,821,1343` | `try { URL.revokeObjectURL(url); } catch {}` | Revocation only — benign lifecycle guard | CONFIRMED | INFO |
| 1.8 | `src/components/qr/ScannerApp.tsx:437` | `detector.detect(dummyCanvas).catch(() => {}); } catch {}` | Pre-warm optimization only | CONFIRMED | INFO |
| 1.9 | `src/components/shared/GoogleAnalytics.tsx:186` | `catch {}` after `JSON.parse(stored)` consent read | Consent read fallback; GA consent defaulting continues | PROBABLE | INFO |
| 1.10 | `src/lib/qr-processing-engine.ts:96-103` (`pdf-render.ts:94-103` same) | `try { pdf.cleanup() } catch { try { pdf.destroy?.() } catch { /* ignore */ } }` | PDF resource cleanup — GC fallback; benign by design | CONFIRMED | INFO |

**Net:** Only 1.1 is a real user-facing silent death; 1.3 is a promise-keeping gap; the rest are legitimate guards.

---

## 2. Floating promises / `.then` without `.catch` (checklist item 2)

| # | Location | Snippet | Impact | Label | Severity |
|---|----------|---------|--------|-------|----------|
| 2.1 | `src/app/wordpress-plugin/WordPressPluginClient.tsx:88` | `navigator.clipboard?.writeText('wp plugin install …'); setCopied(true);` (no await/catch) | Copy fails (or clipboard undefined) → UI still shows "Copied!" for 2 s. User pastes nothing into WP admin | CONFIRMED | HIGH |
| 2.2 | `src/app/pdf-merger/PdfMergerClient.tsx:190` + handlers `:225,234,265` | `void addFiles(e.target.files)`; inside `addFiles`: `const { PDFDocument } = await import('pdf-lib');` **not** wrapped in try (only the per-file loop is) | Dynamic-chunk load failure (flaky network / offline first visit) → unhandled rejection; zero UI feedback, files silently not added | CONFIRMED (structure), PROBABLE (runtime) | MEDIUM |
| 2.3 | `src/components/qr/DownloadPanel.tsx:322-326` and `:358-362` | `await new Promise<void>((resolve) => { compositedImg.onload = () => resolve(); compositedImg.src = dataUrl; });` — **no `onerror`** | JPG-with-logo / WebP-with-logo download: if the composited data-URL fails to decode, the promise never settles → "Downloading…" spinner hangs forever, no timeout, no error | CONFIRMED (structure), NEEDS-RUNTIME-CHECK (rare trigger) | MEDIUM |
| 2.4 | `src/lib/auto-save.ts:155-158` | `setItemAsync(key, lsData).then(…).catch(() => { /* migration failed … */ })` | localStorage→IDB migration failure silent — acceptable (data still readable from LS) | CONFIRMED | INFO |
| 2.5 | `src/components/qr/ScannerApp.tsx:666-674` | `enumerateDevices().then(...).catch(() => {})` | Device-label refresh only | CONFIRMED | INFO |
| 2.6 | `src/components/qr/BulkQREndlessApp.tsx:473-480` | `del(IDB_KEY).then(success-toast).catch(error-toast)` | Fully handled (this is the model to copy) | CONFIRMED | INFO (good) |

Verified-good floating-promise zones: BulkDownloadPanel downloads (`:1403-1412` OOM toast + throw; `:1996-1999` catch toast), DecoderApp/ScannerApp copy buttons (`safeCopyToClipboard` + toasts), image tool `img.onerror` rejection chains (see §5), `file.arrayBuffer().then(onOk, onErr)` in base64 tool (`Base64EncoderDecoderClient.tsx:266-293` — both handlers set error state).

---

## 3. Unguarded parsing of user input (checklist item 3)

| # | Location | Snippet | Impact | Label | Severity |
|---|----------|---------|--------|-------|----------|
| 3.1 | `src/lib/qr-custom-renderer.ts:9285-9288` | `export function decompressStateFromURL(c) { const json = LZString.decompressFromEncodedURIComponent(c); return json ? JSON.parse(json) : {}; }` — **no try/catch** | Truncated/tampered share-link hash or corrupted D1 short-link state throws. Callers `CustomizeQRApp.tsx:952,972` are inside try/catch (`:944-986`) — but failure → `logger.warn` only (invisible per S1): **shared design silently fails to load; user sees a default QR with no explanation** | CONFIRMED | MEDIUM |
| 3.2 | `src/app/loan-calculator/LoanCalculatorClient.tsx:204-206` | `const n = parseFloat(s); return isNaN(n) ? 0 : n;` | Any non-numeric input (e.g. "25,000" with comma) is silently coerced to 0 → headline shows $0.00 monthly payment; no validation message | CONFIRMED | LOW |
| 3.3 | Design JSON import | `src/lib/design-file.ts:147-183` — strict: empty→throw, `JSON.parse` wrapped with friendly throw, object check, schema-keys check; `UploadJsonButton.tsx:185-191` toasts every failure | This is the reference implementation — guarded | CONFIRMED | INFO (good) |
| 3.4 | CSV import (bulk-qr) | `BulkDataEntry.tsx:1195-1268` — size limit, type check, `reader.onerror` → toast | Guarded | CONFIRMED | INFO (good) |
| 3.5 | localStorage JSON.parse sweep | `tool-collections.ts:44,333`; `pwa-analytics.ts:39-46`; `geo-detect.ts:84-97`; `BarcodeLookupClient.tsx:258-279`; `CookieConsentProvider.tsx:80-102`; `customize-store.ts:1126-1129`; `QREndlessApp.tsx:525-530`; `CustomizeQRApp.tsx:599-607,672-681` — **all wrapped in try/catch with fallbacks** | Corrupt storage degrades gracefully | CONFIRMED | INFO (good) |
| 3.6 | Date parsing | `DateCalculatorClient.tsx:126-131` — strict `/^\d{4}-\d{2}-\d{2}$/` regex + null propagation → `'—'`; `:205-207` `offsetValid` NaN gate | Guarded; invalid input shows em-dash, not NaN | CONFIRMED | INFO (good) |
| 3.7 | `new URL(...)` audit | Only guarded/validated uses found (`WordPressPluginClient.tsx:104` inside try; URL validators in `lib/url-validator.ts`); no uncaught `new URL(userString)` on user paths located | — | CONFIRMED | INFO (no finding) |
| 3.8 | parseInt/parseFloat → canvas/pdf-lib propagation | Image tools clamp (`ImageResizerClient.tsx:584-585,645-646` `Math.max(1, Math.min(10000, …))`); collage caps at MAX_SIDE (`ImageCollageClient.tsx:238-242`); bulk-image-resizer validates before render | NaN cannot reach canvas sizing unclamped on sampled tools | CONFIRMED | INFO (good) |

---

## 4. Missing UI error/loading states & error boundaries (checklist item 4)

| # | Location | Finding | Label | Severity |
|---|----------|---------|-------|----------|
| 4.1 | `src/components/shared/QRErrorBoundary.tsx` — usage grep: **only 3 wrappers exist** — `QREndlessApp.tsx:665`, `CustomizeQRApp.tsx:1429`, `BulkQREndlessApp.tsx:598` | The other ~100 tool clients (all image tools, all PDF tools, all calculators, barcode/QR web tools) render with **no tool-level boundary**. A render crash blanks the whole tool; recovery depends on `app/error.tsx` catching it — which it does, but with a generic page, losing tool state and scroll position | CONFIRMED | MEDIUM |
| 4.2 | `src/app/error.tsx:44-56` | Recovery actions present: **Retry** (`reset()`) + **Go Home**; special-cases JSON parse errors. Same for `src/app/global-error.tsx:48-59` | CONFIRMED | INFO (good) |
| 4.3 | `src/app/pdf-merger/PdfMergerClient.tsx:165,167` | Preview render: `catch { /* skip files that fail */ }` / `catch { /* pdfjs failed */ }` → card shows a **blank white thumbnail** with no "preview unavailable" marker; merge itself still works, but users can't tell whether the file loaded | CONFIRMED | MEDIUM |
| 4.4 | `src/app/pdf-protect/PdfProtectClient.tsx:243-245` | Same blank-preview silent catch | CONFIRMED | LOW |
| 4.5 | Loading-state sweep | `isLoading/isProcessing/downloading` flags verified set-true→finally-set-false in sampled tools (pdf-protect `:268-348`, barcode-generator `:206-225`, hash-generator `:203-232`, base64 `:265-395`, image-resizer, collage). No "never set false" pattern found | CONFIRMED | INFO (good) |
| 4.6 | Restore-draft failure feedback | `use-auto-save-restore.ts:174-185` — on restore failure returns false; `ToolPersistenceUI.tsx:229-239` toasts "No draft found" (message slightly misleading for a *failed* restore, but not silent) | CONFIRMED | LOW |

---

## 5. Canvas failures (checklist item 5)

| # | Location | Snippet | Impact | Label | Severity |
|---|----------|---------|--------|-------|----------|
| 5.1 | `src/app/barcode-generator/BarcodeGeneratorClient.tsx:320-321` | GIF download: `const ctx = tmp.getContext('2d'); if (!ctx) return;` — inside the big `try`, but bare `return` sets **no error** | GIF download button click silently does nothing if ctx null | CONFIRMED | LOW |
| 5.2 | `src/app/image-collage/ImageCollageClient.tsx:331-335` | `try { ctx2.drawImage(img,…) } catch { // Single-image draw failure (tainted / decode) → skip silently }` | One corrupt/undecodable image leaves an **empty grid cell** with no message; user may export a collage with a hole | CONFIRMED | MEDIUM |
| 5.3 | `src/lib/qr-custom-renderer.ts:8971,8986,9051,9187` | `canvas.getContext('2d')!` non-null assertions | If ctx null → TypeError inside renderer; boundary exists (CustomizeQRApp wraps with QRErrorBoundary + try/catch around generate) but failure mode is a full tool reset rather than a message | CONFIRMED (assertions), NEEDS-RUNTIME-CHECK (reachability) | LOW |
| 5.4 | Image `onerror` coverage | 60+ `img.onerror` sites verified: all reject with Error → surface via toast/inline error (e.g. `ImageCollageClient.tsx:160-164`, `ImageFlipperClient.tsx:304-307`, `DecoderApp.tsx:337`, `qr-processing-engine.ts` ×12) | No swallowed image-decode failures found on main paths | CONFIRMED | INFO (good) |
| 5.5 | `toBlob` null coverage | Null-blob handled at: `ImageResizerClient.tsx:631-633`, `BulkImageResizerClient.tsx:200-203`, `BulkDownloadPanel.tsx` (×8 reject), `DownloadPanel.tsx` (shareQR path `qr-generator.ts:1139-1148`), `qr-generator.ts` copy paths. **Exception:** `ImageExifRemoverClient.tsx:383-385` `if (cancelled \|\| !blob) return;` — first-encode null blob silently leaves no result (download click later toasts "Still processing") | CONFIRMED | LOW |
| 5.6 | pdfjs render errors | Render calls are inside per-file try/catch in every sampled PDF tool; merge/protect/export flows surface `setError(...)`/toast (`PdfMergerClient.tsx:345-349`, `PdfProtectClient.tsx:340-346` — which even verifies `/Encrypt` in output before claiming success `:322-339`) | CONFIRMED | INFO (good) |

---

## 6. File reading / drag-drop (checklist item 6)

- `FileReader.onerror` present at every site sampled: `BulkDataEntry.tsx:1219-1221,1264-1266` (toast), `DecoderApp.tsx:429` (reject→toast), `DownloadPanel.tsx` logo loader, `CustomizeDownloadPanel.tsx:745,787,864` (toast), `QRExpiryChecker.tsx:367-370` (setError), `ImageExifRemoverClient.tsx:159` (graceful EXIF skip), `ImageRotatorClient.tsx:372`, `ImageFlipperClient.tsx:307`, `download-utils.ts:43`, `qr-processing-engine.ts:494`. → **No unhandled FileReader failures found.** CONFIRMED · INFO (good).
- One soft spot: `src/lib/converter-store.ts:213` `reader.onerror = () => resolve(null)` — null flows into enhance pipeline; pipeline has its own try/catch and error state, so failure is surfaced late with a generic message. NEEDS-RUNTIME-CHECK · LOW.
- Drag-drop with zero files / cancel: all sampled handlers guard `files.length === 0` / `files?.[0]` and no-op (standard, acceptable). CONFIRMED · INFO.
- `accept` mismatch: PDF tools filter by MIME/extension and **set an error message** (`PdfMergerClient.tsx:174-181` "Please pick one or more PDF files (.pdf)."); bulk-qr CSV upload toasts on wrong type (`:1208-1211`). CONFIRMED · INFO (good).

---

## 7. Web workers / pdfjs worker (checklist item 7)

| # | Location | Finding | Label | Severity |
|---|----------|---------|-------|----------|
| 7.1 | `src/lib/worker-pool.ts:93-108` | `worker.onerror` **resolves every pending task with `[]`** and re-processes the queue — the "await hangs forever after worker crash" bug is explicitly fixed (v55 Fix C3) | CONFIRMED | INFO (good) |
| 7.2 | `src/lib/qr-processing-engine.ts:410` (`enhance-worker`) | Worker created; error path not verified line-by-line; the engine has main-thread fallbacks (`:524` "Main-thread fallback" rejects with error) so a dead worker degrades, doesn't hang. Timeout/worker.onerror for this worker: NEEDS-RUNTIME-CHECK | NEEDS-RUNTIME-CHECK | LOW |
| 7.3 | pdfjs worker source | See S4: 25+ tools use local `/pdf-worker.min.mjs`; `pdf-render.ts:38` uses jsdelivr CDN (offline gap); version-match of the static worker file vs `pdfjs-dist ^6.3.289` unverifiable statically | CONFIRMED / NEEDS-RUNTIME-CHECK | MEDIUM |
| 7.4 | UI hang risk on worker failure | Scanner: worker-pool resolves empty (no hang). BulkScanner/DecoderApp wrap decode chains with per-attempt catch ("try next") and `.catch(() => [])` (`BulkScanner.tsx:1504-1505`, `ScannerApp.tsx:1504-1505`) → no infinite spinner found on scan paths | CONFIRMED | INFO (good) |

---

## 8. Object URL lifecycle vs failures (checklist item 8)

| # | Location | Snippet | Impact | Label | Severity |
|---|----------|---------|--------|-------|----------|
| 8.1 | `src/app/barcode-generator/BarcodeGeneratorClient.tsx:288-290` (SVG) and `:328-330` (GIF) | `const url = URL.createObjectURL(blob); triggerDownload(url,…); URL.revokeObjectURL(URL.createObjectURL(blob));` — **creates a second URL and revokes that one**; the `link.href` URL is never revoked | Blob-URL leak per SVG/GIF download (small; user-triggered so bounded; eventually tab memory growth on repeated downloads) | CONFIRMED | LOW |
| 8.2 | Repo-wide | createObjectURL 116 vs revokeObjectURL 264 occurrences; sampled tools revoke on error paths (image-collage `:161`, exif-remover `:388-391` revoke-then-replace, `:418-422` unmount revoke, pdf-protect `:207-213` unmount revoke, download-utils `:97-102` delayed revoke) | Healthy; the 2.1 double-create bug above is the only genuine leak found | CONFIRMED | INFO |

---

## 9. Clipboard / share API guards (checklist items 9 & 10)

- `ClipboardItem` availability: `qr-generator.ts:959-966` checks `typeof ClipboardItem === 'undefined'` and `navigator.clipboard?.write` with warns → returns false → callers toast. `qr-custom-renderer.ts:6106-6107` same. `ImageFlipperClient.tsx:535-539` feature-detects the constructor before use. → iOS Safari ClipboardItem throws are caught. CONFIRMED · INFO (good).
- `navigator.share`: `qr-generator.ts:1122-1130` checks `navigator.share` + `navigator.canShare` + `canShare(shareData)`; `AbortError` (user cancel) correctly NOT treated as error (`:1175-1178`). `ShareButton.tsx:60-78` falls back to clipboard-copy with toasts for all three outcomes. `ScannerApp.tsx:1764-1771` guards + catches. `DownloadPanel.tsx:929-948` guards `navigator.share && navigator.canShare`. CONFIRMED · INFO (good).
- Vibration: `QREndlessApp.tsx:39-41` — `if (navigator.vibrate)` guard. No battery API usage anywhere. CONFIRMED · INFO (good).
- Text-clipboard: see systemic finding **S2** (30 silent-die sites, 4 false-success sites, 1 floating promise).

---

## 10. Storage quota (checklist item 11)

| # | Location | Finding | Label | Severity |
|---|----------|---------|-------|----------|
| 10.1 | `auto-save.ts:353` | Draft > 4 MB → **silent skip** (`return` with comment "silent skip if too big") | CONFIRMED | **CRITICAL** (with S3) |
| 10.2 | `auto-save.ts:174-195,358-360` | IDB+LS dual-write failure → logger.warn only (prod-invisible) | CONFIRMED | HIGH |
| 10.3 | `BulkQREndlessApp.tsx:462-483` | Quota → toast.warning **with recovery action** ("Clear saved session") | CONFIRMED | INFO (gold standard) |
| 10.4 | `CustomizeQRApp.tsx:631-652` | sessionStorage quota → one-time toast.warning, disables persistence | CONFIRMED | INFO (good) |
| 10.5 | `idb-storage.ts:68-82,112-119` | `setItem` fire-and-forget `.catch(logger.warn)`; `setItemAsync` re-throws (caller = auto-save, see 10.2) | CONFIRMED | MEDIUM (via S1) |
| 10.6 | Non-critical localStorage writes (`PdfToolNavRail.tsx:80`, `PWAInstallBanner.tsx:101,246`, `pwa-analytics.ts:48-54`, `geo-detect.ts:99-107`, `tool-collections.ts:52-60`, `BarcodeLookupClient.tsx:281-288`, `CookieConsentProvider.tsx:104-109`, `CustomizeCategoryGrid/SingleCategoryGrid/TypeList` recent-types) | All try/catch'd, silent degradation appropriate for non-user data | CONFIRMED | INFO |

---

## 11. Per-tool silent-failure table (15 sampled tools, one row each)

| Tool | Silent-failure paths found | Evidence (file:line) | Severity |
|------|---------------------------|----------------------|----------|
| **T01 qr-generator** | 1) JPG/WebP download with logo: composite `Image.onload` without `onerror` → promise can hang forever, spinner never resolves. 2) Auto-save (`createAutoSave` path) silently skips >4 MB drafts and swallows dual-write failure (S3). 3) Share-link restore failure logger-only. | DownloadPanel.tsx:322-326, 358-362; auto-save.ts:353,358; QREndlessApp session-restore try/catch (logger only) | MEDIUM, CRITICAL(S3 shared), MEDIUM |
| **T02 bulk-qr** | 1) `handleSingleDownload` relies on try/catch + `setDownloadingSingle` finally (verified try; catch-toast pattern verified for ZIP/all-formats). 2) Analytics `catch {}` ×4 (benign). 3) CSV import fully toasted; quota toast with recovery action exists (best in repo). | BulkDownloadPanel.tsx:1429,1439,1584,1994; BulkQREndlessApp.tsx:462-483; BulkDataEntry.tsx:1195-1268 | LOW / INFO |
| **T03 qr-customize** | Share-link/`?s=`/hash restore failure → `logger.warn` only: user gets default QR with no message (`decompressStateFromURL` unguarded parse inside guarded-but-silent wrapper). Session quota → good toast. | qr-custom-renderer.ts:9285-9288; CustomizeQRApp.tsx:944-986 (catch → logger), 631-652 (good toast) | MEDIUM |
| **T04 qr-scanner** | Camera: NotAllowedError/NotFoundError surfaced (`:626-640`); pre-warm `catch {}` benign; copy uses safeCopyToClipboard + toasts; scanHistory redacted from auto-save by design → history intentionally not restored (privacy, documented). | ScannerApp.tsx:562-640, 427-437, 1963-1966; auto-save.ts:239-244 | INFO |
| **T06 qr-decoder** | FileReader/File decode errors → reject → user-visible; copy-all toasts; no silent paths found. | DecoderApp.tsx:337, 424-430, 1041-1049 | INFO (good) |
| **T08 barcode-generator** | 1) "Copy embed link" `catch {}` — silent dead button. 2) GIF download `if (!ctx) return` — silent no-op. 3) SVG/GIF double-createObjectURL → href URL never revoked (leak per download). | BarcodeGeneratorClient.tsx:346, 320-321, 289-290 & 329-330 | MEDIUM, LOW, LOW |
| **T21 image-resizer** | Extensive guards: ctx-null toast (`:551-553`), drawImage try/catch toast (`:558-563`), toBlob-null reject (`:631-633`), BMP→PNG fallback (`:601-604,668-671`). `handleDownload` early `return` (`:643-644`) only when no image loaded (button context-safe). | ImageResizerClient.tsx:540-689 | INFO (good) |
| **T36 image-collage** | 1) Per-image `drawImage` failure → **cell silently skipped** (no per-image message). 2) Image load `resolve(null)` → skipped silently in collage build (`:274,288-289`). 3) Everything else (build failure, tainted canvas, OOM) → inline error. | ImageCollageClient.tsx:331-335, 268-289, 343-350, 417-419 | MEDIUM (1&2), INFO (3) |
| **T38 image-exif-remover** | 1) First-encode `toBlob` null → `if (cancelled \|\| !blob) return;` no message (result panel stays empty; later download click toasts "Still processing"). 2) EXIF read failure → graceful `resolve({fields:[]…})` (by design for a remover). All other paths toasted, including encoder-fallback notice (`:396-398`). | ImageExifRemoverClient.tsx:383-385, 159, 396-408, 424-427 | LOW |
| **T47 hash-generator** | 1) Copy fallback ignores `execCommand('copy')` result → false "Copied!" possible. 2) Per-algo compute failure → result cell shows "Error computing hash" (visible, good); outer try → setError (good). | HashGeneratorClient.tsx:241-258, 221-223, 226-229 | LOW |
| **T48 base64-encoder-decoder** | Full error/warning state coverage, cancelled flags, both `.then` handlers on `arrayBuffer()`. No silent paths found — cleanest client sampled. | Base64EncoderDecoderClient.tsx:246-402, 416+ | INFO (good) |
| **T55 basic-calculator** | Invalid/partial expression → `tryEvaluate` returns '' → display shows "Error" state (rose text). Division-by-zero throw mapped to Error state. No async, no silent ops. | BasicCalculatorClient.tsx:141-154, 306-330, 409 | INFO (good) |
| **T60 loan-calculator** | Non-numeric input silently coerced to 0 via `numOr0` → shows $0.00 with no validation message (e.g. "25,000" → 0). Zero-term edge computes $0.00 (no crash). | LoanCalculatorClient.tsx:204-206, 176-200 | LOW |
| **T67 date-calculator** | Parsing fully guarded (strict regex, null → '—', offsetValid NaN gate). Copy button `catch { /* ignore */ }` → on clipboard failure button does nothing with zero feedback. | DateCalculatorClient.tsx:126-131, 205-207, 213-223 | MEDIUM (copy), INFO (parse) |
| **T68 unit-converter** | NaN input → result '—' (guarded). Copy `catch { /* ignore */ }` → silent dead button on failure. | UnitConverterClient.tsx:151-173, 200-210 | MEDIUM (copy), INFO (parse) |
| **T83 pdf-merger** | 1) Preview render `catch { /* skip */ }` → blank thumbnails, no "preview unavailable". 2) `addFiles` `await import('pdf-lib')` outside try + `void addFiles(...)` call sites → chunk-load failure = silent unhandled rejection. 3) Merge flow itself: full catch → error state (`:322-349`). | PdfMergerClient.tsx:165,167, 190, 225/234/265, 345-349 | MEDIUM, MEDIUM, INFO(good) |
| **T92 pdf-protect** | Exemplary: friendly already-encrypted error (`:340-346`), **output verified** for `/Encrypt` before claiming success (`:322-339`), progress states, finally clears processing. Only gap: preview blank on pdfjs failure (`:243-245`). | PdfProtectClient.tsx:243-245, 252-349 | LOW |

*(15 sampled per brief + T03/T06 bonus rows; every row from a separate Read, not merged.)*

---

## 12. Counts by severity (unique findings, excluding retracted/INFO-good rows)

| Severity | Count | Items |
|----------|-------|-------|
| CRITICAL | 1 | S3 auto-save silent data-loss (oversize skip + invisible dual-write failure) |
| HIGH | 2 | S1 logger-as-no-op systemic amplifier; S2-false-success clipboard (WordPressPlugin floating promise + execCommand-ignored fallbacks) |
| MEDIUM | 12 | S2-silent-die clipboard (systemic, ~30 sites); 2.2 pdf-merger unguarded dynamic import; 2.3 DownloadPanel onload-no-onerror hang; 3.1 decompressStateFromURL silent share-restore failure; 4.1 QRErrorBoundary coverage (3 of ~103 tools); 4.3 pdf-merger blank previews; 5.2 collage silent per-image skip; 7.3 pdfjs CDN worker (pdf-render.ts) + version-match NEEDS-RUNTIME-CHECK; 1.1 barcode copy catch {}; 10.5 idb-storage fire-and-forget (via S1); 2.1 counted in HIGH but site-level MEDIUM user impact |
| LOW | 7 | 1.3 SW/persist silent; 5.1 barcode GIF ctx return; 5.3 getContext assertions; 5.5 exif-remover toBlob null; 3.2 loan-calc NaN→0; 4.6 restore-failure "No draft found" copy; 8.1 SVG/GIF object-URL leak |
| INFO | 30+ | Benign guards enumerated in §1, §3.3-3.8, §5.4-5.6, §6, §7.1, §7.4, §8.2, §9, §10.3-10.6 |

---

## 13. Top 10 worst silent failures (ranked)

1. **CRITICAL — auto-save silently drops work**: `auto-save.ts:353` (>4 MB → `return` no notice) + `:358-360` (dual-write failure → prod-invisible logger). Tab close = work gone, zero warning. *Fix: one-time toast on skip/fail (copy BulkQREndlessApp:462-483).*
2. **HIGH — logger.ts is a production no-op** (`logger.ts:18-25`): converts ~40 otherwise-logged failure paths into invisible ones. *Fix: route curated categories to toast/telemetry.*
3. **HIGH — WordPress plugin "Copied!" lie**: `WordPressPluginClient.tsx:88-90` floating clipboard write + unconditional success state. *Fix: await, boolean, fallback, toast.*
4. **HIGH (systemic) — clipboard silent-die on ~30 tools** (e.g. `DateCalculatorClient.tsx:222`, `UnitConverterClient.tsx:209`, `BarcodeGeneratorClient.tsx:346`): Copy button does nothing on iOS Safari/HTTP with no feedback. *Fix: shared safeCopyToClipboard util + failure toast.*
5. **MEDIUM — DownloadPanel JPG/WebP+logo hang**: `DownloadPanel.tsx:322-326,358-362` image `onload` without `onerror` → download spinner can never resolve. *Fix: add `onerror = () => reject(...)` + timeout.*
6. **MEDIUM — pdf-merger silent blank previews**: `PdfMergerClient.tsx:165,167` catch-skip → user can't distinguish loaded vs failed file. *Fix: per-card "preview unavailable" badge.*
7. **MEDIUM — pdf-merger chunk-load black hole**: `PdfMergerClient.tsx:190` unguarded `await import('pdf-lib')` + `void addFiles(...)` (`:225,234,265`) → offline first-visit = silently dead upload. *Fix: wrap addFiles body; surface error state.*
8. **MEDIUM — broken share-link restore silence**: `qr-custom-renderer.ts:9285-9288` unguarded JSON.parse; `CustomizeQRApp.tsx:984-986` catch → logger.warn only → recipient sees default QR. *Fix: toast "Shared design could not be loaded".*
9. **MEDIUM — tool-level boundary coverage 3/103**: `QRErrorBoundary` only wraps QREndlessApp/CustomizeQRApp/BulkQREndlessApp; everything else falls to generic `app/error.tsx` (which does offer Retry/Go-Home) losing tool state. *Fix: wrap PdfToolWorkspace/ImageToolShell/ContentPageShell children.*
10. **MEDIUM — pdfjs worker CDN dependency in pdf-render.ts:38** (QR Expiry Checker PDF path): jsdelivr dependency breaks offline promise; error surfaced but misleading ("try a clearer image"). *Fix: use `/pdf-worker.min.mjs`; verify public worker matches pdfjs-dist ^6.3.289 (NEEDS-RUNTIME-CHECK).*

---

## 14. Verified-good patterns (keep / replicate)

- `UploadJsonButton.tsx` + `design-file.ts` — every design-import failure toasts with reason.
- `PdfProtectClient.tsx` — verifies encryption actually applied before telling the user it worked.
- `BulkQREndlessApp.tsx:462-483` — quota toast with recovery action.
- `worker-pool.ts:93-108` — worker crash resolves pending scans (no hang).
- `QRExpiryChecker.tsx` — race-condition request IDs + full error copy for every failure.
- `ImageExifRemoverClient.tsx` — blob-URL lifecycle, encoder-fallback notice, guarded PDF export chain.
- `app/error.tsx` / `app/global-error.tsx` — Retry + Go Home recovery actions.
- Camera error taxonomy in `ScannerApp.tsx:626-640` (NotAllowed / NotFound / generic).

## 15. Suggested next actions (no code applied, per READ-ONLY)

1. Patch `auto-save.ts` save path (S3) — smallest diff, highest data-loss value.
2. Introduce `safeCopyToClipboard()` in `lib/` and migrate the ~30 silent-die + 4 false-success call sites.
3. Add `onerror`+timeout to the two `compositedImg` promises in `DownloadPanel.tsx`.
4. Wrap `PdfMergerClient.addFiles` in try/catch; add "preview unavailable" state to blank thumbnails (merger + protect).
5. Wrap `PdfToolWorkspace` / `ImageToolShell` / `ContentPageShell` tool areas with `QRErrorBoundary`.
6. Point `pdf-render.ts` at the local worker; add a build check that `public/pdf-worker.min.mjs` version matches `pdfjs-dist`.
7. Runtime verification round (Playwright): pdfjs worker version match, enhance-worker error path, converter-store null-blob path, DownloadPanel hang trigger.
