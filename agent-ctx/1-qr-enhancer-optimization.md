# Task 1 — QR Code Enhancer Performance & UX Optimization

## Summary
Optimized QualityConverterApp.tsx for performance (lag/stutter fix), moved bulk QR selector to left side, and added crash prevention.

## Changes Made

### 1. LAG/STUTTER FIXES
- **QRShowcase subscriptions**: Removed `items` from useShallow selector. Now only subscribes to `selectedItemId` and other needed fields. Added granular `doneItems` selector for the bulk selector list.
- **hasMultiple**: Changed from useMemo with `items` dependency to computed from `doneItems.length > 1` (derived from granular selector).
- **ResizeObserver debounce**: Added 150ms debouncing to ResizeObserver callback to prevent cascading re-renders. Also added rAF-based measurement.
- **SettingsPanel subscriptions**: Removed `items` from the useShallow selector. Added separate granular selectors for `doneItemsCount` and `totalItemsCount`. The `handleDownloadAllZip` function now uses `useConverterStore.getState().items` directly (non-reactive).
- **Logo detection debounce**: Added 1-second debounce after requestIdleCallback scheduling, with proper cleanup on unmount.

### 2. BULK QR SELECTOR REDESIGN
- Moved multi-item selector from horizontal strip at top of preview to:
  - **Desktop**: Vertical scrollable column on the LEFT side of the blue preview area (52px wide, with 44px thumbnails)
  - **Mobile**: Kept horizontal scroll at top (same as before, since vertical space is limited)
- Selected item has indigo border + ring highlight
- Hover scale effect on thumbnails
- The main QR preview shifts right to accommodate the sidebar via `gap-2` class

### 3. PERFORMANCE OPTIMIZATIONS
- **Preview size**: Reduced from 512px to 384px for instant preview thumbnail (40% fewer pixels)
- **JPEG quality**: Reduced from 0.8 to 0.7 for instant preview
- **willReadFrequently**: Added to all canvas contexts that read pixels (worker result canvas, preview generator canvas)
- **yieldToMainThread**: Now uses `requestAnimationFrame(() => setTimeout(resolve, 0))` instead of just `setTimeout(resolve, 0)` for better yielding

### 4. CRASH PREVENTION
- **Memory check**: `isMemoryTight()` function checks `performance.memory` for >80% heap usage
- **Canvas size limit**: `getSafeCanvasDimension()` caps at 8192 and downgrades to 4096 if memory is tight
- **Memory-aware chunking**: If memory is tight, forces chunkSize=1 (sequential processing) with user warning toast
- **Error boundary**: Added `ConverterErrorBoundary` class component wrapping the main `QualityConverterApp` render output
- Canvas size safety applied in both `convertToHQ` and `useLiveConverterRegeneration`

### Files Modified
- `src/components/qr/QualityConverterApp.tsx` — All changes in this single file (as instructed, no store changes)

### Lint Results
- 0 errors, 3 pre-existing warnings (unrelated to our changes)
