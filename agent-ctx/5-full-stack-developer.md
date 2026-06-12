# Task 5 - Auto-detect Render Engine Based on dotStyle

## Agent: full-stack-developer

## Summary
Implemented auto-detection of the render engine based on the selected `dotStyle`, replacing the manual `renderEngine` toggle that was previously used in the UI.

## Changes Made

### 1. `/home/z/my-project/src/lib/qr-library-renderer.ts`
Added 4 new exported helper functions after the existing `mapToLibDotType`:
- `isConnectedDotStyle(style)` — returns true for the 6 neighbor-aware dot styles (square, rounded, extra-rounded, classy, classy-rounded, dots)
- `mapFinderToCornerSquare(finderStyle)` — maps finder style to library CornerSquareType (dot/extra-rounded/square)
- `mapFinderInnerToCornerDot(innerStyle)` — maps finder inner style to library CornerDotType (dot/square)
- `autoDetectRenderEngine(dotStyle)` — returns 'library' or 'custom' based on dotStyle

### 2. `/home/z/my-project/src/components/qr/CustomizeDynamicForm.tsx`
- Added import for `isConnectedDotStyle`, `mapFinderToCornerSquare`, `mapFinderInnerToCornerDot`
- Replaced `store.renderEngine === 'library'` → `isConnectedDotStyle(store.dotStyle)` (2 occurrences)
- Replaced `cornerSquareType: store.cornerSquareType` → `cornerSquareType: mapFinderToCornerSquare(store.finderStyle)` (2 occurrences)
- Replaced `cornerDotType: store.cornerDotType` → `cornerDotType: mapFinderInnerToCornerDot(store.finderInnerStyle)` (2 occurrences)

### 3. `/home/z/my-project/src/components/qr/CustomizeQRApp.tsx`
- Added import for `isConnectedDotStyle`, `mapFinderToCornerSquare`, `mapFinderInnerToCornerDot`
- Replaced `if (renderEngine === 'library')` → `if (isConnectedDotStyle(dotStyle))`
- Replaced `cornerSquareType: cornerSquareType` → `cornerSquareType: mapFinderToCornerSquare(finderStyle)`
- Replaced `cornerDotType: cornerDotType` → `cornerDotType: mapFinderInnerToCornerDot(finderInnerStyle)`
- Removed `const renderEngine = useCustomizeStore((s) => s.renderEngine)` selector
- Removed `renderEngine` from useEffect dependency array

### 4. `/home/z/my-project/src/components/qr/CustomizeDownloadPanel.tsx`
- Already updated by a previous agent (Task 4) — all `renderEngine` UI checks replaced with `isConnectedDotStyle(dotStyle)`, toggle UI removed
- Added `import { isConnectedDotStyle } from '@/lib/qr-library-renderer'` (the only remaining needed edit)

## Lint Result
0 errors, 2 pre-existing warnings (cloudflare worker, tanstack virtual)

## Backward Compatibility
- `renderEngine` field remains in customize-store.ts for backward compatibility
- `cornerSquareType` and `cornerDotType` fields remain in the store
- The key change is: rendering logic auto-detects engine based on `dotStyle` instead of reading `store.renderEngine`
