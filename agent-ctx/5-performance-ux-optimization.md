# Task 5 — Performance & UX Optimization of QRPreview.tsx

## Summary

Optimized `src/components/qr/QRPreview.tsx` with performance (U14) and UX (S10) improvements while preserving all layout, positioning, drag-to-resize, and container structure.

## Changes Made

### U14 — Performance Optimizations

1. **Memoized QR validity computation**: Added `validity` useMemo after `printCategory` (lines 193-197) that caches the result of `validateQRContent()`. This eliminates:
   - 2 IIFE calls that created new function scopes on every render
   - Redundant `TextEncoder().encode()` computations when deps haven't changed
   - Replaced showcase IIFE (was ~lines 403-423) with ternary chain using `validity`
   - Replaced compact IIFE (was ~lines 665-678) with ternary chain using `validity`

### S10 — UX Optimizations

1. **Improved img alt text**: All 3 `<img>` elements now use dynamic alt text:
   - `alt={selectedType ? \`Generated QR code for ${selectedType.name}\` : 'Generated QR Code'}`
   - Applied to showcase mode, compact mode, and full/sidebar mode

2. **Removed inline `<style jsx global>`**: Deleted the duplicate `qr-pulse-active` / `qrPulse` keyframes block (was lines 799-806). The animation already exists in `globals.css` (lines 242-243). This prevents duplicate style tags on remount and removes styled-jsx runtime overhead.

3. **Added aria-label to preview containers**:
   - Showcase: `aria-label="QR code showcase preview"`
   - Compact: `aria-label="QR code compact preview"`
   - Full/sidebar: `aria-label="QR code sidebar preview"`

## What Was NOT Changed

- No layout, overflow, flex, height, or positioning classes
- No drag-to-resize functionality or event listeners
- No box/container structure or effectiveBoxPercent calculation
- QR preview position and showcase layout remain identical

## Verification

- Lint: passes with zero errors
- Dev server: compiles successfully, serving pages with 200 status
