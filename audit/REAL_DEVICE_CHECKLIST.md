# REAL DEVICE CHECKLIST — 10-minute pass on a real phone (cannot be emulated)

Preconditions: site deployed with these fixes (fixes.patch applied), phone on cellular (not Wi-Fi desktop).

## iPhone (Safari)
1. Open /barcode-scanner → Camera tab → Start: rear camera MUST be the one active (point at something and compare). Switch button visible if device has 2+ cameras → flips to front.
2. Torch: not supported on iOS Safari → button must be HIDDEN (capability-gated).
3. Tap any input (e.g. /qr-generator search, calculator fields): keyboard opens WITHOUT the page zooming (16px floor). Type — text readable.
4. Footer links/pills/chips: tap accuracy at thumb reach (44px floors). Scroll a long page — no accidental taps.
5. PWA banner: appears only after engagement (2nd session / 30s / tool page); X dismisses forever (localStorage).
6. Share → Add to Home Screen → launch standalone: banner must NOT appear (standalone detection).
7. Camera permission DENIED path: turn camera off for Safari (Settings) → reload → error box shows the iOS "aA → Website Settings → Camera → Allow" steps + "Scan an image instead" works.
8. Landscape + notch: no content under the home indicator (safe-area paddings on banner/controls).

## Android (Chrome)
1. Same camera flow: rear camera default; SWITCH works; TORCH button visible on devices with flash → toggles.
2. Permission denied: error box shows the Android lock-icon path; fallback works.
3. Amortization/401k tables: horizontal swipe inside the table card only (page must not scroll sideways).
4. Back gesture from a tool: returns to the category list (pushState navigation) without leaving the site.
5. 320px-class devices (or Chrome device-emulation 320): /bulk-qr + /qr-customize — check sticky category header overlap noted as MI-4 (open item).

## Sign-off
Each row: PASS/FAIL + device model + OS version. FAILs → audit/ISSUES.md with a screenshot.
