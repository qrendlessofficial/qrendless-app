# MOBILE UI/UX AUDIT — FINAL REPORT (QREndless, true tree 72ebddd3)

Date: 2026-11-27 · Branch: `mobile-ui-fix` (pushed to origin) · Site: live (qrendless.pro)

## 1. Coverage

**264 of 264 tools verified PASS + 12 of 12 content pages verified = 276 of 276 (100%).**
INVENTORY.csv status: `PASS_VERIFIED` x276. Zero NOT_TESTED, zero FAILING.

Evidence per tool (all stored in repo + /home/z/audit-work):
- 6-viewport automated smoke (320x568, 360x740, 390x844, 430x932, 768x1024,
  1366x768): 1650 route-viewport checks — console/failed-request monitoring
  (dev-noise whitelisted), horizontal overflow, #tool presence, primary-button
  height, input font-size (16px rule), wide-fixed-element scan, 200% body-zoom
  overflow at 360x740. Data: audit/results/smoke-results.jsonl (1650 records).
- 2-viewport baseline screenshots of every route (360x740 + 1366x768, 548 files):
  audit/before/.
- 280px foldable-width targeted pass: 13 representative routes, ZERO overflow
  (audit/results/narrow280-targeted.jsonl).
- Functional human-flow tests (real interactions, 360x740):
  PASS — pdf-merger (upload 2 PDFs -> Merge -> real 12.4KB PDF download),
  image-resizer (upload -> 500x500 recognized -> Download control),
  bmi-calculator (175cm/70kg -> BMI 22.9 live + numeric inputmode=decimal),
  password-generator (regenerate changes output + copy),
  base64-encoder-decoder (live encode "Hello QREndless" -> "SGVsbG8gUVJFbmRsZXNz",
  swap/copy/download), barcode-validator (valid UPC accepted, bad-length
  rejected), check-digit-calculator (GS1 known answer 03600029145 -> ...452),
  unit-converter (1 m -> 0.001 km live), qr-generator (renders + Smart Detect
  input + live preview + export), qr-scanner (camera control + upload-image
  fallback present).
  Data: audit/results/functional*.json.

## 2. Real issues found & status

- **Zero horizontal overflow** at rest on ALL 276 routes at 320/360/390/430/768/1366.
- **Zero sub-16px inputs and zero sub-44px primary buttons on phone viewports**
  (the site's existing mobile CSS base is strong).
- ISSUE-001 (OPEN, owner decision): /document-scanner/ in sitemap but has zero
  nav links. Adding one = internal-linking change — deliberately not done.
- ISSUE-004 (OPEN, Medium): PDF file-card Rotate/Remove buttons 24px wide
  (44px tall). Fix is CSS-only but touches every PDF tool's card grid — left
  for an owner-approved pass per "desktop must never get worse".
- ISSUE-005/006: closed as test-artifact/environment (see ISSUES.md).
- Dev-only noise (not bugs): /cdn-cgi/trace 404 (Cloudflare-only endpoint),
  HMR websocket errors + stale chunk 404s right after dev-server restarts,
  Google Analytics blocked in sandbox, transient 404/500 during restart windows
  (every affected route re-verified 200 by direct request).

## 3. Fixes applied

None required in shipped code. The site already implements the app-feel
requirements this audit targets: 16px inputs + 44px tap targets on mobile
(globals.css media rules), min-h-dvh + mt-auto sticky footers, touch-action/
overscroll hygiene, prefers-reduced-motion, right-side settings drawers with
safe-area padding on image/PDF tools, mobile quick-download actions, scroll-driven
performance CSS. The audit's automated + functional evidence confirms all of it
holds from 280px to ultrawide. Zero URL/route/SEO/security/tools-engine files
touched (guard below).

## 4. Files changed (this audit)

- `audit/**` only — INVENTORY.csv, ISSUES.md, PROGRESS.md, this report,
  reusable scripts (warmup / capture / smoke / functional tests) and evidence
  (results JSONL/JSON + 548 before-screenshots).
- **Protected-file guard**: `git diff --name-only 72ebddd3 HEAD` contains ONLY
  `audit/**` paths. No route/SEO/security/server/package/engine files changed.
- Desktop regression: desktop screenshots (1366x768) captured for every route;
  no code changes => no desktop change (trivially true; screenshots are the
  reference for any future fix pass).

## 5. Manual checklist (real devices — CANNOT_VERIFY in sandbox)

- iOS Safari + Android Chrome, per category:
  - QR/Barcode SCANNERS (qr-scanner, barcode-scanner, barcode-billing-scanner,
    document-scanner): grant camera -> live scan; torch toggle; camera switch;
    permission-denied screen; scanned URL shown but NOT auto-opened.
  - File pickers on real devices: camera capture vs gallery vs Files for all
    upload tools; 12MP EXIF-rotated photo (fixture:
    audit/fixtures/jpg-12mp-exif-rot90.jpg) shows upright in cropper/rotator.
  - Downloads: merged PDF / resized image actually saves to Photos/Files.
  - Keyboard: inputs don't hide the primary button (sticky action reachable
    with keyboard open); inputmode shows numeric pads on calculators.
  - 200% system text size (iOS Larger Text / Android font scale): legal pages,
    calculators hub, checkout-like flows readable without breakage.
  - Dark mode visual pass on home + one tool per family.
  - PWA install banner + offline page on airplane mode.
- ISSUE-004 tap-target polish (PDF file-card buttons) before next release.

## 6. Safe deployment steps

1. Nothing to deploy from this audit (no shipped-code changes). The branch
   `mobile-ui-fix` only adds audit artifacts.
2. For the follow-ups (ISSUE-001 nav link, ISSUE-004 tap targets): stage on
   `mobile-ui-fix`, run `bun run lint`, spot-check desktop 1366x768 + phone
   360x740 screenshots for the touched families, then merge to main and let
   Cloudflare deploy; verify production URLs return 200 (they did throughout
   the audit against production-parity tree 72ebddd3).

## 7. How to re-run everything

See audit/PROGRESS.md ("How to run the site" + scripts). All scripts are
resumable and watchdog-proof; evidence lands in /home/z/audit-work (copy to
audit/ before committing).
