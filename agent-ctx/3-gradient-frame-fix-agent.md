# Task 3: Fix Gradient + SVG Frame Conflict

## Problem
When a user applies a foreground gradient AND an SVG frame, the gradient gets rasterized onto the canvas before frame injection. The frame's CSS classes (.frame-color) change the SVG's fill, but they cannot change the gradient colors already baked into the canvas. The gradient looks disconnected from the frame.

## Solution
Extended `generateFramedQR` to accept optional `gradientOptions` parameter and inject SVG gradient definitions + overlay into the framed SVG output.

## Changes Made

### 1. `/home/z/my-project/src/lib/qr-custom-renderer.ts`
- Extended function signature with `gradientOptions?` parameter (enabled, type, startColor, endColor, midColor, angle)
- Added ~75 lines of SVG gradient injection logic after TEXT_PLACEHOLDER replacement:
  - Builds appropriate SVG gradient element based on type (linearGradient, radialGradient, or linear approximation for diamond/spiral)
  - Computes gradient coordinates from angle using trigonometry
  - Injects `<defs>` with gradient before existing `</defs>` or creates new defs section
  - Inserts gradient overlay `<rect>` after the QR `<image>` element with `mix-blend-mode: multiply` and `opacity: 0.85`

### 2. `/home/z/my-project/src/components/qr/CustomizeDownloadPanel.tsx`
- Updated `handleDownload` call site (line ~568): passes `fgGradientEnabled ? {...} : undefined`
- Updated `handleDownloadSVG` call site (line ~809): passes `fgGradientEnabled ? {...} : undefined`

### 3. `/home/z/my-project/src/components/qr/CustomizeDynamicForm.tsx`
- Updated call site (line ~712): passes `store.fgGradientEnabled ? {...} : undefined`

## Technical Details
- SVG `mix-blend-mode: multiply` works on dark (foreground) QR modules while leaving white/background areas unchanged
- The multiply blend makes dark modules take on the gradient color, white areas stay white
- Opacity 0.85 provides a balance between gradient visibility and QR scannability
- Backward compatible: `gradientOptions` is optional, existing calls without it work unchanged

## Lint Status
0 errors, 2 pre-existing warnings (unrelated to this change)
