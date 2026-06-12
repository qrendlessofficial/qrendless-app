# Task 4-c: Replace fragile custom event pattern in PremiumFooter with direct store access

## Work Log
- Updated `/home/z/my-project/src/components/shared/PremiumFooter.tsx`:
  - Added imports for `useModeStore`, `AppMode`, and `useQRStore`
  - Added `setMode` hook inside the `PremiumFooter` component
  - Replaced `window.dispatchEvent(new CustomEvent('qrforge-navigate', ...))` with direct store calls:
    - For `single` mode: checks QR store state and ensures category grid is visible
    - Calls `setMode(tool.mode as AppMode)` directly
    - Scrolls to top via `requestAnimationFrame`
  - Removed fragile custom event dispatch pattern

- Updated `/home/z/my-project/src/components/qr/QRGeneratorLandingPage.tsx`:
  - Removed the `useEffect` that listened for `qrforge-navigate` events (lines 1519-1537)
  - Removed unused imports: `useEffect`, `useModeStore`, `type AppMode`, `useQRStore`
  - Removed unused `setMode` hook from the component

## Stage Summary
- PremiumFooter now uses Zustand store directly for navigation (unidirectional data flow)
- Fragile custom event pattern eliminated
- QR Generator category grid visibility is ensured when navigating from footer
- Lint passes with 0 errors (only pre-existing warnings)
- **Note**: 3 other landing pages (ScannerLandingPage, PremiumHomePage, BulkQRLandingPage) still have dead `qrforge-navigate` listeners since the only dispatcher was PremiumFooter
