# QRForge PRO - Development Roadmap & History

> **LAST UPDATED**: 2025-03-04
> **PURPOSE**: Complete development history and future plans. Read this alongside `memory.md`.

---

## DEVELOPMENT HISTORY

### Phase 1: Foundation (V1-V5)
- Initial project setup with Next.js 15 App Router
- Basic QR code generation with `qrcode` library
- Simple single QR mode with form-based input
- Category and type selection system
- Basic download (PNG, SVG)

### Phase 2: Multi-Mode (V6-V7)
- Added Bulk QR mode with batch operations
- Added Customize QR mode with visual customization
- Mode switching via `useModeStore`
- Three-panel layout: header, form, preview
- Desktop: two-panel layout (left=form, right=preview)
- Mobile: single-column layout
- Commit 18022d8 = V7 stable baseline

### Phase 3: Engineering Fixes (2025-03-03 to 2025-03-04)
Multiple critical fixes applied:

1. **Scrolling Fix #1**: Added `flex flex-col` to `<main>` in page.tsx
2. **Scrolling Fix #2**: Removed `flex-1 min-h-0 overflow-y-auto` from StepContent's motion.div when `step === 'choose-type'` in all 3 app components (QRForgeApp, CustomizeQRApp, BulkQRForgeApp)
3. **Blink Popup Fix**: Removed `setQRGenerating(true)` from live regen hooks and pulse animation triggers in preview components
4. **Error Boundary Fix**: PageErrorBoundary now resets all 3 stores (QR, Bulk, Customize), not just QR
5. **Performance Fix**: CustomizeQRApp and CustomizeQRPreview converted from full-store subscriptions to individual selectors / `useShallow`
6. **Overscroll Fix**: Added `overscroll-contain` on Customize/Bulk steps
7. **Preview Overflow Fix**: Customize compact preview changed from `overflow-hidden` to `overflow-y-auto`
8. **Session Persistence**: Added 300ms debounce
9. **CSS Cleanup**: Removed duplicate gradient from CustomizeQRPreview
10. **Dead Code Cleanup**: Removed no-op `handleImageLoad` from all 3 preview components, removed unused `ValidationResult` import
11. **styled-jsx Removal**: All CSS moved to globals.css to avoid HMR runtime errors

### Phase 4: Tool Modes Added
- Scanner mode (camera + image upload QR scanning)
- Renamer mode (import, edit, regenerate QR)
- Decoder mode (QR to code: JSON, Python, JS, SVG, HTML, Base64, CSS, Markdown)
- Enhancer/Converter mode (quality upgrade up to 4K)

### Phase 5: Navigation Redesign
- Unified header (`SharedAppHeader`) for all modes
- Mobile: inline nav tabs (3 primary) + hamburger drawer (all 7)
- Desktop: full nav bar with all 7 modes
- Active indicator with framer-motion `layoutId`
- Tool mode badges in header
- Category breadcrumb on desktop

---

## CURRENT STATE (2025-03-04)

### Working Features
✅ Single QR Generator (1469+ types, 39 categories)
✅ Customize QR (42 dot styles, 40 finder styles, 16 frames, 30 templates)
✅ Bulk QR (500 rows, CSV import, undo/redo)
✅ Scanner (camera + upload)
✅ Renamer (import → edit → regenerate)
✅ Decoder (9 code formats)
✅ Enhancer (up to 4K, 7 output formats)
✅ Light/Dark/System theme
✅ Mobile responsive
✅ Error boundary with full store reset
✅ Haptic feedback on mobile
✅ QR history panel

### Known Issues
- None currently blocking

### Performance Status
- CustomizeQRApp/Preview: Uses `useShallow` selectors ✅
- Dynamic imports for non-default modes ✅
- Session persistence debounced (300ms) ✅

---

## PENDING / FUTURE TASKS

### High Priority
1. **Create Premium Home Page** — The user requested a fresh new premium landing/home page. This was the last request before session end. Should be a marketing-style landing page with hero section, features, CTAs, etc. Only update the home page file, don't modify existing components.

### Medium Priority
2. **Premium Home Page Animations** — Add smooth scroll animations, section reveal effects
3. **QR Type Search Enhancement** — Better fuzzy search across 1469 types
4. **Keyboard Shortcuts UI** — Visual shortcut overlay for Customize mode
5. **Animated GIF Export** — Complete the GIF export pipeline in Customize mode
6. **URL State Sharing** — Use lz-string to compress customize settings into shareable URLs

### Low Priority
7. **PWA Support** — Service worker, offline mode, install prompt
8. **Internationalization** — Multi-language support with next-intl
9. **Accessibility Audit** — Full WCAG AA compliance review
10. **Analytics Dashboard** — Usage tracking (local only, no server)

---

## ARCHITECTURE DECISIONS

### Why Zustand over Redux?
- Simpler API, less boilerplate
- Better TypeScript support
- Individual selector subscriptions for performance
- No provider wrapper needed

### Why Dynamic Imports?
- ScannerApp, RenamerApp, DecoderApp, QualityConverterApp are rarely used
- Loading them lazily reduces initial bundle size
- Loading spinners with color-coded icons per mode

### Why Sheet instead of Dialog for Navigation?
- Sheet slides from right (natural for mobile)
- Better for lists of navigation items
- Supports swipe-to-close on mobile

### Why Separate Stores?
- QR store, Bulk store, and Customize store are independent
- Avoids cross-contamination of state
- Error boundary can reset the correct store
- Better performance (only re-renders components using the changed store)

### Why CSS in globals.css instead of styled-jsx?
- styled-jsx causes HMR runtime errors in this project
- CSS classes are reusable across components
- Better performance (no runtime style injection)
- Consistent with Tailwind CSS approach

---

## FILE CHANGE LOG

### Modified Files (2025-03-03 to 2025-03-04)
| File | Change |
|------|--------|
| `src/app/page.tsx` | Added `flex flex-col` to `<main>`, PageErrorBoundary resets all stores, removed dead code |
| `src/app/globals.css` | Added pulse animations, mobile touch improvements, focus ring, skeleton shimmer |
| `src/components/qr/QRForgeApp.tsx` | Removed `flex-1 min-h-0 overflow-y-auto` from choose-type step |
| `src/components/qr/CustomizeQRApp.tsx` | Used `useShallow` selectors, removed constrained classes on choose-type |
| `src/components/qr/BulkQRForgeApp.tsx` | Removed constrained classes on choose-type, added overscroll-contain |
| `src/components/qr/QRPreview.tsx` | Removed no-op `handleImageLoad`, removed `setQRGenerating(true)` from live hooks |
| `src/components/qr/CustomizeQRPreview.tsx` | Used `useShallow`, removed duplicate gradient, removed dead code |
| `src/components/qr/BulkQRPreview.tsx` | Removed no-op `handleImageLoad`, dead code cleanup |

### Unchanged Files (Stable)
- `src/app/layout.tsx` — Root layout (stable)
- `src/lib/mode-store.ts` — Mode store (stable)
- `src/lib/qr-store.ts` — Single QR store (stable)
- `src/lib/bulk-store.ts` — Bulk QR store (stable)
- `src/lib/customize-store.ts` — Customize QR store (stable)
- `src/lib/scanner-store.ts` — Scanner store (stable)
- `src/lib/renamer-store.ts` — Renamer store (stable)
- `src/lib/decoder-store.ts` — Decoder store (stable)
- `src/lib/converter-store.ts` — Converter store (stable)
- `src/lib/qr-types.ts` — QR type definitions (stable)
- `src/lib/qr-generator.ts` — QR generation utilities (stable)
- `src/lib/qr-custom-renderer.ts` — Custom renderer (stable)
- All `src/components/ui/` files — shadcn/ui components (stable)
- `prisma/schema.prisma` — Database schema (stable)

---

## QUICK REFERENCE

### How to add a new QR type
1. Add type definition to `QR_TYPES` array in `src/lib/qr-types.ts`
2. Set `categoryId`, `id`, `name`, `description`, `icon`, `formFields`, `encodeData`
3. Update `typeCount` in the corresponding category

### How to add a new mode
1. Add mode to `AppMode` type in `src/lib/mode-store.ts`
2. Create store in `src/lib/`
3. Create app component in `src/components/qr/`
4. Add `NavItem` entry to `NAV_ITEMS` in `src/app/page.tsx`
5. Add dynamic import in `src/app/page.tsx`
6. Add case to `AppRouter` function

### How to add a new customize feature
1. Add state fields to `src/lib/customize-store.ts`
2. Add rendering logic to `src/lib/qr-custom-renderer.ts`
3. Add UI controls in `src/components/qr/CustomizeQRApp.tsx`
4. Add to `UNDO_TRACKED_KEYS` if it should be undoable

### How to add a new download format
1. Add format to `downloadFormat` type in relevant store
2. Add download function to `src/lib/qr-generator.ts`
3. Add UI option in relevant `DownloadPanel` component

---

## RESTORE INSTRUCTIONS

If the project needs to be restored to this state:

1. **Git**: The V7 baseline commit is `18022d8`
2. **All engineering fixes** are documented in this file and `memory.md`
3. **Key rules**: No styled-jsx, maintain flex layout chain, use useShallow for Customize stores
4. **File listing**: See `memory.md` Section 4 for complete file structure

---

*End of roadmap.md — Last updated 2025-03-04*
