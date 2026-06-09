# Task 3 - Bug Fix Agent: ViewBox Mismatch Fix

## Summary
Fixed the ViewBox mismatch bug in `rasterizeSvgToCanvas` that caused non-square frame SVGs to be distorted when rasterized to canvas.

## Changes Made
- **File**: `/home/z/my-project/src/lib/qr-custom-renderer.ts`
- **Function**: `rasterizeSvgToCanvas` (line 5424)
- **Change**: Added viewBox parsing to determine correct canvas dimensions based on SVG aspect ratio

### Before
```typescript
const canvas = document.createElement('canvas');
canvas.width = pixelSize;
canvas.height = pixelSize;
const ctx = canvas.getContext('2d');
if (!ctx) throw new Error('Failed to create canvas context');
ctx.drawImage(img, 0, 0, pixelSize, pixelSize);
```

### After
```typescript
// Parse viewBox from SVG to get correct aspect ratio
const viewBoxMatch = svgString.match(/viewBox=["']([^"']+)["']/);
let canvasWidth = pixelSize;
let canvasHeight = pixelSize;

if (viewBoxMatch) {
  const parts = viewBoxMatch[1].trim().split(/[\s,]+/).map(Number);
  if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
    const aspectRatio = parts[2] / parts[3];
    if (aspectRatio >= 1) {
      canvasWidth = pixelSize;
      canvasHeight = Math.round(pixelSize / aspectRatio);
    } else {
      canvasHeight = pixelSize;
      canvasWidth = Math.round(pixelSize * aspectRatio);
    }
  }
}

const canvas = document.createElement('canvas');
canvas.width = canvasWidth;
canvas.height = canvasHeight;
const ctx = canvas.getContext('2d');
if (!ctx) throw new Error('Failed to create canvas context');
ctx.drawImage(img, 0, 0, canvasWidth, canvasHeight);
```

## Verification
- Lint check: 0 errors, 2 pre-existing warnings (unrelated)
- No other functions were modified
- `generateFramedQR` already correctly uses `preserveAspectRatio="xMidYMid meet"` — no changes needed
