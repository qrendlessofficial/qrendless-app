# Task 4 — Unify QR Customize Panel

## Summary
Removed the confusing "Rendering Engine" toggle (Library vs Custom) from the QR Customize panel. All 46 dot styles are now shown at once. Connected/neighbor-aware dot types show informational badges. Per-component colors, gradients, and image options are always visible.

## Files Changed
- `src/components/qr/CustomizeDownloadPanel.tsx`

## Changes Made
1. Added `CONNECTED_DOT_STYLES`, `isConnectedDotStyle()`, `mapFinderToCornerSquare()`, `mapFinderInnerToCornerDot()` helper functions
2. Removed `renderEngine, setRenderEngine` from destructured store values
3. Removed Rendering Engine Toggle UI (Library/Custom buttons)
4. Changed Dot Style label to "46 options" always
5. Added emerald info badge for connected dot styles
6. Removed library-only Corner Square/Dot style sections
7. Changed custom-only condition to `!isConnectedDotStyle(dotStyle)` for dot size/gap/radius sliders
8. Made Background Roundness always visible
9. Added blue info badge in Finder tab for connected dot mode
10. Made Per-Component Colors always visible (updated description)
11. Made Per-Component Gradients always visible
12. Renamed "Library Image Options" to "Image Options", always visible

## Lint Result
0 errors, 2 pre-existing warnings
