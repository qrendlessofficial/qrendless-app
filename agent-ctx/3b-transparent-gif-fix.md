# Task 3-b: Fix #6 (Transparent PNG threshold) + Fix #7 (Sequential GIF frame generation)

## Summary

Two bug fixes applied to `/home/z/my-project/src/lib/qr-custom-renderer.ts` and `/home/z/my-project/src/components/qr/CustomizeDownloadPanel.tsx`.

## Fix #6: Transparent PNG background removal with Euclidean distance

**Problem:** The Customize QR tool had NO transparent PNG background removal code. A simple whiteness threshold would incorrectly strip light-colored backgrounds (e.g. light yellow #FFFDE7).

**Solution:**
- Added `hexToRgb()` helper to `qr-custom-renderer.ts`
- Modified `downloadCustomPNG()` to check `qrOptions.transparentBg` flag
- When true, applies Euclidean distance in RGB space to the ACTUAL `backgroundColor`:
  - dist < 30 → fully transparent (alpha=0)
  - 30 ≤ dist < 80 → anti-aliased edge (proportional alpha)
  - dist ≥ 80 → keep foreground (unchanged)
- Updated `CustomizeDownloadPanel.tsx` to pass `transparentBg: true` when `downloadFormat === 'png-transparent'`

**Files changed:**
- `src/lib/qr-custom-renderer.ts`: Added hexToRgb helper + transparent background removal in downloadCustomPNG
- `src/components/qr/CustomizeDownloadPanel.tsx`: Pass transparentBg flag based on downloadFormat

## Fix #7: Sequential GIF frame generation to prevent 120MB RAM spikes

**Problem:** `generateAnimatedGIF()` rendered ALL frames into canvases array first, then processed them. 30 frames × ~4MB = ~120MB peak RAM.

**Solution:**
- Rewrote to process frames SEQUENTIALLY: generate → add to encoder → discard canvas
- First frame establishes dimensions, then added immediately to encoder
- Remaining frames processed one at a time, each canvas eligible for GC after adding to encoder
- Peak memory reduced from ~120MB to ~4MB (single frame)
- All animation logic preserved (gradient rotation, glow pulse, logo bounce)

**Files changed:**
- `src/lib/qr-custom-renderer.ts`: Rewrote generateAnimatedGIF function

## Verification
- `bun run lint`: 0 errors, 2 pre-existing warnings
- Dev server: compiles cleanly
