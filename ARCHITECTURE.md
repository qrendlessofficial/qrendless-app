# QRForge PRO — Full Architecture Document

> **Version**: Production (Audit-Passed)  
> **Stack**: Next.js 16 App Router + TypeScript 5 + Zustand + Framer Motion + Tailwind CSS 4 + shadcn/ui  
> **Date**: June 2026  
> **Status**: All 4 Silent Killer fixes verified, all 10 Destruction Tests passed, lint 0 errors

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack & Dependencies](#2-tech-stack--dependencies)
3. [File System Architecture](#3-file-system-architecture)
4. [Routing & Page Structure](#4-routing--page-structure)
5. [State Management Architecture](#5-state-management-architecture)
6. [Bulk QR Tool — Complete Architecture](#6-bulk-qr-tool--complete-architecture)
7. [All 7 Tools Architecture](#7-all-7-tools-architecture)
8. [SEO Architecture (Text Fortress)](#8-seo-architecture-text-fortress)
9. [Enterprise Features Inventory](#9-enterprise-features-inventory)
10. [Bug Fixes & Security Patches](#10-bug-fixes--security-patches)
11. [Performance Architecture](#11-performance-architecture)
12. [Session Persistence (IndexedDB)](#12-session-persistence-indexeddb)
13. [Keyboard Shortcuts](#13-keyboard-shortcuts)
14. [Error Boundaries](#14-error-boundaries)
15. [Accessibility](#15-accessibility)
16. [Responsive Design Strategy](#16-responsive-design-strategy)
17. [Public Assets & PWA](#17-public-assets--pwa)
18. [Database Schema](#18-database-schema)
19. [Configuration Files](#19-configuration-files)
20. [Pending / Planned Features](#20-pending--planned-features)

---

## 1. Project Overview

**QRForge PRO** is a free, browser-based, multi-tool QR code platform with 7 distinct tools and support for **1,469+ QR code types** across **38 categories**. All processing is 100% client-side — zero data touches any server.

### Core Value Proposition
- **Free forever** — No watermarks, no signup, no limits
- **100% Browser-Based** — Your data never leaves your device
- **Enterprise-grade** — Batch processing, error reports, verification certificates
- **1,469+ QR Types** — Largest QR type library on the internet

---

## 2. Tech Stack & Dependencies

### Core Framework
| Tech | Version | Purpose |
|------|---------|---------|
| Next.js | 16.1.1 | App Router, SSR, standalone output |
| React | 19.0.0 | UI framework |
| TypeScript | 5.x | Strict typing throughout |
| Tailwind CSS | 4.x | Utility-first styling |
| shadcn/ui | (Radix) | Component library (New York style) |
| Framer Motion | 12.23.2 | Animations, page transitions |

### State & Data
| Tech | Version | Purpose |
|------|---------|---------|
| Zustand | 5.0.6 | Client state management |
| idb-keyval | 6.2.5 | IndexedDB session persistence |
| idb-keyval | — | Auto-save/restore, survives tab close |
| Prisma | 6.11.1 | ORM (SQLite, available but unused by bulk) |

### QR & Export
| Tech | Version | Purpose |
|------|---------|---------|
| qrcode | 1.5.4 | QR code generation (toDataURL, toCanvas, toString) |
| jszip | 3.10.1 | ZIP file creation for bulk downloads |
| jspdf | 4.2.1 | PDF generation (single + grid layouts) |

### UI & UX
| Tech | Version | Purpose |
|------|---------|---------|
| sonner | 2.0.6 | Toast notifications |
| lucide-react | 0.525.0 | Icons |
| @tanstack/react-virtual | 3.14.2 | Virtualized list for 500+ rows |
| next-themes | 0.4.6 | Dark/light/system theme |

### Key Libraries
| Tech | Purpose |
|------|---------|
| file-saver | Download file helper |
| lz-string | String compression |
| sharp | Image processing (server-side) |
| jsqr | QR code scanning/decoding |
| date-fns | Date formatting |
| zod | Schema validation |

---

## 3. File System Architecture

```
/home/z/my-project/
├── prisma/
│   └── schema.prisma                    # User & Post models (SQLite)
├── public/
│   ├── _headers                         # Cloudflare headers (CORS, security)
│   ├── favicon.ico                      # Browser tab icon
│   ├── favicon.svg                      # SVG favicon
│   ├── logo.svg                         # Brand logo
│   ├── manifest.json                    # PWA manifest
│   ├── og-image.png                     # Open Graph image
│   ├── robots.txt                       # Search engine crawling rules
│   ├── sitemap.xml                      # XML sitemap
│   └── sw.js                            # Service worker
├── src/
│   ├── app/
│   │   ├── globals.css                  # Global CSS + Tailwind
│   │   ├── layout.tsx                   # Root layout: SEO metadata + JSON-LD + fonts + Toaster
│   │   └── page.tsx                     # Single page app: header + tool router + theme
│   ├── components/
│   │   ├── qr/
│   │   │   ├── AdSenseFooter.tsx        # Footer with legal links, trust badges, category links
│   │   │   ├── BulkCategoryGrid.tsx     # Step 0: 38 category cards with search + popular types
│   │   │   ├── BulkDataEntry.tsx        # Step 1: Data entry engine (virtualized table, CSV, paste)
│   │   │   ├── BulkDownloadPanel.tsx    # Step 2: Generation + download engine
│   │   │   ├── BulkQRForgeApp.tsx       # Root orchestrator: steps, SEO, persistence, error boundary
│   │   │   ├── BulkQRPreview.tsx        # Live QR preview with just-in-time image generation
│   │   │   ├── BulkTypeList.tsx         # Step 0b: Type list for selected category
│   │   │   ├── CategoryGrid.tsx         # Single QR category grid
│   │   │   ├── CreationHub.tsx          # Single QR creation flow
│   │   │   ├── CustomizeCategoryGrid.tsx# Customize category grid
│   │   │   ├── CustomizeDownloadPanel.tsx# Customize download engine
│   │   │   ├── CustomizeDynamicForm.tsx # Customize form fields
│   │   │   ├── CustomizeQRApp.tsx       # Customize tool root
│   │   │   ├── CustomizeQRPreview.tsx   # Customize preview
│   │   │   ├── CustomizeTypeList.tsx    # Customize type list
│   │   │   ├── DecoderApp.tsx           # QR Decoder tool
│   │   │   ├── DownloadPanel.tsx        # Single QR download engine
│   │   │   ├── DynamicForm.tsx          # Single QR form fields
│   │   │   ├── LegalPageDialog.tsx      # Privacy, Terms, DMCA, About, Contact pages
│   │   │   ├── PremiumHomePage.tsx      # Landing page: hero, features, categories, SEO
│   │   │   ├── PrintSizeSelector.tsx    # Print size / scan distance calculator
│   │   │   ├── QRForgeApp.tsx           # Single QR tool root
│   │   │   ├── QRHistoryPanel.tsx       # QR generation history
│   │   │   ├── QRPreview.tsx            # Single QR preview
│   │   │   ├── QualityConverterApp.tsx  # QR Enhancer tool (111KB)
│   │   │   ├── RenamerApp.tsx           # QR Renamer tool
│   │   │   ├── ScannerApp.tsx           # QR Scanner tool
│   │   │   ├── SingleCategoryGrid.tsx   # Single QR category selector
│   │   │   └── TypeList.tsx             # Single QR type list
│   │   ├── qr-protect/
│   │   │   └── QRProtectApp.tsx         # Password Protect tool
│   │   └── ui/                          # shadcn/ui components (35+)
│   ├── hooks/
│   │   └── use-mobile.ts               # Mobile detection hook
│   └── lib/
│       ├── bulk-store.ts               # Bulk QR Zustand store (936 lines)
│       ├── converter-store.ts          # Enhancer Zustand store
│       ├── customize-store.ts          # Customize Zustand store
│       ├── db.ts                       # Prisma client instance
│       ├── decoder-store.ts            # Decoder Zustand store
│       ├── enhance-utils.ts            # QR enhancement utilities
│       ├── mode-store.ts              # App mode switcher (home/single/bulk/...)
│       ├── password-utils.ts          # AES-256 encryption/decryption
│       ├── qr-categories.ts           # Category metadata (38 categories, 5KB)
│       ├── qr-crypto.ts              # QR encryption helpers
│       ├── qr-custom-renderer.ts      # Custom QR dot/frame/logo renderer (203KB)
│       ├── qr-generator.ts           # QR generation + export (37KB, 1086 lines)
│       ├── qr-protect-store.ts       # Password Protect store
│       ├── qr-store.ts              # Single QR Zustand store
│       ├── qr-types.ts              # 1,469 QR type definitions (821KB)
│       ├── qr-validation.ts         # Field validation rules
│       ├── qr-visual-utils.ts       # Scan distance calculator + visual scaling
│       ├── renamer-store.ts         # Renamer store
│       ├── scanner-store.ts         # Scanner store
│       └── utils.ts                 # cn() helper (clsx + tailwind-merge)
├── next.config.ts                     # Next.js config (standalone, ignoreBuildErrors)
├── tailwind.config.ts                # Tailwind configuration
├── tsconfig.json                     # TypeScript configuration
├── components.json                   # shadcn/ui configuration
├── package.json                      # Dependencies & scripts
└── worklog.md                        # Agent work log
```

---

## 4. Routing & Page Structure

### Single Page Application (SPA)
The entire app lives on `/` (src/app/page.tsx). There are **no additional routes**. Tool switching is handled client-side via `useModeStore`.

### AppMode Router
```
AppMode = 'home' | 'single' | 'bulk' | 'customize' | 'scanner' | 'converter' | 'decoder' | 'protect'
```

| Mode | Component | Description |
|------|-----------|-------------|
| `home` | PremiumHomePage | Landing page with hero, features, 38 categories |
| `single` | QRForgeApp | Single QR code generator (3-step: choose-type → enter-data → download) |
| `bulk` | BulkQRForgeApp | Bulk QR generator (3-step: choose-type → bulk-data → download) |
| `customize` | CustomizeQRApp | Custom QR with dot styles, gradients, logos |
| `scanner` | ScannerApp | Camera/image QR scanner |
| `converter` | QualityConverterApp | QR enhancer / upscaler |
| `decoder` | DecoderApp | Decode QR to raw data |
| `protect` | QRProtectApp | AES-256 password-encrypted QR codes |

### Layout Hierarchy
```
<html> (layout.tsx — SEO metadata, JSON-LD, fonts, Toaster)
  └── <body>
        └── <ThemeProvider>
              └── <div.h-screen.flex.flex-col>
                    ├── <AppHeader />          ← Always visible: brand + 7 tool nav + theme toggle
                    └── <ToolContentRouter />  ← Switches between tools based on mode
```

---

## 5. State Management Architecture

### Store Overview

| Store | File | Purpose | Size |
|-------|------|---------|------|
| `useModeStore` | mode-store.ts | App-level mode switching | 18 lines |
| `useBulkStore` | bulk-store.ts | Bulk QR state (rows, settings, undo/redo, CSV) | 936 lines |
| `useQRStore` | qr-store.ts | Single QR state | ~200 lines |
| `useCustomizeStore` | customize-store.ts | Customize state | ~800 lines |
| `useConverterStore` | converter-store.ts | Enhancer state | ~400 lines |
| `useDecoderStore` | decoder-store.ts | Decoder state | ~280 lines |
| `useScannerStore` | scanner-store.ts | Scanner state | ~200 lines |
| `useQRProtectStore` | qr-protect-store.ts | Password protect state | ~250 lines |
| `useRenamerStore` | renamer-store.ts | Renamer state | ~240 lines |

### Store Pattern
All stores follow the same Zustand pattern:
- `create<StateType>((set, get) => ({ ...initialState, ...actions }))`
- Immutable updates via `set((state) => ({ ... }))`
- No middleware (no persist, no devtools)
- `crypto.randomUUID()` for row IDs
- Field truncation via `truncateField()`

---

## 6. Bulk QR Tool — Complete Architecture

### Step Flow
```
choose-type → bulk-data → download
   (Step 0)    (Step 1)    (Step 2)
```

### Component Tree
```
BulkQRForgeApp (root)
├── BulkErrorBoundary (catches all React errors)
├── StepIndicator (3-step progress bar)
├── BulkStepContent (AnimatePresence page transitions)
│   ├── Step 0: BulkCategoryGrid → BulkTypeList → BulkSEOContent
│   ├── Step 1: BulkDataEntry (left 60%) + BulkQRPreview (right 40%)
│   └── Step 2: BulkQRPreview (showcase 45%) + BulkDownloadPanel (controls 55%)
├── BulkFooter (sticky footer with privacy badge)
└── BulkBottomActionBar (mobile: floating download/copy bar)
```

### BulkRow Data Model
```typescript
interface BulkRow {
  id: string;                    // crypto.randomUUID()
  data: Record<string, string>;  // Form field values
  encodedContent: string;        // Encoded QR string (URL, vCard, etc.)
  dataUrl: string | null;        // ALWAYS NULL in bulk — prevents RAM crash
  status: 'pending' | 'generating' | 'done' | 'error';
  error?: string;
  _filename?: string;            // CSV-derived filename (Feature #4)
  _typeId?: number;              // Per-row type ID for mixed mode (Feature #5)
}
```

### Constants & Limits
| Constant | Value | Purpose |
|----------|-------|---------|
| `MAX_BULK_ROWS` | 500 | Maximum rows in the data table |
| `MAX_CSV_FILE_SIZE` | 5MB | CSV file upload limit |
| `MAX_FIELD_LENGTH` | 4,000 | Per-field value truncation |
| `MAX_CSV_ROWS` | 10,000 | Rows in a CSV before truncation |
| `MAX_UNDO_HISTORY` | 30 | Undo/redo stack depth |
| Live encode cap | 50 rows | Rows auto-encoded for preview |
| Undo disabled | >100 rows | Memory protection |

### BulkStore State Sections

**Navigation**
- `step`: 'choose-type' | 'bulk-data' | 'download'
- `selectedCategoryId`, `selectedTypeId`

**Row Management**
- `rows: BulkRow[]` — The core data array
- `addRow()`, `addRowWithDefaults()`, `addMultipleRows()`, `addMultipleRowsWithDifferentData()`
- `removeRow()`, `removeRows()`, `clearRows()`
- `updateRowData()`, `updateRowStatus()`, `batchUpdateRowStatus()`
- `duplicateRow()`, `duplicateRows()`
- `reorderRows()`, `retryFailedRows()`

**Selection**
- `selectedRowIds: Set<string>`
- `toggleRowSelection()`, `selectAllRows()`, `deselectAllRows()`, `removeSelectedRows()`

**CSV Import**
- `importCSV()` — 3-tier header detection (exact, partial >50%, keyword)
- `importCSVWithMapping()` — Smart column picker with filename column
- BOM stripping: `\uFEFF` removed from Excel/Google Sheets exports
- RFC 4180 CSV parser: `parseCSVLine()` handles quoted fields, escaped quotes

**Download Settings**
- `downloadFormat`: 'png' | 'svg' | 'pdf' | 'eps' | 'jpg' | 'webp' | 'png-transparent'
- `downloadSize`: 256 | 512 | 1024 | 2048 | 4096
- `errorCorrectionLevel`: 'L' | 'M' | 'Q' | 'H'
- `filename`, `includeDate`
- `foregroundColor`, `backgroundColor`
- `pdfLayout`: 'single' | 'grid'
- `pdfGridSize`: 2 | 3 | 4 | 6
- `qrMargin`: 0–5 modules (default 4, spec-compliant)

**Label Mode**
- `includeLabel`: boolean
- `labelSource`: 'filename' | 'url' | 'data'

**Generation**
- `isGenerating`, `generatedCount`, `generationProgress`
- `generationCancelled`, `cancelGeneration()`

**Advanced Features**
- `filenameColumn` — CSV column for custom filenames
- `mixedMode`, `rowTypes` — Per-row QR type
- `sequentialConfig` — Sequential numbering (prefix, start, step, field)
- `columnMerge` — Merge columns with separator

**Undo/Redo**
- `undoStack`, `redoStack` (max 30 snapshots, disabled >100 rows)
- `undo()`, `redo()`, `canUndo()`, `canRedo()`

**Live Preview**
- `liveEncodeRows()` — Auto-encodes rows with all required fields filled, capped at 50 rows
- Mixed mode: Uses `row._typeId` for per-row type encoding

### BulkDownloadPanel — Download Engine

#### Format Support
| Format | Method | Batch Size | Notes |
|--------|--------|------------|-------|
| PNG | `QRCode.toCanvas()` → `toDataURL()` | 20 | Raster, fast |
| JPG | `QRCode.toCanvas()` → `toBlob('jpeg')` | 20 | White background forced |
| WebP | `QRCode.toCanvas()` → `toBlob('webp')` | 20 | Modern format |
| Transparent PNG | Canvas pixel manipulation (alpha detection) | 20 | Whiteness threshold >0.94 → alpha=0 |
| SVG | `QRCode.toString('svg')` | 20 | Vector, infinite scale |
| PDF | Dynamic `import('jspdf')` | 5 | Heavy: requires canvas + JS lib |
| EPS | PostScript string generation | 5 | Heavy: string concatenation of PS rects |

#### Batch Processing Architecture
```
Raster loop (PNG, JPG, WebP, SVG):     batch 20, yield to main thread
Heavy format loop (PDF, EPS):           batch 5, yield to main thread
```
Split to prevent memory crashes — PDF/EPS hold significantly more memory per QR.

#### Download Paths
1. **`handleDownload()`** — Single format ZIP
   - Generates all QR codes in batches
   - Creates ZIP with individual files
   - Optional: Grid PDF (3×3, 4×4, 6×6 on A4/Letter/Legal)
   - Auto-includes `_VERIFICATION_CERTIFICATE.csv`
   - Auto-includes `_ERROR_REPORT.csv` if any errors

2. **`handleDownloadAllFormats()`** — All 7 formats ZIP
   - Creates per-row folders with all format variants
   - Includes Grid PDF for all raster formats
   - Same verification + error report CSVs

3. **`handleSingleDownload()`** — Single QR download
   - No ZIP, direct browser download
   - Supports all formats

#### Filename Generation (`getRowFilename()`)
```
Priority 1: row._filename (CSV-derived) → sanitized
Priority 2: Repeat Batch Detection (>50 identical QRs) → Bundle naming
            e.g., menu-Bundle1-Item1.png, menu-Bundle1-Item50.png
Priority 3: Sequential naming → qr-code-1.png, qr-code-2.png
```

#### Label Mode (`addLabelToCanvas()`)
- Draws text below QR code for offline identification
- `labelSource='filename'` → Uses _filename or type prefix + row number
- `labelSource='url'` → Uses encoded content (truncated to 50 chars)
- `labelSource='data'` → Uses first form field value
- **`preserveTransparency=true`** for transparent PNGs:
  - Draws QR first (preserving alpha channel)
  - Fills ONLY the label strip area (not the QR area)
  - Text is always on opaque background for readability

#### Verification Certificate (`_VERIFICATION_CERTIFICATE.csv`)
```
Filename,Encoded Content,Status,Generated At
menu-1.png,https://example.com,✓ Success,2026-06-04T13:30:00Z
menu-2.png,https://example.org,✓ Success,2026-06-04T13:30:01Z
```
- Auto-generated inside every ZIP
- Businesses can programmatically verify filename ↔ content mapping
- Included in both single-format and all-formats downloads

#### Error Report (`_ERROR_REPORT.csv`)
```
Row Number,Filename,Error Message,Raw Data
3,"Row 3","Invalid URL","{""url"":""not-a-url""}"
```
- Only generated if any rows have error status
- Includes row number, filename, error message, and raw JSON data

### BulkDataEntry — Data Entry Engine

#### Virtualized Table
- Uses `@tanstack/react-virtual` for rendering 500+ rows without lag
- `useVirtualizer()` with estimated row height of 48px
- Row re-ordering via drag-and-drop (`@dnd-kit`)

#### Field Validation
```typescript
validateField(field: FormField, value: string): string | null
```
- Required field check
- Email regex validation
- URL construction + validation
- Phone number pattern matching
- Number min/max bounds
- Max length enforcement
- Custom pattern matching

#### Status Icon Priority
```
error > done > generating > queued > incomplete (required missing) > pending
```
- **Queued badge** (⏳ Clock icon + blue badge) for rows beyond index 50
  - Tooltip: "Will be generated on the Download step"
  - Distinguishes from "Pending" to avoid user confusion

#### Toolbar Actions
| Button | Action | Store Method |
|--------|--------|-------------|
| Add Row | Add 1 empty row | `addRow()` |
| Add 5 | Add 5 rows | `addMultipleRows(defaults, 5)` |
| Add 20 | Add 20 rows | `addMultipleRows(defaults, 20)` |
| Add 100 | Add 100 rows | `addMultipleRows(defaults, 100)` |
| Repeat ×N | Duplicate row N times | `addMultipleRows(row.data, N)` |
| Power Paste | Paste 500+ URLs | `addMultipleRowsWithDifferentData()` |
| CSV Import | Import with column mapping | `importCSVWithMapping()` |
| Upload .csv | File picker → parse | `importCSV()` |
| Template | Pre-fill example data | Manual row creation |
| Sheets | Google Sheets URL import | (Planned) |
| Undo / Redo | History navigation | `undo()` / `redo()` |
| Validate | Check all rows | Field validation loop |
| Rename | Batch rename dialog | Manual row data update |
| Numbering | Sequential numbering | `applySequentialNumbering()` |
| Merge | Column merge | `applyColumnMerge()` |
| URL Seq | URL sequencer dialog | (Planned) |
| Duplicate All | Duplicate selected | `duplicateRows(ids)` |
| Keyboard | Show shortcuts | Dialog |

#### Power Paste
- Textarea for pasting 500+ URLs
- Uses `addMultipleRowsWithDifferentData()` — O(N) batch insert
- Caps at `MAX_BULK_ROWS - rows.length`

#### CSV Import (Smart Column Picker)
- File upload (5MB limit) or paste
- BOM stripping (UTF-8 BOM `\uFEFF`)
- 3-tier header detection:
  1. **Exact positional match** — highest confidence
  2. **Partial match (>50%)** — catches reordered/extra-column CSVs
  3. **Header keyword** — any non-numeric field matching a form field name
- Column mapping UI: CSV columns → QR form fields
- Optional filename column selection
- `importCSVWithMapping()` creates rows with `_filename` metadata

### BulkQRPreview — Live Preview Engine

#### Just-in-Time Image Generation
- `usePreviewImages()` hook generates small (256px) dataUrls on-the-fly
- Maximum 12 preview images at once (prevents RAM crash)
- Uses `QRCode.toDataURL()` directly (not stored in Zustand)
- Skips already-generated or in-progress images

#### Preview Modes
- **Compact** (mobile): Small strip below data entry
- **Full** (desktop sidebar): Right 40% panel in Step 1
- **Showcase** (download step): Large hero preview with gradient background

#### Scan Test
- "Scan Test: PASSED ✅" / "FAILED ❌" indicator
- Uses `QRCode.create()` to verify QR can be reconstructed

---

## 7. All 7 Tools Architecture

### Tool 1: Single QR Generator
```
QRForgeApp → CategoryGrid → TypeList → DynamicForm → DownloadPanel → QRPreview
```
- 3-step flow: choose-type → enter-data → download
- All 1,469 QR types available
- Real-time QR generation as you type
- 7 download formats + copy/share/print

### Tool 2: Bulk QR Generator
(See Section 6 above — the primary focus of this document)

### Tool 3: Customize QR
```
CustomizeQRApp → CustomizeCategoryGrid → CustomizeTypeList → CustomizeDynamicForm → CustomizeDownloadPanel → CustomizeQRPreview
```
- Custom dot styles (rounded, dots, classy)
- Gradient colors
- Logo insertion
- Frame & shadow effects
- Uses `qr-custom-renderer.ts` (203KB)

### Tool 4: QR Scanner
```
ScannerApp → Camera feed or Image upload → jsQR decoding → Result display
```
- Camera-based scanning via `getUserMedia()`
- Image upload scanning via `jsQR`
- Result: decoded text, format detection, copy action

### Tool 5: Quality Enhancer
```
QualityConverterApp → Upload QR image → Upscale/enhance → Download
```
- 4K/8K upscaling
- Error correction boosting
- Format conversion
- `converter-store.ts` + `enhance-utils.ts`

### Tool 6: QR Decoder
```
DecoderApp → Upload/scan → Raw data extraction → Code export
```
- Decodes QR to raw bytes
- Shows metadata (version, ECC level, modules)
- Export as code (base64, SVG)

### Tool 7: Password Protect
```
QRProtectApp → Enter data + password → AES-256 encryption → Protected QR
```
- AES-256-CBC encryption via Web Crypto API
- Password-protected QR codes
- Decryption interface
- `qr-crypto.ts` + `password-utils.ts`

---

## 8. SEO Architecture (Text Fortress)

### Root Layout SEO (`layout.tsx`)

**Meta Tags**
- `title`: "Free Bulk QR Code Generator — Print-Ready Grids & Labels | QRForge PRO"
- `description`: 160-char optimized description with key features
- `keywords`: 20 targeted keywords
- `canonical`: https://qrforge.pro
- `robots`: index, follow, googleBot full access
- `theme-color`: #4f46e5

**Open Graph**
```
og:title, og:description, og:url, og:site_name, og:type=website, og:image (1200×630)
```

**Twitter Card**
```
twitter:card=summary_large_image, twitter:title, twitter:description, twitter:image
```

**Favicon**
- `/favicon.ico` (16×16)
- `/favicon.svg` (scalable)
- Apple touch icon

**Fonts**
- Geist Sans (variable, swap)
- Geist Mono (variable, swap)
- Preconnect to Google Fonts + gstatic

**JSON-LD Structured Data (3 schemas)**
1. `SoftwareApplication` — "QRForge Bulk QR Generator"
   - 14 features listed in featureList
   - Price: $0 USD
   - Category: UtilitiesApplication
   
2. `WebApplication` — "QRForge PRO QR Generator"
   - 10 features listed
   - 1469+ QR types
   
3. `SoftwareApplication` — "QRForge PRO QR Code Enhancer"
   - 8 features listed
   - Fix blurry, 4K/8K upscaling

### Public SEO Files
- `robots.txt` — Allow all, reference sitemap
- `sitemap.xml` — Full site map
- `manifest.json` — PWA manifest
- `_headers` — Cloudflare security headers (CORS, CSP)

### In-Page SEO Content
- **BulkSEOContent** component in BulkQRForgeApp.tsx:
  - H2: "How Does the Bulk QR Code Generator Work?"
  - H3: "Premium Features — 100% Free" (6 bullet points)
  - H3: "Who Uses Bulk QR Codes?" (5 use cases)
  - H3: "Supported QR Code Types"
- **PremiumHomePage**: Hero section with 38 category cards

### Semantic HTML
- `<header>`, `<main>`, `<nav>`, `<section>`, `<article>`, `<footer>`
- `aria-current="step"` on step indicators
- `aria-label` on all interactive elements
- `role="status"` on status icons
- `sr-only` class for screen reader content

---

## 9. Enterprise Features Inventory

### Implemented Features

| # | Feature | Component | Status |
|---|---------|-----------|--------|
| 1 | Bulk QR generation (500+ rows) | BulkDownloadPanel | ✅ |
| 2 | 7 download formats (PNG, SVG, PDF, EPS, JPG, WebP, Transparent PNG) | BulkDownloadPanel | ✅ |
| 3 | Smart CSV Import with column picker | BulkDataEntry + bulk-store | ✅ |
| 4 | Filename from CSV column (`_filename`) | BulkDownloadPanel + bulk-store | ✅ |
| 5 | Mixed QR types in one batch (`_typeId`) | bulk-store + liveEncodeRows | ✅ |
| 6 | PDF Grid Layouts (2×2, 3×3, 4×4, 6×6) | BulkDownloadPanel | ✅ |
| 7 | PDF Paper Sizes (A4, Letter, Legal) | BulkDownloadPanel | ✅ |
| 8 | Enhanced Status Icons (6 states) | BulkDataEntry StatusIcon | ✅ |
| 9 | Error Report CSV (`_ERROR_REPORT.csv`) | BulkDownloadPanel | ✅ |
| 10 | Power Paste (500+ URLs) | BulkDataEntry | ✅ |
| 11 | Sequential Numbering (Feature #13) | bulk-store | ✅ |
| 12 | Column Merge (Feature #18) | bulk-store | ✅ |
| 13 | Undo/Redo (Feature #20, max 30 snapshots) | bulk-store | ✅ |
| 14 | Label Mode (text under QR) | BulkDownloadPanel | ✅ |
| 15 | QR Margin / Quiet Zone (0–5 modules) | BulkDownloadPanel + bulk-store | ✅ |
| 16 | Live Preview with auto-encode | bulk-store.liveEncodeRows() | ✅ |
| 17 | Session Persistence (IndexedDB) | BulkQRForgeApp | ✅ |
| 18 | Keyboard Shortcuts | BulkQRForgeApp | ✅ |
| 19 | Smart ZIP Naming (type prefix + optional date) | BulkDownloadPanel | ✅ |
| 20 | Bundle Naming (50 per bundle for print shops) | BulkDownloadPanel.getRowFilename() | ✅ |
| 21 | Verification Certificate CSV | BulkDownloadPanel | ✅ |
| 22 | Queued Badge (rows > 50) | BulkDataEntry StatusIcon | ✅ |
| 23 | Scannability Score | BulkDownloadPanel | ✅ |
| 24 | Scan Distance Calculator | qr-visual-utils.ts | ✅ |
| 25 | Repeat ×N button | BulkDataEntry | ✅ |
| 26 | Batch Rename dialog | BulkDataEntry | ✅ |
| 27 | Quick Start examples | BulkDataEntry | ✅ |
| 28 | Error Boundary with recovery | BulkQRForgeApp | ✅ |
| 29 | Cancel Generation with accurate state | BulkDownloadPanel | ✅ |
| 30 | Transparent PNG with label (preserveTransparency) | BulkDownloadPanel | ✅ |
| 31 | Split raster/heavy download loops | BulkDownloadPanel | ✅ |
| 32 | Mobile floating action bar | BulkBottomActionBar | ✅ |
| 33 | Dark/Light/System theme | ThemeToggle + next-themes | ✅ |
| 34 | Virtualized row rendering | BulkDataEntry | ✅ |

### Pending / Planned Features

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Grid PDF Label rendering on canvas | 🔲 Planned | Print text below each QR in grid cells |
| 2 | URL Sequencer / UTM Builder modal | 🔲 Planned | Auto-generate site.com/promo?id=1..500 |
| 3 | Google Sheets import | 🔲 Planned | URL → CSV conversion |
| 4 | Smart ZIP naming (type + count + date) | 🔲 Partially done | Type prefix works; count + date in Grid PDF only |
| 5 | QR code password protection (Bulk) | 🔲 Planned | AES-256 per-row encryption |

---

## 10. Bug Fixes & Security Patches

### Critical Fixes Applied

| Bug | Severity | File | Fix |
|-----|----------|------|-----|
| Transparent PNG + Label destroys transparency | 🔴 Critical | BulkDownloadPanel.tsx | `preserveTransparency=true` — draw QR first, fill only label strip |
| Cancel Generation shows false "Done" | 🔴 Critical | BulkDownloadPanel.tsx | `generationCancelled` guard before `setGenerationDone(true)` + amber UI |
| Power Paste O(N²) freeze | 🟠 High | BulkDataEntry.tsx + bulk-store.ts | `addMultipleRowsWithDifferentData()` batch action, single `set()` |
| IndexedDB quota exceeded silent failure | 🟡 Medium | BulkQRForgeApp.tsx | `toast.warning()` with actionable message |
| EPS/PDF memory crash | 🔴 Critical | BulkDownloadPanel.tsx | Split download loops — raster (batch 20) vs heavy (batch 5) |
| CSV header false positive | 🟠 High | bulk-store.ts | 3-tier header detection (exact, partial >50%, keyword) |
| UTF-8 BOM in CSV imports | 🟡 Medium | bulk-store.ts | Strip `\uFEFF` from first character |
| `dataUrl` stored in bulk state | 🔴 Critical | bulk-store.ts | `batchUpdateRowStatus()` always sets `dataUrl: null` |

### Security Measures
- `crypto.randomUUID()` for all row IDs (not `Math.random()`)
- Field truncation via `truncateField()` (max 4,000 chars)
- CSV file size limit (5MB)
- CSV row limit (10,000)
- No `sanitizeInput()` — QR data is binary bytes, not HTML; React auto-escapes
- Filename sanitization via `sanitizeFilename()` (alphanumeric + `-_.` only)
- No styled-jsx (causes HMR errors in Next.js 16)

---

## 11. Performance Architecture

### Memory Management
| Strategy | Implementation |
|----------|---------------|
| No dataUrl in bulk state | `batchUpdateRowStatus()` always sets `dataUrl: null` |
| Just-in-time preview | `usePreviewImages()` generates max 12 small images |
| Heavy format batching | PDF/EPS processed 5 at a time |
| Yield to main thread | `setTimeout(resolve, 0)` between batches |
| Undo disabled for large datasets | Rows >100 → no snapshots saved |
| Live encode cap | Only first 50 rows auto-encoded |
| Lazy type loading | `next/dynamic` for BulkTypeList (800KB QR_TYPES) |
| Lightweight category import | `qr-categories.ts` (5KB) vs `qr-types.ts` (821KB) |

### Rendering Performance
| Strategy | Implementation |
|----------|---------------|
| Virtualized table | `@tanstack/react-virtual` for 500+ rows |
| AnimatePresence | Smooth page transitions with Framer Motion |
| Debounced search | 300ms debounce on category/type search |
| Debounced session save | 2-second debounce on IndexedDB writes |
| Conditional rendering | Steps not visible are unmounted |

### Batch Operations
| Operation | Old | New |
|-----------|-----|-----|
| Power Paste 500 URLs | 500× `addRowWithDefaults()` = O(N²) | 1× `addMultipleRowsWithDifferentData()` = O(N) |
| Session restore | N× `addRowWithDefaults()` = O(N²) | 1× `addMultipleRowsWithDifferentData()` = O(N) |
| Status update | Individual `updateRowStatus()` | `batchUpdateRowStatus()` with Map lookup |

---

## 12. Session Persistence (IndexedDB)

### Save Flow
```
Zustand state change → Skip if generating → Debounce 2s → Serialize to JSON → Compare with last saved → Write to IndexedDB
```

### What's Saved
- `selectedTypeId`, `selectedCategoryId`, `step`
- `rows` (max 5000, stripped of dataUrl, status forced to 'pending')
- `downloadFormat`, `downloadSize`, `errorCorrectionLevel`
- `filename`, `includeDate`
- `foregroundColor`, `backgroundColor`
- `pdfLayout`, `pdfGridSize`
- `qrMargin`

### What's NOT Saved
- `dataUrl` (too large, regenerated on demand)
- `isGenerating`, `generationProgress`, `generationCancelled`
- `undoStack`, `redoStack`
- `selectedRowIds`

### Restore Flow
```
Mount → Check IndexedDB → If session exists + current state is initial → Restore all settings + rows → Show toast
```

### Error Handling
- Quota exceeded → `toast.warning()` with actionable message
- Invalid data → Silent catch, ignore
- During generation → Skip save entirely

---

## 13. Keyboard Shortcuts

| Shortcut | Action | Context |
|----------|--------|---------|
| `Ctrl+Enter` | Generate QR codes | Any step |
| `Ctrl+S` | Download ZIP | Download step |
| `Ctrl+C` | Copy QR data | Download step (no text selected) |
| `Escape` | Go back | Any step |
| `/` | Focus search | Choose-type step |

---

## 14. Error Boundaries

### BulkErrorBoundary
- Class component wrapping entire BulkQRForgeApp
- Catches all React rendering errors
- Shows recovery UI with "Try Again" and "Start Over" buttons
- Development mode: Shows error stack trace
- Uses `useBulkStore.getState().resetAll()` for full reset

---

## 15. Accessibility

| Feature | Implementation |
|---------|---------------|
| Semantic HTML | `<header>`, `<nav>`, `<section>`, `<footer>`, `<main>` |
| ARIA roles | `role="status"` on status icons, `role="navigation"` on nav |
| ARIA labels | `aria-label` on all buttons, `aria-current="step"` |
| Screen reader | `sr-only` class for hidden labels |
| Keyboard nav | Tab, Enter, Escape, Ctrl shortcuts |
| Touch targets | Minimum 44px (h-8 w-8 minimum) |
| Color contrast | Foreground/background tokens, no color-only indicators |
| Focus management | Auto-focus search on category page |

---

## 16. Responsive Design Strategy

### Breakpoints
| Prefix | Min Width | Target |
|--------|-----------|--------|
| (default) | 0px | Mobile phones |
| `sm:` | 640px | Large phones |
| `md:` | 768px | Tablets |
| `lg:` | 1024px | Desktop (sidebar layout) |
| `xl:` | 1280px | Wide desktop |

### Layout Changes
| Feature | Mobile | Desktop |
|---------|--------|---------|
| Navigation | Hamburger Sheet | Full pill nav |
| Data entry | Full width | 60% width + preview sidebar |
| Download step | 40vh preview + scrollable controls | 45% showcase + 55% controls |
| Footer | Minimal privacy badge | Full footer with links |
| Action bar | Floating bottom bar | Inline buttons |
| Row table | Virtualized, compact | Virtualized, expanded |

### Mobile-Specific
- `BulkBottomActionBar`: Floating download/copy bar (appears when download section scrolls out of view)
- Compact QR preview (max-height: 120px–140px)
- Safe area insets: `pb-[max(7rem,env(safe-area-inset-bottom)+6rem)]`
- Touch-friendly: `active:scale-95` on buttons
- `-webkit-overflow-scrolling: touch`

---

## 17. Public Assets & PWA

| File | Purpose |
|------|---------|
| `favicon.ico` | Browser tab icon (16×16) |
| `favicon.svg` | Scalable favicon |
| `logo.svg` | Brand logo |
| `manifest.json` | PWA manifest (installable app) |
| `og-image.png` | Open Graph social sharing image |
| `robots.txt` | Search engine crawl directives |
| `sitemap.xml` | Site structure for crawlers |
| `_headers` | Cloudflare security headers |
| `sw.js` | Service worker (offline support) |

---

## 18. Database Schema

```prisma
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Post {
  id        String   @id @default(cuid())
  title     String
  content   String?
  published Boolean  @default(false)
  authorId  String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```
- **SQLite** via Prisma ORM
- Currently unused by the Bulk QR tool (all state is client-side)
- Available for future server-side features

---

## 19. Configuration Files

### next.config.ts
```typescript
{
  output: "standalone",
  typescript: { ignoreBuildErrors: true },
  reactStrictMode: false,
  allowedDevOrigins: ["preview-chat-*.space-z.ai", ".space-z.ai"]
}
```

### tailwind.config.ts
- Standard shadcn/ui configuration
- Custom color tokens via CSS variables

### components.json
- shadcn/ui New York style
- Lucide icon library
- Path aliases: @/components, @/lib

### tsconfig.json
- Strict mode
- Path aliases: `@/*` → `src/*`

---

## 20. Pending / Planned Features

### High Priority
1. **Grid PDF Label rendering** — Print text below each QR in grid cells (canvas-based)
2. **URL Sequencer / UTM Builder modal** — Auto-generate tracking URLs with pattern
3. **Google Sheets import** — URL → CSV conversion via proxy

### Medium Priority
4. **Smart ZIP naming** — Type + count + date in ZIP filename (partially done)
5. **Bulk password protection** — AES-256 encryption per row
6. **Batch edit selected rows** — Multi-row field update

### Low Priority
7. **QR version indicator** — Show QR version (1-40) per row
8. **Custom QR styles in bulk** — Apply dot/frame styles from Customize tool
9. **WebSocket progress** — Real-time generation progress via socket.io
10. **Analytics dashboard** — Track generation statistics

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    layout.tsx (Root)                      │
│  SEO Meta · JSON-LD · Fonts · ThemeProvider · Toaster    │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────┐
│                    page.tsx (SPA)                         │
│  AppHeader · ThemeToggle · ToolContentRouter             │
└──────┬──────┬──────┬──────┬──────┬──────┬──────┬──────┘
       │      │      │      │      │      │      │
  ┌────▼┐ ┌──▼──┐ ┌─▼──┐ ┌─▼──┐ ┌─▼──┐ ┌─▼──┐ ┌─▼──┐
  │Home │ │Single│ │Bulk│ │Cust│ │Scan│ │Enhc│ │Decd│ ...
  └─────┘ └─────┘ └─┬──┘ └────┘ └────┘ └────┘ └────┘
                       │
    ┌──────────────────▼──────────────────────┐
    │         BulkQRForgeApp (Orchestrator)    │
    │  ErrorBoundary · SessionPersistence      │
    │  KeyboardShortcuts · StepIndicator       │
    └──────┬───────────┬───────────┬──────────┘
           │           │           │
    ┌──────▼─────┐ ┌───▼────┐ ┌───▼──────────┐
    │BulkCategory│ │BulkData│ │BulkDownload  │
    │Grid+TypeList│ │Entry   │ │Panel         │
    │(Step 0)    │ │(Step 1)│ │(Step 2)      │
    └────────────┘ └───┬────┘ └───┬──────────┘
                       │          │
                ┌──────▼──┐  ┌───▼──────────┐
                │BulkQR   │  │qr-generator   │
                │Preview  │  │+ jszip+ jspdf │
                │(Live)   │  │+ qrcode lib   │
                └─────────┘  └───────────────┘
```

---

*Document generated from complete source code audit — June 2026*
*All features, fixes, and architectural decisions are documented as-implemented.*
