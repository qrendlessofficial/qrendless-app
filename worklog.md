---
Task ID: 1-5
Agent: Main
Task: Implement full SVG Template Injection architecture with 25 frame templates for Customize QR

Work Log:
- Created `/home/z/my-project/src/lib/qr-frame-templates.ts` with `QRFrameTemplate` interface and 25 SVG frame templates
- Updated `/home/z/my-project/src/lib/qr-custom-renderer.ts` with imports for `QRFrameTemplate` and `getFrameTemplateById`, plus 3 new exported functions:
  - `generateCustomQROnCanvas()` - generates QR on canvas without frame
  - `generateFramedQR()` - wraps QR canvas in SVG template with dynamic colors and CTA text
  - `rasterizeSvgToCanvas()` - rasterizes combined SVG to canvas for PNG/PDF export
- Updated `/home/z/my-project/src/lib/customize-store.ts` with expanded `FrameStyle` type (25 options) and updated comments
- Updated `/home/z/my-project/src/components/qr/CustomizeDownloadPanel.tsx` with:
  - Import of `QR_FRAME_TEMPLATES`
  - New `FRAME_CATEGORIES` using template IDs
  - SVG preview rendering with `dangerouslySetInnerHTML`
  - Updated `handleDownloadSVG` with frame template support
  - Updated `handleDownload` with frame template + rasterization for PNG
- Verified with lint (0 errors, 2 pre-existing warnings)
- Verified with Agent Browser: all 25 frame templates visible in Frame tab, switch toggles correctly, frame selection works

Stage Summary:
- 25 SVG frame templates implemented: bottom-frame, bubble-frame, bottom-tooltip-frame, basic-frame, video-frame, letter-frame, script-frame, arrow-frame, top-banner, takeaway-frame-01, shopping-bag, scratch-frame, gift-frame, coffee-frame, takeaway-02, chef-frame, bottom-header, ticket-frame, badge-frame, stamp-frame, phone-frame, tv-frame, tag-frame, ribbon-frame, polaroid-frame
- SVG Template Injection architecture fully operational: QR on Canvas → inject into SVG template → export as SVG or rasterize for PNG/PDF
- Adding new frames = adding one object to `QR_FRAME_TEMPLATES` array, zero code changes needed

---
Task ID: 3
Agent: Bug Fix Agent
Task: Fix ViewBox mismatch bug in rasterizeSvgToCanvas

Work Log:
- Identified the bug: `rasterizeSvgToCanvas` created a square canvas (pixelSize x pixelSize) regardless of the SVG's actual aspect ratio, causing distortion for non-square frame SVGs (e.g., 279x342, 279x372)
- Updated `rasterizeSvgToCanvas` in `/home/z/my-project/src/lib/qr-custom-renderer.ts` (line 5424) to:
  - Parse the SVG's `viewBox` attribute to extract width and height
  - Calculate the correct aspect ratio from viewBox dimensions
  - Create a canvas with dimensions matching the SVG's aspect ratio (longer dimension = pixelSize, shorter dimension scaled proportionally)
  - Use the calculated canvasWidth/canvasHeight for both canvas creation and drawImage call
- Verified `generateFramedQR` already uses `preserveAspectRatio="xMidYMid meet"` on the QR image element — no changes needed there
- Lint check passed (0 errors, 2 pre-existing warnings)

Stage Summary:
- ViewBox mismatch bug fixed: non-square frame SVGs now rasterize without distortion
- Canvas dimensions now match the SVG's aspect ratio based on viewBox parsing
- Only `rasterizeSvgToCanvas` was modified; no other functions changed
---
Task ID: 1
Agent: main
Task: Replace all old SVG frame templates with 15 new ones, update store types and UI

Work Log:
- Read all key files: qr-frame-templates.ts, qr-custom-renderer.ts, customize-store.ts, CustomizeDownloadPanel.tsx
- Confirmed generateFramedQR() already has the ViewBox fix (width/height from template.qrViewBox + preserveAspectRatio)
- Confirmed rasterizeSvgToCanvas() already exists and works correctly
- Delegated writing the complete 15-frame qr-frame-templates.ts to subagent
- Updated FrameStyle type in customize-store.ts from 25 old IDs to 15 new IDs
- Updated default frameStyle from 'bottom-frame' to 'rounded-pill-frame'
- Updated FRAME_CATEGORIES in CustomizeDownloadPanel.tsx from 4 categories to 2 (Modern + Themed)
- Ran lint: 0 errors, 2 pre-existing warnings
- Verified with agent browser: all 15 frames render correctly in Frame tab
- Tested multiple frames: Rounded Pill, Shield Trust, Neon Glow, Eco Leaf, Wave Liquid, Medical Cross, Ticket Stub, Top Banner
- Downloaded PNG with frame enabled - no errors
- No console errors or hydration issues

Stage Summary:
- Successfully replaced all old frame templates with 15 new ones:
  1. rounded-pill-frame 2. top-banner-frame 3. pointed-tooltip-frame 4. badge-circle-frame
  5. neon-glow-frame 6. smartphone-frame 7. ticket-stub-frame 8. gift-tag-frame
  9. price-tag-frame 10. certificate-frame 11. eco-leaf-frame 12. medical-cross-frame
  13. shield-trust-frame 14. wave-liquid-frame 15. minimal-dashed-frame
- All files updated: qr-frame-templates.ts, customize-store.ts, CustomizeDownloadPanel.tsx
- ViewBox mismatch was already fixed in previous session
- SVG Template Injection architecture fully functional
