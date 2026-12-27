# MOBILE UI/UX AUDIT — REPORT (session 2, evidence-based; no unverified claims)

**Site**: QREndless (qrendless.pro) — 1,938 URLs / ~275 real tools / 286 templates
**Basis**: live Chromium testing against the deployed tree (branch `mobile-ui-fix`, baseline tag `baseline` = origin/main tip 72ebddd3 = production). Coverage numbers come ONLY from scripts (coverage.py / STATES.csv). Nothing below is claimed without a ledger row, screenshot, or commit.

---

## 1. WHAT WAS TESTED (honest numbers)

| Suite | Result |
|---|---|
| Smoke (layout assertions × 8 viewports: 320/360/375/390/412/430/768/1366) | **123 / 1,938 URLs** verified, 0 FAIL rows (COVERAGE.md) |
| Deep template interaction ledger | 0/286 this session (session-1 barcode deep rows destroyed by sandbox reset; re-proven via camera suite below) |
| Camera end-to-end (fake-device) | 6/6 states verified on /barcode-scanner: start, live scan (decode CAPTURED), layout containment, stop (stream verified dead), permission-denied, no-camera |
| Element/state probes | /barcode-generator/codablock-f, /qr-decoder, /bandwidth-calculator, /bulk-qr/automotive + 5-page retest batch |
| Engines | Chromium only — WebKit CANNOT_VERIFY (missing host libs, sudo unavailable). Documented in ENV_DIFFERENCES.md |

## 2. ISSUES FOUND AND FIXED (all verified before/after)

| Fix | Commit | Before → After (evidence) |
|---|---|---|
| FIX-1 mobile touch floor: 16px font + 44px min-height for inputs/selects/textarea/Radix triggers (≤767.98px, desktop untouched) | `cdf5eaa1` | TINYINPUTS 4→0 (barcode-generator/codablock-f), 1→0 (home); 0 on every retested page |
| FIX-2/3 tap-target floors on 9 shared components + Button size map (all `sm:min-h-0` desktop revert) | `facbf376`, `a28191c3` | SMALL: home 127→80 (rest = sr-only a11y links, now exempt in assertion), calculators 21→4-6, /bulk-qr 8→1 |
| Barcode scanner BS-1..BS-5: rear-camera preference + switch + torch (capability-gated) + guided errors with upload fallback + 30rem mobile viewfinder + 44px controls + readable labels | `da3ea376` | camera suite 6/6 PASS/CAPTURED after fix; live decode CAPTURED end-to-end |
| Audit-assertion corrections (sr-only exemption; scrollable-table exemption) | `a28191c3`, `371f4056` | false-positive classes eliminated; WIDEMEDIA 7→0 on affected URLs without touching correct site code |

**Protected-file guard**: every fix ran `git diff --name-only` before commit — only src/app/globals.css, src/components/ui/button.tsx, and 7 shared UI components + the barcode scanner page were touched. Zero URL/route/SEO/security/tool-engine changes. Full diff: `git diff baseline..HEAD -- ':!audit'` (fixes.patch).

## 3. VERIFIED NON-ISSUES (checked, deliberately NOT changed — with reasons)

- **Install QREndless banner**: already dismissible (44px X, localStorage persistence), engagement-gated, safe-area aware. The 426 "overlap" rows were a harness artifact (shared browser context inflating session counter). No change.
- **Wide tables**: shadcn Table already wraps tables in overflow-x-auto. Assertion fixed, site code correct.
- **Duplicate-key React error (session-1 claim)**: not reproducible in current software. No speculative change.
- **/cdn-cgi/trace 404, GA/ads failures, Next dev "1 Issue" badge**: environment/dev-only artifacts.
- **Performance/crash/hang/leak**: per owner's disclaimer (already hardened), downgraded to light verification — no contradicting evidence in ~1,150 ledger rows this session.

## 4. OPEN ITEMS (recorded, not fixed — DECISIONS.md)

1. Residual 1-6 small targets per page (chips outside the fixed shared components).
2. Sticky sidebar header overlap at 320px on /bulk-qr/* + /qr-customize/* (4 rows, LOW).
3. Coverage continuation: 1,815 URLs not yet smoke-verified (mostly SEO variants of already-verified templates). Compile-bound throughput on this sandbox (~12-16 URLs/550s batch). Owner decides: full grind vs charter's template+sample rule.

## 5. SANDBOX CONSTRAINTS (full list in ENV_DIFFERENCES.md)

Production build forbidden; WebKit cannot launch (CANNOT_VERIFY); /dev/shm 64MB (chromium flag added); dev-server OOM after heavy compile accumulation (bounded-lifetime server recycle implemented in harnesses); no real cameras/torch (fake-device verified, torch code-read only).

## 6. VERIFICATION REPRODUCTION

```bash
cd /home/z/my-project
NODE_PATH=$PWD/node_modules node audit/scripts/smoke.cjs --force --url="/,/bulk-qr,/bulk-qr/automotive,/qr-decoder,/bandwidth-calculator,/qr-customize/automotive,/barcode-generator/codablock-f"
NODE_PATH=$PWD/node_modules node audit/scripts/camera-test.cjs --url=/barcode-scanner
python3 audit/scripts/coverage.py
```
Ledgers: audit/STATES.csv (every row: URL|state|viewport|shot|verdict|note), screenshots under audit/shots/.

## Session 3 addendum (current session — evidence-first)

**Scope honored**: URL/SEO/security untouched (only className/CSS/component-internal changes; dev-compile + smoke + browser-verified).

### Fixed (verified this session)
1. **MI-3a** breadcrumb Home icon link → 44px hit-area via `before:-inset-4` pseudo (desktop hidden). Probe: point 14px above icon → link.
2. **MI-3b** ToolFaq summaries (site-wide) → full visible row toggles (`-m-3 p-3 group-open:pb-0`); zero closed-state layout shift. Retest SUMMARY flags 27→0; Agent-Browser tap test closed→open→closed PASS; before/after screenshots captured.
3. **MI-3c** "Ready-to-X" CTA bands (73 tool clients + scanner secondary) → `min-h-[44px] sm:min-h-0` on the uniform signature (matches GeneratorToolShell precedent).
4. **MI-7** iPad zoom guard → 16px font floor for coarse-pointer ≥768 (TINYINPUTS at 768: 1→0; desktop fine-pointer provably unaffected).

### Reclassified (zero-match, with evidence)
- **MI-4 sticky overlap**: honest detector (viewport+elementFromPoint+scroll passes) = 0 real overlaps on all recorded surfaces. Legacy rows were offscreen rect-intersection artifacts.
- **1366 HEADER overlap**: emulation artifact (iPhone-13 descriptor at desktop width; direct probes clean; no real device class).
- **Inline SEO strip links 10-14px**: HIG inline-text-link exemption implemented as text-flow detection.
- **Tablet compact template picker (20-26px chips at 768)**: deliberate v40e engineering; Suggestion logged (32-36px rows at md-xl if wanted).

### Harness integrity (v3)
- Repaired corrupted selector (`aref]` → `a[href]`) — would have logged HARNESS FAIL for every URL.
- Overlap detection now tap-resolution-based; SMALL scroll-probes below-fold targets with instant restore; sr-only/1x1 excluded; inline-text-flow exemption.
- ENV_DIFFERENCES #8 documents the 1366 emulation note; coverage.py unaffected (previous runs were valid).

### Coverage (script-reported)
- Smoke: 136/1,938 verified, 0 site FAILs (1 HARNESS row from a browser-death, auto-retests next batch).
- Deep templates: barcode-scanner (camera suite 6/6, live scan proven, session 2) + this session's golden-path interactive verification (FAQ toggle, scanner tabs, home render, no overflow, footer present).
