# Task 6b: Premium Corner Overlay Support

## Summary
Added premium corner overlay support to `/home/z/my-project/src/lib/qr-library-renderer.ts`. When users select premium corner types (beyond the library's native 3 corner square types and 2 corner dot types), the system now overlays custom-drawn corner shapes on the canvas after the library renders the QR code with mapped basic types.

## Changes Made

### 1. Premium Corner Type Detection (lines 162-176)
- Added `NATIVE_CORNER_SQUARE_TYPES` Set: `['square', 'dot', 'extra-rounded']`
- Added `NATIVE_CORNER_DOT_TYPES` Set: `['dot', 'square']`
- Added `isPremiumCornerSquare()` function
- Added `isPremiumCornerDot()` function
- Added `FINDER_SIZE = 7` constant

### 2. Subpath Helper Functions (lines 178-378)
- `addRectSubpath` - rectangular subpath for evenodd ring
- `addCircleSubpath` - circular subpath for evenodd ring
- `addRoundedRectSubpath` - rounded rectangle subpath
- `addDiamondSubpath` - diamond shape subpath
- `addHexagonSubpath` - hexagon subpath
- `addOctagonSubpath` - octagon subpath
- `addPentagonSubpath` - pentagon subpath
- `addStarSubpath` - star subpath with configurable points
- `addLeafSubpath` - leaf/organic shape with bezier curves
- `addFlowerSubpath` - flower petals with quadratic curves
- `addShieldOuterSubpath` / `addShieldInnerSubpath` - shield shapes
- `roundedRectPath` - standalone rounded rect path
- `gearPath` - gear/cog shape with teeth
- `heartPath` - heart shape with bezier curves
- `dropPath` - water drop shape
- `crossPath` - plus/cross shape

### 3. `drawPremiumCornerOverlay` Function (lines 380-876)
Main overlay function that:
- Clears the finder pattern area (7x7 + 1 module border)
- Draws the outer ring (corner square) with 20 shape variants
- Draws the inner dot (corner dot) with 20 shape variants
- Supports all 20 CornerSquareType values: square, dot, extra-rounded, rounded-square, diamond, hexagon, octagon, shield, leaf, star-4, star-6, flower, gear, crosshair, heart, petal, crystal, neon-ring, dashed-ring, blob
- Supports all 20 CornerDotType values: dot, square, rounded, diamond, hexagon, star-4, star-6, heart, triangle, pentagon, octagon, leaf, cross, flower, gear, crystal, shield, arrow, drop, kite

### 4. Modified `generateLibraryQR` (preview path)
- After library renders to canvas and before `getRawData`, checks if premium corner types are used
- If so, gets the canvas context, calculates module size using `qrcode` library, and overlays premium corners at all 3 finder positions (top-left, top-right, bottom-left)

### 5. Modified `generateLibraryQRForExport` (export path)
- For raster formats (non-SVG), renders to a temporary container, applies premium overlay, then gets blob from the modified canvas
- SVG export is not affected (can't do canvas overlay on SVG)

### 6. Modified `downloadLibraryQR` (download path)
- For raster formats with premium corners, renders to a temporary container, applies overlay, then downloads the modified canvas using `canvas.toBlob()` + programmatic click
- Falls back to library's `download()` method for non-premium types or SVG format

## Lint Results
- 0 errors, 2 pre-existing warnings (unrelated to this change)
