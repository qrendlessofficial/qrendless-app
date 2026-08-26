# QRForge PRO - Permanent Project Memory

> **LAST UPDATED**: 2025-03-04
> **PURPOSE**: Complete project state documentation. Read this file FIRST when resuming work.
> **CRITICAL**: This file is the source of truth for the project state. Do NOT delete or modify without updating.

---

## 1. PROJECT OVERVIEW

- **Name**: QRForge PRO
- **Type**: Next.js 15 App Router + TypeScript + Zustand + framer-motion
- **Tagline**: "All-in-One QR Toolkit — Free forever, 100% browser-based"
- **Domain**: qrforge.pro
- **Port**: 3000
- **Database**: SQLite via Prisma (minimal schema - User & Post models, not heavily used)

### Core Features
1. **Single QR Generator** — 1469+ QR types across 39 categories
2. **Customize QR** — Premium visual customization (42 dot styles, 40 finder styles, 16 frame styles, 30 templates, gradients, effects, logo overlay, etc.)
3. **Bulk QR** — Generate up to 500 QR codes at once with CSV import, sequential numbering, column merge
4. **Scanner** — Camera + image upload QR scanner with history
5. **Renamer** — Import QR, edit content, regenerate
6. **Decoder** — QR to code (JSON, Python, JS, SVG, HTML, etc.)
7. **Enhancer** — Quality upgrade up to 4K with multiple formats

---

## 2. TECHNOLOGY STACK

| Component | Technology |
|-----------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 + shadcn/ui (New York style) |
| State Management | Zustand 5 |
| Animations | framer-motion 12 |
| QR Generation | `qrcode` npm package |
| QR Scanning | `jsqr` npm package |
| PDF Export | `jspdf` (dynamic import) |
| ZIP Export | `jszip` (for bulk downloads) |
| Drag & Drop | `@dnd-kit/core` + `@dnd-kit/sortable` |
| Compression | `lz-string` (URL state compression) |
| Theme | `next-themes` (light/dark/system) |
| Toast | `sonner` |
| Icons | `lucide-react` |

---

## 3. CRITICAL ARCHITECTURE RULES

### 3.1 styled-jsx MUST NOT BE USED
- It causes HMR runtime errors in this project
- Use CSS classes in `globals.css` instead
- All pulse animations are in globals.css (`.qr-pulse-active`, `.bulk-qr-pulse-active`, `.qr-pulse-active-customize`)

### 3.2 Flex Layout Chain (DO NOT BREAK)
```
h-screen → flex-1 → h-full
```
The root layout in page.tsx uses:
```tsx
<div className="h-screen overflow-hidden flex flex-col bg-background text-foreground">
  <SharedAppHeader />
  <main className="flex-1 min-h-0 flex flex-col">
    <AppRouter />
  </main>
</div>
```
- `<main>` MUST have `flex flex-col` for scrolling to work
- `min-h-0` is critical for flex children to scroll properly
- `overflow-hidden` on root prevents page-level scrolling

### 3.3 StepContent Scrolling Fix
In all 3 QR app components (QRForgeApp, CustomizeQRApp, BulkQRForgeApp), when `step === 'choose-type'`, the `motion.div` wrapper MUST NOT have `flex-1 min-h-0 overflow-y-auto` — these classes constrain the content height and prevent the parent from scrolling. They should only be applied when step is NOT 'choose-type'.

### 3.4 Blink Popup Fix
- DO NOT call `setQRGenerating(true)` from live regeneration hooks (useEffect in preview components)
- This was causing the preview to show a loading spinner (blink) on every settings change
- Only `setQRGenerating(true)` should be called on explicit user actions (form submit, regenerate button)

### 3.5 Performance: Store Subscriptions
- CustomizeQRApp and CustomizeQRPreview MUST use individual selectors or `useShallow`
- DO NOT use `useCustomizeStore()` without selectors — it has 100+ fields and causes re-renders on any change
- Example: `useCustomizeStore(useShallow((s) => ({ dotStyle: s.dotStyle, ... })))`

### 3.6 API Routes
- Use `api` routes instead of server actions
- Backend SDK (`z-ai-web-dev-sdk`) MUST be used in backend only, not client-side

### 3.7 Gateway/Port Rules
- Only port 3000 is exposed externally via Caddy
- For cross-port API requests, use `?XTransformPort={Port}` query parameter
- WebSocket connections: `io("/?XTransformPort={Port}")`
- NEVER use absolute URLs like `http://localhost:3030`

---

## 4. FILE STRUCTURE & KEY FILES

### 4.1 Main Page
- **`src/app/page.tsx`** — Root page (843 lines). Contains:
  - `ThemeToggle` component
  - `MobileNavDrawer` component (Sheet from right side)
  - `SharedAppHeader` component (unified header for all modes)
  - `PageErrorBoundary` class component (resets ALL 3 stores on error)
  - `Home` default export (ThemeProvider + ErrorBoundary + layout)
  - `AppRouter` function (switches between modes)
  - `NAV_ITEMS` configuration array with `mobile` property
  - Dynamic imports for BulkQRForgeApp, CustomizeQRApp, ScannerApp, RenamerApp, DecoderApp, QualityConverterApp
  - `useHasMounted` hook for hydration-safe rendering
  - `haptic()` utility for mobile vibration feedback

### 4.2 Layout
- **`src/app/layout.tsx`** — Root layout with:
  - Geist font family
  - Full SEO metadata (title, description, keywords, OpenGraph, Twitter cards)
  - Schema.org structured data (WebApplication)
  - Favicon links
  - Toaster (sonner) with richColors and bottom-right position

### 4.3 Global Styles
- **`src/app/globals.css`** — Tailwind CSS 4 with:
  - Custom CSS variables for light/dark themes (oklch color space)
  - Custom scrollbar styles for `.overflow-y-auto`
  - `.scrollbar-none` utility for horizontal tab bars
  - Overscroll behavior prevention
  - Reduced motion media query
  - Mobile touch improvements (tap highlight removal, iOS zoom prevention, momentum scrolling)
  - Safe area insets for notch devices
  - `.touch-target` utility (44px minimum)
  - `.bg-checkered` for transparent PNG preview
  - QR pulse animations (3 variants: single, bulk, customize)
  - `.focus-ring` WCAG AA compliant focus indicator
  - `.skeleton-shimmer` loading animation
  - `.download-success-flash` animation
  - Double-tap zoom prevention on mobile

### 4.4 State Stores
| Store | File | Purpose |
|-------|------|---------|
| `useModeStore` | `src/lib/mode-store.ts` | Mode switching (single/bulk/customize/scanner/renamer/decoder/converter) |
| `useQRStore` | `src/lib/qr-store.ts` | Single QR creation state (step, form, result, download settings) |
| `useBulkStore` | `src/lib/bulk-store.ts` | Bulk QR state (rows, CSV import, undo/redo, sequential numbering, column merge) |
| `useCustomizeStore` | `src/lib/customize-store.ts` | Customize QR state (100+ fields: dots, finders, colors, gradients, logo, frame, effects, templates, scannability, export, print, animation) |
| `useScannerStore` | `src/lib/scanner-store.ts` | QR scanner state (camera, upload, results, history) |
| `useRenamerStore` | `src/lib/renamer-store.ts` | QR renamer state (import, edit, regenerate) |
| `useDecoderStore` | `src/lib/decoder-store.ts` | QR decoder state (code format output) |
| `useConverterStore` | `src/lib/converter-store.ts` | Quality converter state (enhancement levels, batch processing) |

### 4.5 Core Libraries
| Library | File | Purpose |
|---------|------|---------|
| `qr-types.ts` | `src/lib/qr-types.ts` | 39 categories, 1469 QR type definitions with form fields and encode functions |
| `qr-generator.ts` | `src/lib/qr-generator.ts` | QR generation, download (PNG/SVG/PDF/EPS/JPG/WebP), clipboard, share, print |
| `qr-custom-renderer.ts` | `src/lib/qr-custom-renderer.ts` | Canvas-based premium renderer (42 dot styles, 40 finder styles, gradients, effects) |
| `qr-validation.ts` | `src/lib/qr-validation.ts` | Form validation for QR types |
| `qr-visual-utils.ts` | `src/lib/qr-visual-utils.ts` | Visual utility functions for QR rendering |
| `qr-store.ts` | `src/lib/qr-store.ts` | See stores above |

### 4.6 Component Files
| Component | File | Purpose |
|-----------|------|---------|
| `QRForgeApp` | `src/components/qr/QRForgeApp.tsx` | Single QR mode (3-step flow: choose-type → enter-data → download) |
| `CustomizeQRApp` | `src/components/qr/CustomizeQRApp.tsx` | Customize mode (15 customization tabs) |
| `BulkQRForgeApp` | `src/components/qr/BulkQRForgeApp.tsx` | Bulk QR mode (3-step flow with batch operations) |
| `ScannerApp` | `src/components/qr/ScannerApp.tsx` | QR scanner (camera + upload) |
| `RenamerApp` | `src/components/qr/RenamerApp.tsx` | QR renamer tool |
| `DecoderApp` | `src/components/qr/DecoderApp.tsx` | QR to code decoder |
| `QualityConverterApp` | `src/components/qr/QualityConverterApp.tsx` | Quality enhancer |
| `QRPreview` | `src/components/qr/QRPreview.tsx` | Single QR preview panel |
| `CustomizeQRPreview` | `src/components/qr/CustomizeQRPreview.tsx` | Customize QR preview (uses useShallow) |
| `BulkQRPreview` | `src/components/qr/BulkQRPreview.tsx` | Bulk QR preview |
| `CategoryGrid` | `src/components/qr/CategoryGrid.tsx` | Category selection grid |
| `CustomizeCategoryGrid` | `src/components/qr/CustomizeCategoryGrid.tsx` | Customize category grid |
| `BulkCategoryGrid` | `src/components/qr/BulkCategoryGrid.tsx` | Bulk category grid |
| `TypeList` | `src/components/qr/TypeList.tsx` | Type selection list for single mode |
| `CustomizeTypeList` | `src/components/qr/CustomizeTypeList.tsx` | Type list for customize mode |
| `BulkTypeList` | `src/components/qr/BulkTypeList.tsx` | Type list for bulk mode |
| `DynamicForm` | `src/components/qr/DynamicForm.tsx` | Dynamic form renderer based on QR type fields |
| `CustomizeDynamicForm` | `src/components/qr/CustomizeDynamicForm.tsx` | Dynamic form for customize mode |
| `DownloadPanel` | `src/components/qr/DownloadPanel.tsx` | Download panel for single mode |
| `CustomizeDownloadPanel` | `src/components/qr/CustomizeDownloadPanel.tsx` | Download panel for customize mode |
| `BulkDownloadPanel` | `src/components/qr/BulkDownloadPanel.tsx` | Download panel for bulk mode |
| `BulkDataEntry` | `src/components/qr/BulkDataEntry.tsx` | Bulk data entry table |
| `QRHistoryPanel` | `src/components/qr/QRHistoryPanel.tsx` | QR generation history |
| `PrintSizeSelector` | `src/components/qr/PrintSizeSelector.tsx` | Print size selection |
| `PremiumHomePage` | `src/components/qr/PremiumHomePage.tsx` | Premium landing page component (exists but may not be active) |

### 4.7 UI Components
Complete shadcn/ui component set in `src/components/ui/` (accordion, alert-dialog, badge, button, card, dialog, dropdown-menu, input, select, sheet, tabs, tooltip, etc.)

### 4.8 Hooks
- `src/hooks/use-mobile.ts` — Mobile detection hook
- `src/hooks/use-toast.ts` — Toast notification hook

### 4.9 API Routes
- `src/app/api/route.ts` — Base API route
- `src/app/api/scan/route.ts` — QR scan API endpoint

---

## 5. NAVIGATION STRUCTURE

### NAV_ITEMS Configuration
```typescript
const NAV_ITEMS: NavItem[] = [
  { mode: 'single', label: 'QR Generator', shortLabel: 'QR', icon: QrCode, mobile: true },
  { mode: 'customize', label: 'Customize', shortLabel: 'Custom', icon: Palette, mobile: true },
  { mode: 'bulk', label: 'Bulk QR', shortLabel: 'Bulk', icon: Layers, mobile: true },
  { mode: 'scanner', label: 'Scanner', shortLabel: 'Scan', icon: ScanLine, mobile: false },
  { mode: 'renamer', label: 'Renamer', shortLabel: 'Rename', icon: Pencil, mobile: false },
  { mode: 'decoder', label: 'Decoder', shortLabel: 'Code', icon: Code2, mobile: false },
  { mode: 'converter', label: 'Enhancer', shortLabel: 'Enhance', icon: Sparkles, mobile: false },
];
```

### Mobile Navigation
- Inline tabs show only `mobile: true` items (single, customize, bulk)
- Hamburger menu (right side) opens Sheet drawer from right
- Drawer shows all tools (primary + secondary separated by divider)

### Desktop Navigation
- Full nav bar with all 7 modes
- Active indicator uses framer-motion `layoutId="nav-active-indicator"`
- Tool mode badges shown next to nav

---

## 6. APP MODE TYPE
```typescript
export type AppMode = 'single' | 'bulk' | 'customize' | 'scanner' | 'renamer' | 'decoder' | 'converter';
```

---

## 7. QR TYPE CATEGORIES (39 categories)

1. Communication (24 types)
2. Social Media (22 types)
3. Payment (25 types)
4. Business & Marketing (28 types)
5. Networking & Identity (25 types)
6. Events & Venues (17 types)
7. Education (25 types)
8. Healthcare & Wellness (25 types)
9. Food & Restaurant (162 types)
10. Smart Packaging & Product (107 types)
11. Government & Public Services (24 types)
12. Real Estate (96 types)
13. Automotive (102 types)
14. Legal & Compliance (22 types)
15. Environment & Sustainability (24 types)
16. Personal & Lifestyle (17 types)
17. Creative & Design (69 types)
18. Security & Verification (22 types)
19. Gaming & Esports (77 types)
20. Travel & Tourism (22 types)
21. E-Commerce (41 types)
22. Calendar & Scheduling (18 types)
23. Office & Productivity (25 types)
24. Brand & Logo (25 types)
25. Music & Audio (17 types)
26. PDF & Documents (25 types)
27. Resume & Career (17 types)
28. AI & Automation (31 types)
29. Marketing & Analytics (86 types)
30. Website & Landing Pages (21 types)
31. Creator & Content Economy (22 types)
32. Finance & Investment (18 types)
33. URL & Website (20 types)
34. Cloud Kitchen & Delivery (30 types)
35. Google Ecosystem (21 types)
36. Microsoft Ecosystem (22 types)
37. Apple Ecosystem (20 types)
38. Productivity App (25 types)
39. Customize QR (50 types)

**Total**: 1469 QR types

---

## 8. CUSTOMIZE QR FEATURES (World-Class)

### Dot Styles (42 options)
square, rounded, circle, diamond, dot, star, cross, heart, hexagon, triangle, leaf, arrow, drop, clover, kite, octagon, pentagon, flower, gear, crystal, wave, pixel, rounded-extra, square-outline, circle-outline, diamond-outline, star-outline, heart-outline, hexagon-outline, star-4, star-6, star-8, asterisk, spiral, pin, crescent, capsule, squircle, teardrop, parallelogram, zigzag, dots-grid

### Finder Styles (40 options)
square, rounded, circle, leaf, dot, diamond, star, cross, heart, hexagon, frame-only, bullseye, eye, shield, corner-cut, inverted, dots-ring, square-ring, octagon, pentagon, square-circle, circle-square, rounded-circle, rounded-square, star-star, dots-square, line-frame, bold-frame, double-ring, crosshair, target, petal, blob, pixel-frame, neon-frame, dashed-frame, arrow-finder, minimal-dots, diamond-ring, hexagon-ring

### Finder Inner Styles (20 options)
square, circle, diamond, rounded, dot, cross, star, heart, hexagon, triangle, leaf, star-4, star-6, squircle, capsule, arrow, shield, octagon, pentagon, crescent

### Frame Styles (16 options — matching qr-code-generator.com)
bottom-frame, bubble-frame, bottom-tooltip, basic-frame, video-frame, letter-frame, script-frame, arrow-frame, shopping-bag, scratch-frame, takeaway-01, gift-frame, coffee-frame, takeaway-02, chef-frame, bottom-header

### Style Templates (30 options)
classic, modern, elegant, playful, corporate, neon, retro, minimal, luxury-gold, dark-mode, pastel-dream, sunset, ocean-deep, forest, candy, cyberpunk, art-deco, vintage, tech-blue, rose-gold, matte, glassmorphism, gradient-pop, monochrome, earth-tone, rainbow, galaxy, marble, wood, watercolor

### Other Premium Features
- Foreground & Background Gradients (5 types: linear, radial, conic, diamond, spiral)
- Background Patterns (10 types: none, dots, lines, grid, diagonal, crosshatch, noise, geometric, wave, radial-burst)
- Logo Overlay (with shape, border, shadow, opacity, padding)
- Shadow Effect (color, blur, offset)
- Glow Effect (color, intensity, spread)
- Emboss & Noise Effects
- Real-time Scannability Score (0-100)
- Environment Simulator (Normal/Sunlight/Dark Room)
- Advanced Export (1x-10x scale, DPI, transparent BG, anti-alias)
- Print Specifications (bleed, crop marks, safe zone, CMYK, white ink)
- Animated GIF Export (gradient rotation, glow pulse, logo bounce)
- Undo/Redo System (30 history entries)
- Smart Palette from Logo
- Copy/Paste Style
- Keyboard Shortcuts
- Zoom Level for Preview

---

## 9. BULK QR FEATURES

- Up to 500 rows per batch
- CSV import with RFC 4180 parsing
- Smart CSV column picker with mapping
- Sequential numbering (prefix, start, step, field)
- Column merge (combine fields with separator)
- Undo/Redo (30 snapshots)
- Mixed QR types in one batch
- Filename from CSV column
- Row selection for bulk actions (select all, delete selected)
- Drag & drop row reordering
- PDF layout options (single/grid)
- Batch download as ZIP

---

## 10. DOWNLOAD FORMATS

| Format | Extension | Description |
|--------|-----------|-------------|
| PNG | .png | Standard raster (default 512px) |
| SVG | .svg | Vector format |
| PDF | .pdf | Print-ready with jsPDF |
| EPS | .eps | Professional print (PostScript) |
| JPG | .jpg | Social media / WhatsApp |
| WebP | .webp | Modern web format |
| PNG Transparent | .png | No background |

---

## 11. ERROR BOUNDARY

The `PageErrorBoundary` in page.tsx resets ALL 3 stores on "Start Over":
```typescript
useQRStore.getState().resetAll();
useBulkStore.getState().resetAll();
useCustomizeStore.getState().resetAll();
useModeStore.getState().setMode('single');
```

---

## 12. PENDING TASKS (from last session)

1. **Create a fresh new main home page** — Premium, fully optimized, high quality landing page. Only update the home page, don't change or remove anything else. This was the last requested task before the session ended.

---

## 13. KNOWN ISSUES / FIXES APPLIED

| Issue | Fix | Date |
|-------|-----|------|
| Page scrolling broken | Added `flex flex-col` to `<main>` | 2025-03-03 |
| Page scrolling broken (2nd time) | Removed `flex-1 min-h-0 overflow-y-auto` from StepContent when step is 'choose-type' | 2025-03-03 |
| Blink popup on settings changes | Removed `setQRGenerating(true)` from live regen hooks | 2025-03-03 |
| Error boundary only reset QR store | Now resets all 3 stores | 2025-03-03 |
| Performance: CustomizeQRApp re-renders | Used `useShallow` selector | 2025-03-03 |
| styled-jsx HMR errors | Moved all CSS to globals.css | 2025-03-03 |
| Missing overscroll-contain | Added to Customize/Bulk steps | 2025-03-03 |
| Customize preview overflow | Changed overflow-hidden to overflow-y-auto | 2025-03-03 |
| Session persistence debounce | Added 300ms debounce | 2025-03-03 |
| Duplicate gradient in CustomizeQRPreview | Removed | 2025-03-03 |
| Dead code (handleImageLoad) | Removed no-op from all 3 previews | 2025-03-03 |
| Dead code (ValidationResult import) | Removed unused import | 2025-03-03 |

---

## 14. PACKAGE DEPENDENCIES (Key)

### Production
- next: ^16.1.1
- react: ^19.0.0
- zustand: ^5.0.6
- framer-motion: ^12.23.2
- qrcode: ^1.5.4
- jsqr: ^1.4.0
- jspdf: ^4.2.1
- jszip: ^3.10.1
- lucide-react: ^0.525.0
- next-themes: ^0.4.6
- sonner: ^2.0.6
- lz-string: ^1.5.0
- sharp: ^0.34.3
- @dnd-kit/core: ^6.3.1
- @dnd-kit/sortable: ^10.0.0
- tailwind-merge: ^3.3.1
- zod: ^4.0.2

### Dev
- tailwindcss: ^4
- tw-animate-css: ^1.3.5
- typescript: ^5
- eslint: ^9
- eslint-config-next: ^16.1.1

---

## 15. DEV COMMANDS

```bash
bun run dev        # Start dev server (port 3000, logs to dev.log)
bun run lint       # Run ESLint
bun run db:push    # Push Prisma schema to database
bun run db:generate # Generate Prisma client
```

---

## 16. PROJECT BRAND

- **Logo**: Indigo gradient square with white QrCode icon
- **Brand Name**: QRForge PRO
- **Brand Colors**: Primary = oklch(0.55 0.22 265) (indigo)
- **Security Badge**: "100% Browser-Based · Zero Server Data"
