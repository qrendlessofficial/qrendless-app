# Task: Fix inconsistency between 5 basic QR dot patterns and 42+ custom patterns

## Summary
Fixed 4 bugs causing inconsistency between the library renderer (6 connected dot styles) and the custom renderer (42+ custom patterns).

## Changes Made

### 1. `src/lib/customize-store.ts` — Bug 1: Per-component color defaults
**Problem**: `dotsColor`, `cornerSquareColor`, and `cornerDotColor` defaulted to `'#000000'`, which are truthy values. This prevented the `|| foregroundColor` fallback chain from working, so changing the foreground color in "Basic Colors" had no effect on custom patterns.

**Fix**: Changed all three defaults from `'#000000'` to `''` (empty string). Now `'' || foregroundColor` correctly evaluates to `foregroundColor`, making per-component colors fall through to the main foreground color when not explicitly set.

### 2. `src/lib/qr-custom-renderer.ts` — Bug 2: Circle shape rendering
**Problem**: The custom renderer used `ctx.clip()` with a circular path to clip the entire QR drawing area. This caused dots at the circle boundary to be cut in half, producing an ugly visual result very different from the library renderer.

**Fix**: Replaced the global circular clip approach with:
- **Per-module center check for data modules**: Each data module's center is checked against the circle boundary. Modules whose centers fall outside the circle are skipped entirely, preventing half-cut dots.
- **Local circular clips for finder patterns**: Each finder/corner pattern is drawn within its own `save()/clip()/restore()` block, so finder patterns are properly clipped to the circle without affecting data modules.
- **Extra dots in circle corners**: Added foreground-colored dots in the quiet zone areas that are inside the circle but outside the QR data matrix. This creates a smooth, filled circle look matching the library renderer.

### 3. Bug 3: Gradient handling (auto-fixed by Bug 1)
**Problem**: When the user enables FG Gradient in the main UI, it should apply to custom patterns too. The fallback chain (`dotsGradient → dotsColor → fgGradient → foregroundColor`) was broken because `dotsColor` was `'#000000'`.

**Fix**: Automatically fixed by Bug 1 — now `dotsColor` defaults to `''` which is falsy, allowing the fallback chain to work correctly.

### 4. `src/components/qr/CustomizeDownloadPanel.tsx` — Bug 4: Color picker display values
**Problem**: The color pickers for dots/cornerSquare/cornerDot always showed `'#000000'` even when foregroundColor was different, because they used `value={dotsColor}` directly.

**Fix**: Changed to `value={dotsColor || foregroundColor}` for all three pickers. Also added "(auto)" label suffix when the per-component color is not explicitly set, and the hex display shows the effective color.

## Files Modified
1. `src/lib/customize-store.ts` — 3 lines changed (defaults)
2. `src/lib/qr-custom-renderer.ts` — ~80 lines changed (circle shape rendering)
3. `src/components/qr/CustomizeDownloadPanel.tsx` — 9 lines changed (color pickers)

## Verification
- `bun run lint` passes with 0 errors (only pre-existing warnings)
- Dev server compiles successfully with no TypeScript errors
- All existing callers in `CustomizeDynamicForm.tsx` and `CustomizeQRApp.tsx` already use `store.dotsColor || foregroundColor` pattern, which works correctly with empty string defaults
