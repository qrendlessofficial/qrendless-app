# Task ID: 3
# Agent: Main Agent
# Task: Fix QRShowcase preview overflow, centering, and layout shift issues

## Work Log:

### Root Causes Identified
1. **Status-dependent layout shifts**: QRShowcase rendered DIFFERENT JSX containers for decoding/converting/done states. Top badges changed from 1 badge → 3-4 badges, causing the preview to jump.
2. **Inconsistent image sizing**: Done state used `w-full h-full object-contain` but decoding/converting states used `max-w-full max-h-full w-auto h-auto object-contain` — different layout behavior causing jumps.
3. **Floating status tags inside preview container** (ENHANCED/VALID/format badges): Positioned `absolute` inside the image container — added visual noise and don't exist in Single QR. Removed.
4. **Multi-item selector takes space from preview**: The selector strip appeared/disappears causing layout shifts.
5. **Bottom info strip only shown when done**: Caused layout shift when status changed to done.

### Changes Made

**1. Updated `processFilesForConversion` preview size (line ~692)**
- Changed preview thumbnail from 256px → 512px
- Changed JPEG quality from 0.6 → 0.8
- Much sharper initial preview while still being fast to generate

**2. Rewrote QRShowcase component (lines 1272-1686)**

Key structural changes matching Single QR's QRPreview.tsx pattern:

- **Top badges — ALWAYS present**: Single container div with `shrink-0`, always rendered regardless of status. Content changes based on status (DECODING → ENHANCING → ENHANCED+VALID) but the container never unmounts/remounts. Format badge is always visible. ERROR badge shown for error state.

- **Image — ALWAYS same sizing**: `w-full h-full object-contain p-1.5 sm:p-2.5` with `imageRendering: 'crisp-edges'` for ALL states. During decoding/converting, the original image is shown with reduced opacity (0.5/0.7) and a spinner overlay on top — no different markup structures.

- **Removed floating status tags**: The ENHANCED/VALID/format badges that were positioned `absolute top-1.5 left-1.5 z-10` inside the image container have been removed. They were redundant (same info as top badges) and caused visual noise.

- **Bottom info strip — ALWAYS present** (desktop only): Shows full detail when done, shows a minimal placeholder ("Processing enhancement..." + faint progress bar) during decoding/converting. Prevents layout shift when status transitions.

- **Spinner overlay during processing**: A centered pill badge with Loader2 spinner overlays the faded image during decoding/converting states, matching Single QR's pattern of showing content + loading indicator.

- **Size badge matches Single QR**: Added responsive sizing (`text-[9px] sm:text-[10px]`, `px-1 sm:px-2`, hidden pixel count on mobile) matching Single QR Generator exactly.

- **displayImageUrl computed**: Single variable determines what image URL to show — `previewDataUrl` when done, `originalDataUrl` otherwise. Simplifies the rendering logic.

### Files Modified
- `/home/z/my-project/src/components/qr/QualityConverterApp.tsx` — QRShowcase component rewrite + preview size update

### Verification
- Lint passes clean (no errors)
- Dev server compiles successfully
- All other components (UploadZone, ZoomModal, ComparisonSlider, SettingsPanel, ErrorItem, AddMoreBar, BulkProgressOverlay, useLiveConverterRegeneration) preserved exactly as-is
