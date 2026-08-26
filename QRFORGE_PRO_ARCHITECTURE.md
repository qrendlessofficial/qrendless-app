# QRForge PRO — Complete A-to-Z Code Architecture Document
## Permanent Save · Version 1.0 · June 2025

---

## 📋 Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [File Structure](#3-file-structure)
4. [Architecture Overview](#4-architecture-overview)
5. [Configuration Files](#5-configuration-files)
6. [Core App Files](#6-core-app-files)
7. [State Management (Lib)](#7-state-management-lib)
8. [QR Generator Category — Complete Code](#8-qr-generator-category--complete-code)
9. [Bulk QR Category](#9-bulk-qr-category)
10. [Customize QR Category](#10-customize-qr-category)
11. [Scanner Category](#11-scanner-category)
12. [Enhancer Category](#12-enhancer-category)
13. [Decoder Category](#13-decoder-category)
14. [Password Protect Category](#14-password-protect-category)
15. [Shared Components](#15-shared-components)
16. [API Routes](#16-api-routes)
17. [Workers](#17-workers)
18. [Key Algorithms & Patterns](#18-key-algorithms--patterns)
19. [Restore Instructions](#19-restore-instructions)

---

## 1. Project Overview

**QRForge PRO** is a comprehensive, free, browser-based QR code toolkit with 7 tools:

| Tool | Mode | Description |
|------|------|-------------|
| QR Generator | `single` | 1,469+ QR types across 39 categories |
| Bulk QR | `bulk` | Batch generate hundreds of QR codes |
| Customize | `customize` | Premium styling (42 dot styles, 40 finder styles, 25 frames) |
| Scanner | `scanner` | Camera & image QR scanning |
| Enhancer | `converter` | QR code quality upscaling |
| Decoder | `decoder` | Decode QR to raw data |
| Password Protect | `protect` | AES-256-GCM encrypted QR codes |

**Key Principles:**
- 100% client-side processing — zero server data uploads
- All QR generation happens in the browser
- localStorage for history, preferences, recent types
- Lazy-loaded 1,469-type dataset to optimize initial load
- LRU image cache for logo compositing performance
- Cross-highlighting between SIZE_PRESETS and PRINT_PRESETS
- 44px minimum touch targets for mobile usability

---

## 2. Tech Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| Next.js | 16 | App Router framework |
| React | 19 | UI library |
| TypeScript | 5 | Type safety |
| Tailwind CSS | 4 | Styling |
| shadcn/ui | New York | Component library |
| Zustand | 5 | State management |
| Framer Motion | 12 | Animations |
| qrcode | 1.5.4 | QR code generation |
| jspdf | 4.2.1 | PDF export |
| jszip | 3.10.1 | ZIP export |
| jsqr | 1.4.0 | QR decoding |
| sharp | 0.34.3 | Server-side image processing |
| sonner | 2.0.6 | Toast notifications |
| lucide-react | 0.525 | Icons |
| LZ-String | 1.5.0 | URL state compression |
| next-themes | 0.4.6 | Dark/light mode |
| Prisma | 6.11 | ORM (SQLite) |

---

## 3. File Structure

```
src/
├── app/
│   ├── page.tsx              ← Main app (header, nav, tool router)
│   ├── layout.tsx            ← Root layout with SEO metadata
│   ├── globals.css           ← Global styles, animations, custom scrollbars
│   └── api/
│       ├── route.ts          ← API root endpoint
│       └── scan/route.ts     ← QR scanner API (sharp + jsQR)
├── lib/
│   ├── mode-store.ts         ← App mode switching (Zustand)
│   ├── qr-store.ts           ← Single QR generator state
│   ├── qr-categories.ts      ← 39 categories (lightweight, no QR_TYPES)
│   ├── qr-types.ts           ← 1,469 QR type definitions (lazy-loaded)
│   ├── qr-generator.ts       ← QR generation & export (PNG/SVG/PDF/EPS/JPG/WebP)
│   ├── qr-visual-utils.ts    ← Visual scaling, mm↔px, print presets
│   ├── qr-validation.ts      ← QR content capacity validation
│   ├── qr-custom-renderer.ts ← Premium canvas-based QR renderer
│   ├── qr-library-renderer.ts← qr-code-styling library wrapper
│   ├── qr-frame-templates.ts ← SVG frame template system (25 templates)
│   ├── qr-crypto.ts          ← AES-256-GCM encryption/decryption
│   ├── customize-store.ts    ← Customize mode state (895 lines)
│   ├── bulk-store.ts         ← Bulk QR state
│   ├── converter-store.ts    ← Enhancer state
│   ├── decoder-store.ts      ← Decoder state
│   ├── scanner-store.ts      ← Scanner state
│   ├── renamer-store.ts      ← Renamer state
│   ├── qr-protect-store.ts   ← Password protect state
│   ├── password-utils.ts     ← Password generation & strength
│   ├── enhance-utils.ts      ← QR enhancement utilities
│   ├── frame-geometry.ts     ← Frame geometry calculations
│   ├── worker-pool.ts        ← Web Worker pool manager
│   ├── db.ts                 ← Prisma client singleton
│   └── utils.ts              ← cn() utility
├── components/
│   ├── qr/
│   │   ├── QRForgeApp.tsx          ← Main QR Generator app shell
│   │   ├── DownloadPanel.tsx        ← Download panel (size/quality/format/logo)
│   │   ├── QRPreview.tsx            ← QR preview with logo compositing
│   │   ├── CategoryGrid.tsx         ← Category selection grid
│   │   ├── SingleCategoryGrid.tsx   ← Single category grid (for QRForgeApp)
│   │   ├── TypeList.tsx             ← Type list for selected category
│   │   ├── DynamicForm.tsx          ← Dynamic form for QR data entry
│   │   ├── PrintSizeSelector.tsx    ← Print size selector component
│   │   ├── QRGeneratorLandingPage.tsx ← QR Generator landing + SEO content
│   │   ├── PremiumHomePage.tsx      ← Home page with hero/features
│   │   ├── CreationHub.tsx          ← Category browsing hub
│   │   ├── QRHistoryPanel.tsx       ← QR history (localStorage)
│   │   ├── AdSenseFooter.tsx        ← Footer with legal links
│   │   ├── LegalPageDialog.tsx      ← Legal page dialog overlays
│   │   ├── BulkQRForgeApp.tsx       ← Bulk QR main app
│   │   ├── BulkQRPreview.tsx        ← Bulk QR preview
│   │   ├── BulkDataEntry.tsx        ← Bulk data entry
│   │   ├── BulkTypeList.tsx         ← Bulk type list
│   │   ├── BulkCategoryGrid.tsx     ← Bulk category grid
│   │   ├── BulkDownloadPanel.tsx    ← Bulk download panel
│   │   ├── BulkQRLandingPage.tsx    ← Bulk QR landing page
│   │   ├── BulkScanner.tsx          ← Bulk scanner
│   │   ├── CustomizeQRApp.tsx       ← Customize QR main app
│   │   ├── CustomizeQRPreview.tsx   ← Customize preview
│   │   ├── CustomizeDynamicForm.tsx  ← Customize dynamic form
│   │   ├── CustomizeTypeList.tsx    ← Customize type list
│   │   ├── CustomizeCategoryGrid.tsx ← Customize category grid
│   │   ├── CustomizeDownloadPanel.tsx ← Customize download panel
│   │   ├── ScannerApp.tsx           ← Scanner main app
│   │   ├── ScannerEnhanced.tsx      ← Enhanced scanner
│   │   ├── ScannerLandingPage.tsx   ← Scanner landing page
│   │   ├── ScannerAdSection.tsx     ← Scanner ad section
│   │   ├── QualityConverterApp.tsx  ← Enhancer main app
│   │   ├── DecoderApp.tsx           ← Decoder main app
│   │   ├── DecoderEnhanced.tsx      ← Enhanced decoder
│   │   └── RenamerApp.tsx           ← Renamer app
│   ├── qr-protect/
│   │   ├── QRProtectApp.tsx         ← Password protect main app
│   │   ├── EncryptPanel.tsx         ← Encryption panel
│   │   ├── DecryptPanel.tsx         ← Decryption panel
│   │   ├── BulkEncryptPanel.tsx     ← Bulk encryption
│   │   ├── QRPreviewPanel.tsx       ← QR preview for protect
│   │   ├── PasswordGenerator.tsx    ← Password generator
│   │   └── QRCustomizationPanel.tsx ← Customization for protect
│   ├── shared/
│   │   └── PremiumFooter.tsx        ← AdSense-compliant footer
│   └── ui/                          ← shadcn/ui components (50+ files)
├── hooks/
│   ├── use-mobile.ts         ← Mobile detection hook
│   └── use-toast.ts          ← Toast notifications hook
└── workers/
    ├── enhance-worker.ts     ← QR enhancement web worker
    ├── zxing-worker.ts       ← ZXing barcode reader worker
    └── decode-worker.ts      ← QR decode worker
```

---

## 4. Architecture Overview

### Data Flow

```
User → AppHeader (nav) → ToolContentRouter → [Tool Component]
                                                   ↓
                                          [Zustand Store] ←→ [QR Types]
                                                   ↓
                                          [DynamicForm] → encodeData()
                                                   ↓
                                          [QRPreview] ←→ [Logo Cache]
                                                   ↓
                                          [DownloadPanel] → [qr-generator.ts]
                                                   ↓
                                          [Export: PNG/SVG/PDF/EPS/JPG/WebP]
```

### State Architecture

```
mode-store.ts (AppMode: home|single|bulk|customize|scanner|converter|decoder|protect|renamer)
    ↓
qr-store.ts (Single QR: step, category, type, formData, download settings, logo, colors)
bulk-store.ts (Bulk QR: entries, batch settings, grid layout)
customize-store.ts (Customize: dot/fnder/frame styles, effects, templates, undo/redo)
scanner-store.ts (Scanner: camera, results)
converter-store.ts (Enhancer: image, quality settings)
decoder-store.ts (Decoder: input, results)
qr-protect-store.ts (Protect: password, encryption state)
renamer-store.ts (Renamer: file list, naming rules)
```

### Component Hierarchy (QR Generator)

```
QRForgeApp
├── CategoryGrid / SingleCategoryGrid  (step: choose-type)
├── TypeList                            (step: choose-type, category selected)
├── DynamicForm                         (step: enter-data)
├── QRPreview                           (step: enter-data / download)
└── DownloadPanel                       (step: download)
    ├── PrintSizeSelector
    ├── SIZE_PRESETS (6): S(256), M★(512), L(1024), XL(1536), 2K(2048), 4K(3840)
    ├── PRINT_PRESETS (10): GPay(20mm), Card(25mm), Badge(35mm), Sticker(51mm)...
    ├── Quality (ECC: L/M/Q/H + recommendECC)
    ├── Colors (foreground/background)
    ├── Logo (upload, size, padding, bg color)
    └── Format (PNG/SVG/PDF/EPS/JPG/WebP/Transparent PNG)
```

---

## 5. Configuration Files

### package.json
- **Framework**: Next.js 16.1.1
- **Key Dependencies**: qrcode, jspdf, jszip, jsqr, sharp, zustand, framer-motion, lz-string
- **Scripts**: dev (port 3000), build, lint, db:push, db:generate

### next.config.ts
- `output: "standalone"` for production
- `typescript.ignoreBuildErrors: true` (qr-types.ts exceeds Babel 500KB limit)
- `reactStrictMode: true`
- `allowedDevOrigins` for sandbox preview

### tailwind.config.ts
- Dark mode: `class`
- Custom color system using CSS variables (hsl)
- shadcn/ui border radius variables

### components.json
- Style: `new-york`
- RSC: `true`
- Icon library: `lucide`

---

## 6. Core App Files

### src/app/page.tsx
**Main application shell with:**
- `ThemeProvider` (next-themes, class-based dark mode)
- `AppHeader` — Brand logo, desktop nav (7 tool pills), mobile Sheet menu, theme toggle
- `ToolContentRouter` — Routes to correct tool based on `useModeStore`
- Home mode → `PremiumHomePage` (scrollable)
- Single mode → `QRGeneratorLandingPage` (scrollable)
- Scanner mode → `ScannerApp` (scrollable)
- Other tools → fixed-height flex container

### src/app/layout.tsx
**Root layout with:**
- Geist font (sans + mono)
- Comprehensive SEO metadata (Open Graph, Twitter, JSON-LD Schema)
- Favicon links (ico + svg)
- PWA manifest
- `<Toaster>` from sonner

### src/app/globals.css
**Global styles including:**
- Tailwind CSS 4 with custom theme variables
- Light/dark mode color tokens (oklch)
- Custom scrollbar styling
- Mobile optimizations (no tap highlight, 16px font-size inputs)
- Safe area insets for notch devices
- Animation keyframes: qrPulse, bulkQrPulse, successFlash, encryptPulse, decryptPulse, shieldShimmer, skeletonShimmer
- `.bg-checkered` for transparent PNG preview
- `.focus-ring` for WCAG AA focus indicator
- `prefers-reduced-motion: reduce` — disables all animations

---

## 7. State Management (Lib)

### mode-store.ts
```typescript
type AppMode = 'home' | 'single' | 'bulk' | 'customize' | 'scanner' | 'renamer' | 'decoder' | 'converter' | 'protect';
// Simple Zustand store: { mode, setMode }
```

### qr-store.ts — Single QR Generator Store
**Complete state interface:**
- `step`: 'choose-type' | 'enter-data' | 'download'
- `selectedCategoryId`: number | null
- `selectedTypeId`: number | null
- `formData`: Record<string, string>
- QR result: `qrDataUrl`, `qrSvgString`, `qrGenerated`, `qrGenerating`, `qrGenerationTime`, `qrVersion`, `qrModuleCount`, `qrDataLength`
- Download: `downloadFormat` (png|svg|pdf|eps|jpg|webp|png-transparent), `downloadSize` (default 512), `errorCorrectionLevel` (L|M|Q|H), `filename`, `includeDate`
- `showCategoryGrid`: boolean
- `searchQuery`: string
- `encodedContent`: string
- Colors: `foregroundColor` (#000000), `backgroundColor` (#ffffff)
- `showSizeEditor`: boolean
- Logo: `logoDataUrl`, `logoSize` (10-35%), `logoPadding` (5-50%), `logoBgColor`
- `resetAll()`, `goBack()` — smart navigation

### qr-visual-utils.ts — Shared Visual Scaling
**Key constants:**
- `SIZE_MIN = 64`, `SIZE_MAX = 3840`
- `SIZE_STEPS`: [64, 128, 192, 256, 384, 512, 768, 1024, 1536, 2048, 2560, 3072, 3840]

**Key functions:**
- `mmToPx(mm)` = `Math.round((mm / 25.4) * 300)` — 300 DPI
- `pxToMm(px)` = `Math.round((px / 300) * 25.4)`
- `recommendECC(qrSizePx)`: <25mm→H, <50mm→Q, <100mm→M, else→L
- `calculateScanDistance(qrSizePx)` — estimates readable distance
- `downloadSizeToVisualFraction(size)` — piecewise-linear interpolation for preview sizing
- `visualFractionToDownloadSize(fraction)` — inverse for drag-to-resize
- `mmToBoxPercent(mm)` — logarithmic scaling for print-medium preview (10mm→25%, 1000mm→92%)
- `boxPercentToMm(percent)` — inverse
- `mmToBoxPercentMobile(mm)` — mobile-optimized wider range (40%-85%)
- `getPrintSizeCategory(mm)` — emoji + label (Mini/Small/Medium/Large/Poster/Display/Banner)
- `getSizeLabel(size)` — S/M/L/XL/2K/4K
- `getNextSizeUp(current)`, `getNextSizeDown(current)`

### qr-categories.ts — Lightweight Category Definitions
**39 Categories** (ids 1-39), each with: id, name, icon, description, typeCount, color, active

**Helper functions:**
- `buildUrl(base, params)` — URL builder with filtering
- `escapeVCard(s)` — VCard special character escaping
- `isCategoryActive(categoryId)` — checks `active` flag
- `getActiveCategories()` — returns only active categories

### qr-types.ts — 1,469 QR Type Definitions (Lazy-Loaded)
**Architecture:**
- Re-exports everything from `qr-categories.ts` for backward compatibility
- `_QR_TYPES` is `null` until `getQRTypes()` is called — lazy initialization
- Each type has: id, name, description, icon, categoryId, formFields[], encodeData(), popular?, filenamePrefix, subcategory?

**Key helper functions:**
- `getTypeById(id)` — find type by ID
- `getTypesByCategory(categoryId)` — filter types by category
- `searchTypes(query)` — fuzzy search across name, description, icon
- `getActivePopularTypes()` — popular types in active categories
- `getCategoryTypeCount(categoryId)` — count types in a category

### qr-generator.ts — QR Generation & Export
**Core generation:**
- `generateQR(data, options)` → `QRGenerationResult` (dataUrl, svgString, matrix, version, moduleCount)
- `sanitizeFilename(filename)` — alphanumeric + hyphens only
- `stripAlphaFromHex(color)` — ensures 6-char hex for QR renderers

**Export functions:**
- `downloadPNG(dataUrl, filename, size)` — resize and download PNG
- `downloadSVG(svgString, filename)` — download SVG file
- `downloadPDF(dataUrl, filename, size)` — jsPDF export
- `downloadEPS(matrix, filename, size, colors)` — PostScript EPS export
- `downloadJPG(dataUrl, filename, size, quality)` — JPEG export
- `downloadWebP(dataUrl, filename, size, quality)` — WebP export
- `downloadTransparentPNG(dataUrl, filename, size)` — transparent background

**Clipboard functions:**
- `copyToClipboard(dataUrl)` — copy QR image to clipboard
- `copyRawData(content)` — copy encoded content
- `copySVGCode(svgString)` — copy SVG markup
- `copyBase64(dataUrl)` — copy base64 string
- `copyEmbedCode(dataUrl)` — copy HTML embed code

**Other:**
- `shareQR(dataUrl)` — Web Share API
- `printQR(dataUrl)` — open print dialog
- `makeBackgroundTransparent(dataUrl)` — remove white background

### qr-validation.ts
- `validateQRContent(encodedContent, qrDataUrl, qrGenerated, eccLevel)` → 'valid' | 'near-capacity' | 'invalid'
- Capacity limits: L=2953, M=2331, Q=1663, H=1273 bytes
- Near-capacity = >70% of limit

---

## 8. QR Generator Category — Complete Code

This section covers ALL files specific to the QR Generator (`single` mode).

### DownloadPanel.tsx — The Heart of Download Configuration

**Section order:** Size → Quality → Colors → Logo → Format → 📥 Download → Quick Actions → Metadata → Transfer

**SIZE_PRESETS (6):**
| Label | Value | Description |
|-------|-------|-------------|
| S | 256px | Small |
| M★ | 512px | Medium (default, recommended) |
| L | 1024px | Large |
| XL | 1536px | Extra Large |
| 2K | 2048px | Full HD |
| 4K | 3840px | Ultra HD |

**PRINT_PRESETS (10):**
| Name | mm | Emoji | Use Case |
|------|-----|-------|----------|
| GPay | 20mm | 💳 | Google Pay QR |
| Card | 25mm | 💳 | Business Card |
| Badge | 35mm | 🎖️ | ID Badge |
| Sticker | 51mm | 🏷️ | Product Sticker |
| Phone | 70mm | 📱 | Phone Screen |
| Post | 105mm | 📬 | A6 Postcard |
| Flyer | 148mm | 📄 | A5 Flyer |
| Tee | 152mm | 👕 | T-Shirt |
| Door | 200mm | 🚪 | Door Sign |
| A4 | 210mm | 🖼️ | A4 Poster |

**Cross-highlighting:** When a SIZE_PRESET is selected, the closest PRINT_PRESET is auto-highlighted, and vice versa. Uses `mmToPx()` / `pxToMm()` to find the nearest match.

**Logo compositing features:**
- Upload custom logo (base64 dataUrl)
- Logo size slider (10-35% of QR)
- Logo padding slider (5-50%)
- Logo background color picker

**Download formats:** PNG, SVG, PDF, EPS, JPG, WebP, Transparent PNG

**Quick Actions:** Copy to Clipboard, Copy Raw Data, Copy SVG Code, Copy Base64, Copy Embed Code, Share, Print

**Metadata display:** QR Version, Module Count, Data Length, Generation Time

**Transfer:** Download as ZIP (QR + metadata JSON)

### QRPreview.tsx — QR Code Preview with Logo Compositing

**Logo compositing system:**
- `imageCache` — LRU Map<string, HTMLImageElement> (max 10 entries)
- `getCachedImage(src)` — cached Image element loading
- `compositeLogoWithQR(qrDataUrl, logoDataUrl, logoSize, logoPadding, logoBgColor)` — Canvas compositing
- 50ms debounce on logo parameter changes
- `compositeKey` — lightweight hash of all compositing parameters for cache invalidation

**Preview features:**
- Visual scaling based on `downloadSizeToVisualPercent()`
- Drag-to-resize support
- Size label badge (S/M/L/XL/2K/4K)
- Scan distance estimate
- Print size category indicator
- QR validity status (valid/near-capacity/invalid)

### QRForgeApp.tsx — Main QR Generator Shell

**Flow:**
1. `choose-type` step → CategoryGrid / SingleCategoryGrid → TypeList
2. `enter-data` step → DynamicForm + QRPreview
3. `download` step → DownloadPanel + QRPreview

**Features:**
- Error boundary with fallback UI
- Haptic feedback on mobile
- Lazy-loaded TypeList (dynamic import)
- AnimatePresence transitions between steps
- Keyboard shortcut support
- QR generation with `generateQR()` from qr-generator.ts

### CategoryGrid.tsx — Category Selection
- 39 categories in responsive grid (2/3/4/5 cols)
- Search bar with debounced filtering
- Popular Types horizontal scroll
- Recently Used from localStorage
- Active/Coming Soon badges
- Framer Motion stagger animations

### SingleCategoryGrid.tsx — Same as CategoryGrid but for QRForgeApp
- Uses `getCategoryTypeCount()` for live type counts
- Integrated with QRForgeApp's layout

### TypeList.tsx — Type List for Selected Category
- Types grouped by `subcategory` when present
- Search across all types
- Back to categories navigation
- Coming Soon panel for inactive categories
- Save to recently used (localStorage)

### DynamicForm.tsx — Dynamic Form Generation
- Generates form fields from `QRType.formFields[]`
- Supported field types: text, email, url, tel, textarea, number, select, checkbox, date, time, file, password, color, range
- Real-time validation
- Live QR preview generation on field changes
- Collapsible advanced sections
- "Generate QR" button with loading state
- "Clear" and "Back" actions

### PrintSizeSelector.tsx — Print Size Selector
- Zoom +/− buttons
- Direct pixel input with validation
- Continuous slider (64-4096px range)
- Quick size pills (S/M/L/XL/2K/4K)
- Print size presets grid (2x5)
- Smart status bar (scan distance, ECC recommendation, Fix ECC button)
- Accent color support (indigo for single, emerald for customize)

### QRGeneratorLandingPage.tsx — SEO Landing Page
- Embeds QRForgeApp
- Below the fold: Features, How It Works, Categories, FAQ, Testimonials
- SEO-optimized content sections
- Sticky footer with AdSenseFooter

### QRHistoryPanel.tsx — QR Code History
- Sheet-based slide-out panel
- localStorage persistence (`qrforge-history`)
- Restore previous QR to editor
- Download, copy, delete actions
- Confirm before clear all
- Relative time formatting (Just now, 5m ago, 2h ago, 3d ago)

### CreationHub.tsx — Category Browsing Hub
- Search with debounce
- Quick Tools grid (6 tool cards)
- Popular Types pills
- All Categories grid
- AnimatePresence transitions

---

## 9. Bulk QR Category

**Files:** BulkQRForgeApp.tsx, BulkQRPreview.tsx, BulkDataEntry.tsx, BulkTypeList.tsx, BulkCategoryGrid.tsx, BulkDownloadPanel.tsx, BulkQRLandingPage.tsx, BulkScanner.tsx

**Store:** bulk-store.ts

**Features:**
- Batch QR generation from CSV, manual entry, or UTM sequencer
- Grid PDF layout (3x3, 4x4, 5x5)
- Custom text labels under each QR
- Smart ZIP naming with date and count
- Repeat ×N for identical QRs
- Enterprise error reports

---

## 10. Customize QR Category

**Files:** CustomizeQRApp.tsx, CustomizeQRPreview.tsx, CustomizeDynamicForm.tsx, CustomizeTypeList.tsx, CustomizeCategoryGrid.tsx, CustomizeDownloadPanel.tsx

**Store:** customize-store.ts (895 lines)

**Features:**
- 42 Dot Styles (square, rounded, circle, diamond, star, heart, etc.)
- 40 Finder/Eye Styles
- 20 Finder Inner Styles
- 5 Gradient Types (linear, radial, conic, diamond, spiral)
- 25 Premium SVG Frame Styles
- 30+ Style Templates (classic, modern, elegant, neon, cyberpunk, etc.)
- 6 Logo Background Shapes
- 10 Background Patterns
- 10 Effect Types (shadow, glow, emboss, glitch, etc.)
- Undo/Redo history system
- Scannability score
- Environment simulator (Normal/Sunlight/Dark Room)
- Advanced export (DPI, Scale 1x-10x, Transparent BG, Anti-alias)
- Print specifications (Bleed/Trim, CMYK, Safe Zone)
- URL state compression (LZ-String)
- Keyboard shortcuts

---

## 11. Scanner Category

**Files:** ScannerApp.tsx, ScannerEnhanced.tsx, ScannerLandingPage.tsx, ScannerAdSection.tsx

**Store:** scanner-store.ts

**Features:**
- Camera-based QR scanning (MediaDevices API)
- Image upload scanning
- Real-time scan feedback
- Scan history
- ZXing web worker for barcode support

---

## 12. Enhancer Category

**Files:** QualityConverterApp.tsx

**Store:** converter-store.ts

**Features:**
- Upscale QR codes to 4K/8K
- Fix blurry QR codes
- Increase error correction level
- Web Worker-based processing
- Sharp integration for server-side processing

---

## 13. Decoder Category

**Files:** DecoderApp.tsx, DecoderEnhanced.tsx

**Store:** decoder-store.ts

**Features:**
- Decode QR from image upload
- Camera-based decoding
- Raw data extraction
- Content type detection (URL, email, phone, WiFi, vCard)

---

## 14. Password Protect Category

**Files:** QRProtectApp.tsx, EncryptPanel.tsx, DecryptPanel.tsx, BulkEncryptPanel.tsx, QRPreviewPanel.tsx, PasswordGenerator.tsx, QRCustomizationPanel.tsx

**Store:** qr-protect-store.ts

**Crypto:** qr-crypto.ts (AES-256-GCM via Web Crypto API)

**Features:**
- AES-256-GCM encryption
- Password strength meter
- Password generator (customizable length, charset)
- Bulk encryption
- Decryption with password verification
- QR customization (colors, size) for encrypted QRs
- Shield shimmer animation for security badges

---

## 15. Shared Components

### PremiumFooter.tsx — AdSense-Compliant Footer
- 5-column layout: Brand, Tools, Features, Legal
- Legal dialogs: Privacy Policy, Terms of Service, Cookie Policy, Disclaimer
- Trust badges: Zero-Upload, Client-Side, Works Offline
- Copyright notice with dynamic year

### AdSenseFooter.tsx — Enhanced Footer
- 4-column layout: Products, QR Categories, Legal, Resources
- LegalPageDialog integration (Privacy, Terms, Disclaimer, DMCA, About, Contact)
- Category quick links
- Full-screen legal page overlays

### LegalPageDialog.tsx — Legal Page System
- Full-screen overlay for legal pages
- AnimatePresence transitions
- Content: Privacy Policy, Terms of Service, About Us, Contact, Disclaimer, DMCA
- ScrollArea with formatted legal text

---

## 16. API Routes

### /api/route.ts
Simple GET endpoint returning API metadata.

### /api/scan/route.ts
**POST endpoint for QR code scanning:**
- Accepts: JSON (base64 image) or multipart/form-data
- Size limit: 10MB
- Uses Sharp for image processing (resize to max 2048px, ensureAlpha)
- Uses jsQR with `inversionAttempts: 'attemptBoth'`
- Returns: decoded content, type (url/email/phone/wifi/vcard/sms/geo/text), location corners
- Security: sanitized error messages, no internal details leaked

---

## 17. Workers

### enhance-worker.ts
Web Worker for QR code enhancement/upscaling operations.

### zxing-worker.ts
Web Worker for ZXing barcode reading (multi-format barcode support).

### decode-worker.ts
Web Worker for QR code decoding operations.

All workers managed by `worker-pool.ts` — configurable pool size, task queue, idle timeout.

---

## 18. Key Algorithms & Patterns

### Logo Compositing (LRU Cache + Debounce)
```
1. User uploads logo → logoDataUrl stored in qr-store
2. QRPreview detects change → 50ms debounce
3. compositeLogoWithQR():
   a. Load QR image via getCachedImage() (LRU cache, max 10)
   b. Load logo image via getCachedImage() (LRU cache, max 10)
   c. Promise.all for parallel loading
   d. Draw QR on offscreen canvas
   e. Calculate logo dimensions (logoSize% of QR, with padding)
   f. Draw logo background (logoBgColor, with padding)
   g. Draw logo centered on QR
   h. Return composite dataUrl
4. compositeKey = hash(qrDataUrl + logoDataUrl + logoSize + logoPadding + logoBgColor)
   → Used for cache invalidation
```

### Cross-Highlighting (SIZE_PRESETS ↔ PRINT_PRESETS)
```
When SIZE_PRESET selected:
  1. Get downloadSize (e.g., 512px for M)
  2. Convert to mm: pxToMm(512) ≈ 43mm
  3. Find closest PRINT_PRESET by mm value
  4. Highlight that PRINT_PRESET

When PRINT_PRESET selected:
  1. Get mm value (e.g., 25mm for Card)
  2. Convert to px: mmToPx(25) = 295px
  3. Set downloadSize = 295
  4. Find closest SIZE_PRESET
  5. Highlight that SIZE_PRESET
```

### recommendECC Algorithm
```
mmSize = pxToMm(downloadSize)
if mmSize < 25mm → ECC H (High) — tiny QRs need max error correction
if mmSize < 50mm → ECC Q (Quartile) — small QRs
if mmSize < 100mm → ECC M (Medium) — medium QRs
else → ECC L (Low) — large QRs can afford lower ECC
```

### Visual Scaling (Piecewise Linear Interpolation)
```
Anchor points:
  64px → 18%   (minimum)
  256px → 25%  (S preset)
  512px → 35%  (M preset)
  1024px → 48% (L preset)
  1536px → 60% (XL preset)
  2048px → 74% (2K preset)
  3840px → 92% (4K maximum)

Between anchors: linear interpolation
Custom sizes: smoothly interpolated
```

### Print-Medium Box Scaling (Logarithmic)
```
Logarithmic mapping: 10mm-1000mm → 25%-92% of container
Why log? Small print sizes (25-70mm) need CLEAR visual differences
Linear would compress small sizes into a tiny range

Mobile variant: 40%-85% range for narrower screens
```

---

## 19. Restore Instructions

### From Backup Directory
```bash
cd /home/z/my-project
chmod +x QRFORGE_PRO_BACKUP/restore.sh
./QRFORGE_PRO_BACKUP/restore.sh
bun install
bun run db:push
bun run dev
```

### From This Document
1. Create the project structure as shown in Section 3
2. Copy each file's code from the backup directory `QRFORGE_PRO_BACKUP/`
3. Run `bun install`, `bun run db:push`, `bun run dev`

### Backup Location
All 86 source files are permanently saved in:
```
/home/z/my-project/QRFORGE_PRO_BACKUP/
```

---

## File Inventory (86 files)

| # | Path | Lines | Category |
|---|------|-------|----------|
| 1 | config/package.json | 106 | Configuration |
| 2 | config/next.config.ts | 18 | Configuration |
| 3 | config/tsconfig.json | 42 | Configuration |
| 4 | config/tailwind.config.ts | 64 | Configuration |
| 5 | config/components.json | 21 | Configuration |
| 6 | prisma/schema.prisma | 32 | Database |
| 7 | app/page.tsx | 343 | Core App |
| 8 | app/layout.tsx | 215 | Core App |
| 9 | app/globals.css | 332 | Core App |
| 10 | app/api/route.ts | 12 | API |
| 11 | app/api/scan/route.ts | 159 | API |
| 12 | lib/mode-store.ts | 18 | State |
| 13 | lib/qr-store.ts | 223 | State |
| 14 | lib/qr-categories.ts | 127 | State |
| 15 | lib/qr-types.ts | 13768 | State |
| 16 | lib/qr-generator.ts | 1085 | Generation |
| 17 | lib/qr-visual-utils.ts | 241 | Utilities |
| 18 | lib/qr-validation.ts | 38 | Utilities |
| 19 | lib/qr-custom-renderer.ts | 5505 | Renderer |
| 20 | lib/qr-library-renderer.ts | 1853 | Renderer |
| 21 | lib/qr-frame-templates.ts | 800+ | Templates |
| 22 | lib/customize-store.ts | 895 | State |
| 23 | lib/bulk-store.ts | 982 | State |
| 24 | lib/converter-store.ts | ~300 | State |
| 25 | lib/decoder-store.ts | ~200 | State |
| 26 | lib/scanner-store.ts | 556 | State |
| 27 | lib/renamer-store.ts | 266 | State |
| 28 | lib/qr-protect-store.ts | ~400 | State |
| 29 | lib/qr-crypto.ts | ~300 | Crypto |
| 30 | lib/password-utils.ts | ~150 | Utilities |
| 31 | lib/enhance-utils.ts | ~200 | Utilities |
| 32 | lib/frame-geometry.ts | ~200 | Utilities |
| 33 | lib/worker-pool.ts | 340 | Workers |
| 34 | lib/db.ts | 12 | Database |
| 35 | lib/utils.ts | 6 | Utilities |
| 36-51 | components/qr/*.tsx (16 files) | ~15,000 | QR Components |
| 52-58 | components/qr-protect/*.tsx (7 files) | ~5,000 | Protect Components |
| 59 | components/shared/PremiumFooter.tsx | 522 | Shared |
| 60-61 | hooks/*.ts | ~50 | Hooks |
| 62-64 | workers/*.ts | ~300 | Workers |
| 65-66 | public/* | ~50 | Public |

**Total: ~67,000 lines of code across 86 files**

---

*This document was auto-generated as a permanent save of the QRForge PRO project.*
*All source files are available in the `QRFORGE_PRO_BACKUP/` directory with a restore script.*
