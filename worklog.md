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
