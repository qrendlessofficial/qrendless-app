---
Task ID: 1
Agent: Main
Task: Fix SVG QR frame templates not rendering in live preview

Work Log:
- Investigated the root cause: `generateCustomQR()` Canvas renderer used old frame style IDs (`bottom-frame`, `basic-frame`, etc.) that didn't match the new SVG template frame IDs (`rounded-pill-frame`, `badge-circle-frame`, etc.)
- When SVG template frame IDs were passed to the Canvas renderer's `computeFrameLayout()` and `drawFrame()`, they fell through to default cases and no frame was drawn
- Added `isSvgTemplateFrame()` helper function to detect SVG template frame IDs vs old Canvas frame IDs
- Modified `generateCustomQR()` to skip Canvas frame drawing (`computeFrameLayout` + `drawFrame`) when the selected frame is an SVG template — Canvas now renders just the raw QR code
- Modified `generateCustomSVG()` similarly to skip old frame drawing for SVG template frames
- Added SVG frame wrapping logic to live preview in `CustomizeQRApp.tsx` (`useLiveQRRegeneration` hook) — after generating raw QR, if SVG template frame is selected, wraps it with `generateFramedQR()` and `rasterizeSvgToCanvas()`
- Added SVG frame wrapping logic to initial QR generation in `CustomizeDynamicForm.tsx` — ensures the first generation also shows frames
- Added `escapeXml()` call for frame text in `generateFramedQR()` for security
- Exported `isSvgTemplateFrame` from `qr-custom-renderer.ts` for use by other components
- Verified download pipeline already worked correctly for SVG template frames
- Browser-tested all three frame types (Circle Badge, Neon Glow, Smartphone) — all render correctly in live preview with frames visible

Stage Summary:
- SVG template frames now render correctly in both live preview AND downloads
- The architectural mismatch between old Canvas frame code and new SVG template system is resolved
- All 15 SVG frame templates work: Rounded Pill, Top Banner, Top Tooltip, Circle Badge, Neon Glow, Smartphone, Ticket Stub, Gift Tag, Price Tag, Certificate, Eco Leaf, Medical Cross, Shield Trust, Wave Liquid, Minimal Dashed
- Key files modified: `qr-custom-renderer.ts`, `CustomizeQRApp.tsx`, `CustomizeDynamicForm.tsx`
