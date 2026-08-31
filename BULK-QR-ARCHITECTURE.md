# QRForge PRO — Bulk QR Tool Architecture (A-to-Z)

> **Focus**: Bulk QR tool ONLY — every component, function, feature, fix, and data flow  
> **Last audited**: June 2026 · Lint: 0 errors · All 4 Silent Killer fixes verified

---

## Table of Contents

1. [Bulk QR Overview](#1-bulk-qr-overview)
2. [Component Tree & Data Flow](#2-component-tree--data-flow)
3. [bulk-store.ts — Complete State Map](#3-bulk-storets--complete-state-map)
4. [BulkQRForgeApp.tsx — Orchestrator](#4-bulkqrforgeapptsx--orchestrator)
5. [BulkCategoryGrid.tsx — Step 0a](#5-bulkcategorygridtsx--step-0a)
6. [BulkTypeList.tsx — Step 0b](#6-bulktypelisttsx--step-0b)
7. [BulkDataEntry.tsx — Step 1 Engine](#7-bulkdataentrytsx--step-1-engine)
8. [BulkDownloadPanel.tsx — Step 2 Engine](#8-bulkdownloadpaneltsx--step-2-engine)
9. [BulkQRPreview.tsx — Live Preview](#9-bulkqrpreviewtsx--live-preview)
10. [Feature Inventory (34 Implemented)](#10-feature-inventory-34-implemented)
11. [Bug Fixes & Security Patches (8)](#11-bug-fixes--security-patches-8)
12. [Performance Architecture](#12-performance-architecture)
13. [Session Persistence (IndexedDB)](#13-session-persistence-indexeddb)
14. [Download Format Deep-Dive](#14-download-format-deep-dive)
15. [CSV Import Pipeline](#15-csv-import-pipeline)
16. [Label Mode Deep-Dive](#16-label-mode-deep-dive)
17. [Transparent PNG Deep-Dive](#17-transparent-png-deep-dive)
18. [Enterprise ZIP Contents](#18-enterprise-zip-contents)
19. [Keyboard Shortcuts](#19-keyboard-shortcuts)
20. [Constants & Limits](#20-constants--limits)
21. [Pending / Planned Features](#21-pending--planned-features)

---

## 1. Bulk QR Overview

The Bulk QR tool generates up to **500 QR codes** in one batch across **1,469+ QR types** and **38 categories**. Everything runs 100% client-side — zero data touches any server.

### 3-Step Flow
```
Step 0: choose-type     →  Browse 38 categories → pick a QR type
Step 1: bulk-data       →  Enter data (manual, CSV, paste) → live preview
Step 2: download        →  Generate + download as ZIP/PDF
```

### Key Numbers
| Metric | Value |
|--------|-------|
| Max rows | 500 |
| Max CSV file size | 5MB |
| Max CSV rows | 10,000 |
| Max field length | 4,000 chars |
| Max undo snapshots | 30 |
| Live encode cap | 50 rows |
| Preview images | 12 max |
| Generation batch | 10 parallel |
| Raster download batch | 20 |
| Heavy format batch | 5 (PDF, EPS) |
| QR types | 1,469+ |
| Categories | 38 |
| Download formats | 7 (PNG, JPG, WebP, Transparent PNG, SVG, PDF, EPS) |

---

## 2. Component Tree & Data Flow

```
BulkQRForgeApp (root orchestrator)
│
├── BulkErrorBoundary          ← Catches all React rendering errors
├── StepIndicator              ← 3-step progress bar with chevrons
├── useBulkKeyboardShortcuts   ← Ctrl+Enter, Ctrl+S, Escape, /
├── useSessionPersistence      ← IndexedDB auto-save/restore
│
├── BulkStepContent (AnimatePresence transitions)
│   │
│   ├── Step 0: choose-type
│   │   ├── BulkHeroHeader        ← "Free Bulk QR Code Generator" title
│   │   ├── BulkCategoryGrid      ← 38 category cards + 16 popular type pills
│   │   ├── BulkTypeList          ← (lazy-loaded) Type list for selected category
│   │   └── BulkSEOContent        ← H2/H3 SEO content block
│   │
│   ├── Step 1: bulk-data
│   │   ├── BulkDataEntry (60%)   ← Data entry engine
│   │   └── BulkQRPreview (40%)   ← Live QR preview sidebar
│   │       ├── Desktop: right sidebar
│   │       └── Mobile: compact strip (max-h 140px)
│   │
│   └── Step 2: download
│       ├── BulkQRPreview (45%)   ← Showcase preview with gradient bg
│       └── BulkDownloadPanel (55%) ← Generation + download controls
│           ├── Desktop: side-by-side
│           └── Mobile: 40vh preview + scrollable controls
│
├── BulkFooter                 ← Privacy badge, sticky to bottom
└── BulkBottomActionBar        ← Mobile floating download/copy bar
```

### Data Flow Diagram

```
User Input
    │
    ▼
BulkDataEntry (Step 1)
    │  addRow / updateRowData / importCSV / handlePasteURLs
    ▼
useBulkStore (Zustand)
    │  rows: BulkRow[] ← single source of truth
    ▼
liveEncodeRows() (debounced 300ms, cap 50 rows)
    │  Encodes data → sets status='done' + encodedContent
    ▼
BulkQRPreview (Step 1)
    │  usePreviewImages() → QRCode.toDataURL() (max 12 images, 256px)
    ▼
generateAll() (Step 2, triggered on mount)
    │  Parallel batch 10 → batchUpdateRowStatus()
    │  No dataUrl stored → prevents RAM crash
    ▼
handleDownload() / handleDownloadAllFormats()
    │  ZIP creation → batch raster (20) / heavy (5)
    │  + Verification CSV + Error Report CSV
    ▼
Browser download (saveAs ZIP)
```

---

## 3. bulk-store.ts — Complete State Map

**File**: `src/lib/bulk-store.ts` · **936 lines**

### BulkRow Interface
```typescript
interface BulkRow {
  id: string;                    // crypto.randomUUID()
  data: Record<string, string>;  // Form field values (truncated to 4000 chars)
  encodedContent: string;        // Encoded QR string (URL, vCard, WiFi, etc.)
  dataUrl: string | null;        // ALWAYS NULL in bulk — prevents RAM crash
  status: 'pending' | 'generating' | 'done' | 'error';
  error?: string;
  _filename?: string;            // CSV-derived filename (Feature #4)
  _typeId?: number;              // Per-row type ID for mixed mode (Feature #5)
}
```

### State Sections

#### Navigation
| State | Type | Default | Setter |
|-------|------|---------|--------|
| `step` | `'choose-type' \| 'bulk-data' \| 'download'` | `'choose-type'` | `setStep()` |
| `selectedCategoryId` | `number \| null` | `null` | `setSelectedCategory()` |
| `selectedTypeId` | `number \| null` | `null` | `setSelectedType()` |

#### Row Management
| State | Type | Default |
|-------|------|---------|
| `rows` | `BulkRow[]` | `[]` |
| `selectedRowIds` | `Set<string>` | `new Set()` |
| `searchQuery` | `string` | `''` |

| Action | Signature | Behavior |
|--------|-----------|----------|
| `addRow()` | `() → void` | Add 1 empty row (if < 500) |
| `addRowWithDefaults(data)` | `(Record<string,string>) → void` | Add 1 row with pre-filled data |
| `addMultipleRows(data, count)` | `(Record<string,string>, number) → void` | Add N identical rows |
| `addMultipleRowsWithDifferentData(rowsData)` | `(Record<string,string>[]) → void` | **O(N) batch add** — single `set()` |
| `removeRow(id)` | `(string) → void` | Remove 1 row |
| `removeRows(ids)` | `(string[]) → void` | Remove multiple rows |
| `updateRowData(id, field, value)` | `(string, string, string) → void` | Update field + reset status to pending if was done |
| `updateRowStatus(id, status, dataUrl?, encodedContent?, error?)` | `(...) → void` | Update row status |
| `batchUpdateRowStatus(updates)` | `(Array<{id, status, ...}>) → void` | **Batch update** — Map lookup, always nulls dataUrl |
| `clearRows()` | `() → void` | Empty all rows |
| `duplicateRow(id)` | `(string) → void` | Clone row after original |
| `duplicateRows(ids)` | `(string[]) → void` | Clone multiple rows at end |
| `reorderRows(from, to)` | `(number, number) → void` | Move row position |
| `retryFailedRows()` | `() → boolean` | Reset error rows to pending |

#### Selection
| Action | Behavior |
|--------|----------|
| `toggleRowSelection(id)` | Toggle row in Set |
| `selectAllRows()` | Select all row IDs |
| `deselectAllRows()` | Clear selection Set |
| `removeSelectedRows()` | Remove selected + clear Set |

#### Download Settings
| State | Type | Default | Setter |
|-------|------|---------|--------|
| `downloadFormat` | `'png' \| 'svg' \| 'pdf' \| 'eps' \| 'jpg' \| 'webp' \| 'png-transparent'` | `'png'` | `setDownloadFormat()` |
| `downloadSize` | `number` | `512` | `setDownloadSize()` |
| `errorCorrectionLevel` | `'L' \| 'M' \| 'Q' \| 'H'` | `'M'` | `setErrorCorrectionLevel()` |
| `filename` | `string` | `'qrforge-bulk'` | `setFilename()` |
| `includeDate` | `boolean` | `false` | `setIncludeDate()` |
| `foregroundColor` | `string` | `'#000000'` | `setForegroundColor()` |
| `backgroundColor` | `string` | `'#ffffff'` | `setBackgroundColor()` |
| `pdfLayout` | `'single' \| 'grid'` | `'single'` | `setPdfLayout()` |
| `pdfGridSize` | `2 \| 3 \| 4 \| 6` | `3` | `setPdfGridSize()` |
| `qrMargin` | `number` (0–5) | `4` | `setQrMargin()` |
| `includeLabel` | `boolean` | `false` | `setIncludeLabel()` |
| `labelSource` | `'filename' \| 'url' \| 'data'` | `'filename'` | `setLabelSource()` |

#### Generation Progress
| State | Type | Default | Setter |
|-------|------|---------|--------|
| `isGenerating` | `boolean` | `false` | `setIsGenerating()` |
| `generatedCount` | `number` | `0` | `setGeneratedCount()` |
| `generationProgress` | `number` (0–100) | `0` | `setGenerationProgress()` |
| `generationCancelled` | `boolean` | `false` | `setGenerationCancelled()` |

| Action | Behavior |
|--------|----------|
| `cancelGeneration()` | Sets `generationCancelled=true` + `isGenerating=false` atomically |

#### Advanced Features
| State | Type | Default | Setter |
|-------|------|---------|--------|
| `filenameColumn` | `string \| null` | `null` | `setFilenameColumn()` |
| `mixedMode` | `boolean` | `false` | `setMixedMode()` |
| `rowTypes` | `Record<string, number>` | `{}` | `setRowType(rowId, typeId)` |
| `sequentialConfig` | `SequentialConfig` | `{prefix:'TICKET-', start:1, step:1, field:'', enabled:false}` | `setSequentialConfig()` |
| `columnMerge` | `ColumnMergeConfig` | `{fields:[], separator:' - ', enabled:false, targetField:''}` | `setColumnMerge()` |

| Action | Behavior |
|--------|----------|
| `applySequentialNumbering()` | Fills `row.data[field]` with `${prefix}${paddedNum}` |
| `applyColumnMerge()` | Joins selected fields with separator into target field |

#### Undo/Redo
| State | Type | Default |
|-------|------|---------|
| `undoStack` | `UndoSnapshot[]` | `[]` |
| `redoStack` | `UndoSnapshot[]` | `[]` |

| Action | Behavior |
|--------|----------|
| `_pushUndoSnapshot()` | Save current rows+selection (disabled if >100 rows) |
| `undo()` | Swap current with top of undoStack |
| `redo()` | Swap current with top of redoStack |
| `canUndo()` | Returns `undoStack.length > 0` |
| `canRedo()` | Returns `redoStack.length > 0` |

#### Live Preview
| Action | Behavior |
|--------|----------|
| `liveEncodeRows()` | Auto-encode rows with all required fields, cap at 50 rows, respects `_typeId` for mixed mode |

#### Reset
| Action | Behavior |
|--------|----------|
| `resetAll()` | Reset to initial state + clear undo/redo |
| `goBack()` | Navigate to previous step, clear rows if changing type |

### CSV Import Pipeline

#### `importCSV(csvText, fieldNames)`
1. Strip UTF-8 BOM (`\uFEFF`) from Excel/Google Sheets exports
2. Split into lines
3. **3-tier header detection**:
   - **Tier 1**: Exact positional match — all fields match in same order
   - **Tier 2**: Partial match — >50% of columns match any field name
   - **Tier 3**: Header keyword — any non-numeric field matches a field name
4. Parse each data line with RFC 4180 `parseCSVLine()`
5. Map positional fields to `data: Record<string, string>`
6. Truncate each value to 4,000 chars
7. Skip blank lines, respect MAX_BULK_ROWS limit
8. Return `{ imported: number, skipped: number }`

#### `importCSVWithMapping(csvText, columnMapping, filenameColumn?)`
1. Strip UTF-8 BOM
2. Parse header row for column names
3. Skip header (always startIdx=1)
4. Map CSV columns to form fields using `columnMapping: { csvColName: formFieldName }`
5. Extract `_filename` from `filenameColumn` if provided
6. Return `{ imported: number, skipped: number }`

### RFC 4180 CSV Parser (`parseCSVLine()`)
- Handles quoted fields with commas: `"value, with, commas"`
- Handles escaped double-quotes: `"she said ""hello"""`
- Handles unquoted fields
- Trailing comma produces empty field

---

## 4. BulkQRForgeApp.tsx — Orchestrator

**File**: `src/components/qr/BulkQRForgeApp.tsx` · **672 lines**

### Sub-Components

| Component | Purpose |
|-----------|---------|
| `BulkErrorBoundary` | Class component — catches React errors, shows Try Again / Start Over |
| `StepIndicator` | 3-step progress bar (1. Type → 2. Data → 3. Get) |
| `BulkHeroHeader` | "Free Bulk QR Code Generator" heading + subtitle |
| `BulkSEOContent` | H2/H3 SEO content block (4 sections) |
| `BulkStepContent` | AnimatePresence page transitions between steps |
| `BulkFooter` | Sticky footer with privacy badge (hidden on download step) |
| `BulkBottomActionBar` | Mobile floating Download/Copy bar (appears when section scrolls away) |

### Hooks

| Hook | Purpose |
|------|---------|
| `useBulkKeyboardShortcuts()` | Ctrl+Enter (generate), Ctrl+S (download), Escape (back), / (search) |
| `useSessionPersistence()` | IndexedDB auto-save (debounced 2s) + restore on mount |

### Session Persistence Details

**Save Flow**:
```
Zustand subscribe → skip if isGenerating → debounce 2s → serialize to JSON
→ compare with lastSavedRef → skip if unchanged → await set(IDB_KEY, toSave)
→ on error: toast.warning('Session could not be saved — storage quota exceeded')
```

**Saved Data**:
- `selectedTypeId`, `selectedCategoryId`, `step`
- `rows` (max 5000, stripped of dataUrl, status forced to 'pending')
- `downloadFormat`, `downloadSize`, `errorCorrectionLevel`
- `filename`, `includeDate`
- `foregroundColor`, `backgroundColor`
- `pdfLayout`, `pdfGridSize`
- `qrMargin`

**NOT Saved** (regenerated on demand):
- `dataUrl`, `isGenerating`, `generationProgress`, `generationCancelled`
- `undoStack`, `redoStack`, `selectedRowIds`

**Restore Flow**:
```
Mount → get(IDB_KEY) → if session exists + current state is initial
→ restore all settings → addMultipleRowsWithDifferentData(rowsData)
→ toast.success('Previous session restored!')
```

### BulkBottomActionBar (Mobile)
- Fixed bottom bar with Copy + Download buttons
- Only shows on `lg:hidden` (mobile/tablet)
- Uses `IntersectionObserver` to detect when `[data-download-section]` scrolls out of view
- Slides up with Framer Motion animation
- Safe area: `pb-[max(0.75rem,env(safe-area-inset-bottom))]`

---

## 5. BulkCategoryGrid.tsx — Step 0a

**File**: `src/components/qr/BulkCategoryGrid.tsx` · **419 lines**

### Features
- **38 category cards** with icons, names, type counts, descriptions
- **16 popular type pills** (Website URL, Email, Phone, WhatsApp, Instagram, UPI, vCard 3.0/4.0, Calendar, WiFi, etc.)
- **Search input** with debounce (300ms)
- **Stagger animation** (0.03s per card)
- Lazy-loads QR_TYPES via `getQRTypes()` Proxy (defers 800KB)
- Imports only lightweight `CATEGORIES` from `qr-categories.ts` (5KB)

---

## 6. BulkTypeList.tsx — Step 0b

**File**: `src/components/qr/BulkTypeList.tsx` · **399 lines**

### Features
- Shows types for a selected category
- Search/filter within category
- Back button to return to category grid
- Type cards with icon, name, description
- Click → `setSelectedType(id)` → auto-navigates to Step 1
- Lazy-loaded via `next/dynamic` with spinner fallback

---

## 7. BulkDataEntry.tsx — Step 1 Engine

**File**: `src/components/qr/BulkDataEntry.tsx` · **2,836 lines**

### Sub-Components

| Component | Lines | Purpose |
|-----------|-------|---------|
| `validateField()` | 31–52 | Per-field validation (email, URL, phone, number, pattern) |
| `StatusIcon` | 56–101 | 6-state status icon (error, done, generating, queued, incomplete, pending) |
| `StatusDot` | 104–107 | Compact dot version |
| `CompactFieldInput` | 110–221 | Per-cell input with validation + touch tracking |
| `CSVImportSection` | 225–490 | CSV upload/paste + column mapper + filename column picker |
| `DesktopVirtualizedTable` | 494–730 | Virtualized row table with @tanstack/react-virtual |

### StatusIcon Priority Chain
```
error (hasErrors)  →  Red XCircle
done               →  Green CheckCircle2
generating         →  Pulsing Clock
hasRequiredMissing →  Amber AlertTriangle
isQueued (idx≥50)  →  Blue "⏳ Queued" Badge + Tooltip: "Will be generated on the Download step"
pending (default)  →  Gray Clock (40% opacity)
```

### Feature State Map

| Feature | State Variables |
|---------|----------------|
| #1 Repeat ×N | `showRepeatInput`, `repeatCount` |
| #2 Power Paste | `showPasteURLs`, `pasteURLsText` |
| #3 Smart CSV Column Picker | Built into `CSVImportSection` |
| #4 Filename Column | Built into `CSVImportSection` + `filenameColumn` |
| #5 Mixed Mode | `mixedMode`, `setMixedMode`, `rowTypes`, `setRowType` |
| #6 Drag-Drop CSV | `isDragOver` |
| #8 Enhanced Status | `StatusIcon` component |
| #9 Clear All | `showClearConfirm` (auto-dismiss 3s) |
| #10 Enhanced Delete | Row count in button |
| #11 Sort | `sortField`, `sortDir`, `showSortDropdown` |
| #13 Sequential Numbering | `showSequentialPanel` + `sequentialConfig` |
| #15 Quick Start | `handleQuickStart()` |
| #16 Google Sheets | `showGoogleSheets`, `googleSheetsUrl`, `googleSheetsLoading` |
| #17 Keyboard Shortcuts | `showShortcuts` + useEffect listener |
| #18 Column Merge | `showColumnMergePanel` + `columnMerge` |
| #19 Live Size Estimate | Computed from row count + format |
| #20 Undo/Redo | `undo()`, `redo()`, `canUndo()`, `canRedo()` |
| URL Sequencer | `showURLSequencer`, `sequencerBaseURL`, `sequencerParam`, etc. |

### Key Handlers

| Handler | What It Does |
|---------|-------------|
| `handleRepeatN()` | Calls `addMultipleRows(row.data, repeatCount)` |
| `handlePasteURLs()` | Maps pasted lines → `addMultipleRowsWithDifferentData(rowsData)` — O(N) |
| `handleCSVUpload()` | FileReader → `importCSV(text, fieldNames)` |
| `handleBatchRename()` | Updates all rows' first field with `${prefix}-${paddedIdx}` |
| `handleQuickStart()` | Creates example rows from selectedType's examples |
| `applySequentialNumbering()` | `store.applySequentialNumbering()` |
| `applyColumnMerge()` | `store.applyColumnMerge()` |

### Live Preview Encoding
```typescript
useEffect(() => {
  if (!selectedTypeId) return;
  if (useBulkStore.getState().isGenerating) return;
  if (rows.length > 50) return;  // Cap: skip for large datasets

  const timer = setTimeout(() => {
    liveEncodeRows();
  }, 300);  // Debounced 300ms
  return () => clearTimeout(timer);
}, [rows, selectedTypeId, liveEncodeRows]);
```

### Virtualized Table
- `useVirtualizer()` from `@tanstack/react-virtual`
- `estimateSize: () => 48` (48px per row)
- Renders only visible rows + overscan
- Each row: checkbox + # + StatusIcon + field inputs + actions

---

## 8. BulkDownloadPanel.tsx — Step 2 Engine

**File**: `src/components/qr/BulkDownloadPanel.tsx` · **2,101 lines**

### Local State

| State | Type | Purpose |
|-------|------|---------|
| `downloading` | `boolean` | ZIP download in progress |
| `copyMode` | `'image' \| 'raw' \| 'svg' \| 'base64' \| 'embed'` | Clipboard copy format |
| `downloadingSingle` | `string \| null` | Single-row download in progress |
| `showSizeEditor` | `boolean` | Custom size input open |
| `downloadingAllFormats` | `boolean` | All-formats download in progress |
| `pdfPaperSize` | `'a4' \| 'letter' \| 'legal'` | Paper size for PDF |
| `scannabilityMap` | `Record<string, boolean>` | QR scan verification results |
| `generationStartTime` | `number \| null` | For ETA calculation |
| `generationDone` | `boolean` | **Local** — different from store's `isGenerating` |

### Format Config

```typescript
FORMATS = [
  { key: 'png',              label: 'PNG',   icon: Image,     desc: 'Raster',  color: 'text-blue-500' },
  { key: 'jpg',              label: 'JPG',   icon: Image,     desc: 'Social',  color: 'text-amber-600' },
  { key: 'webp',             label: 'WebP',  icon: Globe,     desc: 'Modern',  color: 'text-emerald-500' },
  { key: 'png-transparent',  label: 'Trans.',icon: Eye,       desc: 'No BG',   color: 'text-violet-500' },
  { key: 'svg',              label: 'SVG',   icon: FileCode2, desc: 'Vector',  color: 'text-orange-500' },
  { key: 'pdf',              label: 'PDF',   icon: FileText,  desc: 'Print',   color: 'text-red-500' },
  { key: 'eps',              label: 'EPS',   icon: Palette,   desc: 'Pro',     color: 'text-purple-500' },
]
```

### Pixel Presets
```
256 (S) → 512 (M ★) → 1024 (L) → 2048 (XL) → 4096 (4K)
```

### PDF Grid Sizes
```
2×2 (4 QRs per page) → 3×3 (9) → 4×4 (16) → 6×6 (36)
```

### PDF Paper Sizes
```
A4 (210×297mm) → Letter (215.9×279.4mm) → Legal (215.9×355.6mm)
```

### `generateAll()` — Generation Engine

```
1. Get selectedType + rowsSnapshot
2. Mark all pending rows as 'generating' in one batch
3. Loop in parallel batches of PARALLEL_BATCH_SIZE (10):
   a. Check generationCancelled → break if true
   b. For each row in batch:
      - Skip if already done
      - Resolve row type (_typeId or global)
      - Check required fields
      - Encode data via rowType.encodeData()
      - Generate QR via generateQR() (async — benefits from parallelism)
      - Check generationCancelled again
      - Return { id, status, encodedContent } or { id, status: 'error', error }
   c. batchUpdateRowStatus(results) — single Zustand set()
   d. Update progress %
   e. yieldToMainThread()
4. Set generatedCount, setIsGenerating(false)
5. ✅ CRITICAL: Only setGenerationDone(true) if !generationCancelled
6. Scannability check: QRCode.create() for each done row
```

### `getRowFilename()` — Filename Generator

```
Priority 1: row._filename (from CSV) → sanitizeFilename()
Priority 2: Repeat Batch Detection:
    if validRows.length > 50 AND all have identical encodedContent:
      → ${baseFilename}-Bundle${bundleNumber}-Item${itemInBundle}
      → bundleNumber = floor(index / 50) + 1
      → itemInBundle = (index % 50) + 1
      → Example: menu-Bundle1-Item1.png ... menu-Bundle1-Item50.png
Priority 3: Sequential fallback:
    → ${baseFilename}-${index + 1}
```

### `addLabelToCanvas()` — Label Renderer

```typescript
function addLabelToCanvas(
  canvas: HTMLCanvasElement,
  labelText: string,
  fgColor: string = '#000000',
  bgColor: string = '#ffffff',
  preserveTransparency: boolean = false  // ← Critical parameter
): HTMLCanvasElement
```

**When `preserveTransparency=false`** (opaque formats):
1. Fill entire canvas with bgColor
2. Draw QR on top
3. Draw label text

**When `preserveTransparency=true`** (transparent PNG):
1. Draw QR first (alpha=0 pixels stay transparent)
2. Fill ONLY the label strip: `fillRect(0, canvas.height, width, 30)`
3. Draw label text on opaque strip
4. → Transparent QR pixels are NEVER overwritten

### `getLabelText()` — Label Text Source

| `labelSource` | Text |
|---------------|------|
| `'filename'` | `row._filename` or `${typePrefix}-${index+1}` |
| `'url'` | `row.encodedContent.substring(0, 50)` |
| `'data'` | First form field value |

### `handleDownload()` — ZIP Download

```
1. Create JSZip instance
2. Init verificationData[] array
3. Determine batch size: 5 (heavy) or 20 (raster)
4. Loop in batches:
   For each row:
     PNG:      toCanvas() + label + toDataURL()
     JPG:      toCanvas(white bg) + label + toBlob('jpeg', 0.92)
     WebP:     toCanvas() + label + toBlob('webp', 0.90)
     TransPNG: toCanvas(white bg) → pixel manipulation → label(preserveTransparency=true) → toBlob('png')
     SVG:      toString('svg') + XML text element injection
     PDF:      generatePdfBlob() (dynamic import jspdf)
     EPS:      generateEpsString() (PostScript generation)
5. Add each file to ZIP
6. Collect verification data per row
7. Yield to main thread between batches
8. If PDF + grid layout → generatePdfGridBlob() → add grid PDF
9. Add _VERIFICATION_CERTIFICATE.csv if data.length > 1
10. Add _ERROR_REPORT.csv if any error rows exist
11. zip.generateAsync({ streamFiles: true })
12. Browser download via <a> click
13. Toast: success or warning (if errors)
```

### `handleDownloadAllFormats()` — All 7 Formats ZIP

```
1. Create JSZip
2. For each row, create a folder named getRowFilename(row, i)
3. In each folder, generate all 7 format variants
4. Add Grid PDF for raster formats (PNG, JPG, WebP)
5. Add _VERIFICATION_CERTIFICATE.csv
6. Add _ERROR_REPORT.csv (if errors)
7. Download as ZIP
```

### `handleSingleDownload()` — Direct Download

```
1. Generate single QR in selected format
2. For PNG/JPG/WebP: create blob → URL.createObjectURL → <a> click
3. For SVG: create blob → download
4. For PDF: generatePdfBlob → download
5. For EPS: generateEpsString → download
6. Cleanup: URL.revokeObjectURL after 100ms
```

### Smart ZIP Naming
- Auto-populates filename from QR type's `filenamePrefix` when user first selects a type
- Only overrides if filename is still the default (`'qrforge-bulk'` or starts with `'qrforge-'`)
- Grid PDF: `${typeName}-grid-${gridSize}x${gridSize}${dateStr}.pdf`

### Progress Bar UI

```tsx
{(isGenerating || generationDone || (generationCancelled && generatedCount > 0)) && (
  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
    <motion.div
      className={generationDone ? 'bg-emerald' : generationCancelled ? 'bg-amber' : 'bg-emerald-dark'}
      animate={{ width: `${generationDone ? 100 : generationProgress}%` }}
    />
  </div>
  {generationDone ? '✓ Done — X generated' :
   generationCancelled ? '⚠ Cancelled — X of Y generated' :
   'Generating X/Y...'}
)}
```

### Scannability Score
After generation, verifies each QR can be reconstructed:
```typescript
for (const row of finalRows) {
  if (row.status === 'done' && row.encodedContent) {
    try { QRCode.create(row.encodedContent, { errorCorrectionLevel: ecc }); scanResults[row.id] = true; }
    catch { scanResults[row.id] = false; }
  }
}
```
Display: "X/Y scannable (Z%)"

---

## 9. BulkQRPreview.tsx — Live Preview

**File**: `src/components/qr/BulkQRPreview.tsx` · **675 lines**

### `usePreviewImages()` Hook

```typescript
function usePreviewImages(
  rows: Array<{ id: string; encodedContent: string; status: string }>,
  maxImages: number = 12
)
```

- Generates `dataUrl` for up to 12 preview images on-the-fly
- Uses `QRCode.toDataURL()` at 256px (small for performance)
- Skips already-generated or in-progress images
- `generatingRef: Set<string>` prevents duplicate generation
- Returns `imageMap: Record<string, string>` (rowId → dataUrl)

### Preview Modes

| Mode | When | Layout |
|------|------|--------|
| **Compact** | Mobile Step 1 | `max-h-[120px]` strip below data entry |
| **Full** | Desktop Step 1 | Right 40% sidebar |
| **Showcase** | Step 2 (download) | Large hero with gradient background |

### Scan Test
- "Scan Test: PASSED ✅" / "FAILED ❌" per row
- Uses `QRCode.create()` to verify QR matrix can be reconstructed

---

## 10. Feature Inventory (34 Implemented)

| # | Feature | Component | Description |
|---|---------|-----------|-------------|
| 1 | Repeat ×N | BulkDataEntry | Duplicate any row N times (1–500) |
| 2 | Power Paste | BulkDataEntry | Paste 500+ URLs, O(N) batch add |
| 3 | Smart CSV Column Picker | BulkDataEntry | Map CSV columns → form fields |
| 4 | Filename from CSV | BulkDataEntry + BulkDownloadPanel | `_filename` column in CSV → filename in ZIP |
| 5 | Mixed QR Types | BulkDataEntry + bulk-store | Per-row `_typeId` for different QR types in one batch |
| 6 | Drag-Drop CSV | BulkDataEntry | Drop .csv file onto data table |
| 7 | Add 100 Rows | BulkDataEntry | Quick-add 100 empty rows |
| 8 | Enhanced Status Icons | BulkDataEntry | 6-state status: error/done/generating/queued/incomplete/pending |
| 9 | Enhanced Clear All | BulkDataEntry | Confirmation + keyboard shortcut |
| 10 | Enhanced Delete | BulkDataEntry | Shows row count in delete button |
| 11 | Sort by Field | BulkDataEntry | Sort rows by any field ascending/descending |
| 12 | Search/Filter | BulkDataEntry | Filter visible rows by search query |
| 13 | Sequential Numbering | BulkDataEntry | Auto-fill `${prefix}${paddedNum}` |
| 14 | Batch Rename | BulkDataEntry | Rename all rows with prefix + number |
| 15 | Quick Start | BulkDataEntry | Pre-fill example data from selectedType |
| 16 | Google Sheets Import | BulkDataEntry | URL → CSV conversion (planned) |
| 17 | Keyboard Shortcuts | BulkDataEntry + BulkQRForgeApp | Ctrl+Z, Ctrl+Shift+Z, Ctrl+A, Delete, /, ? |
| 18 | Column Merge | BulkDataEntry | Join multiple fields with separator |
| 19 | Live Size Estimate | BulkDataEntry | Estimated file size for current rows |
| 20 | Undo/Redo | bulk-store | 30-snapshot history (disabled >100 rows) |
| 21 | 7 Download Formats | BulkDownloadPanel | PNG, JPG, WebP, Transparent PNG, SVG, PDF, EPS |
| 22 | PDF Grid Layouts | BulkDownloadPanel | 2×2, 3×3, 4×4, 6×6 on A4/Letter/Legal |
| 23 | Label Mode | BulkDownloadPanel | Print text below QR for offline identification |
| 24 | QR Margin/Quiet Zone | BulkDownloadPanel | 0–5 modules (default 4, spec-compliant) |
| 25 | Verification Certificate | BulkDownloadPanel | `_VERIFICATION_CERTIFICATE.csv` in every ZIP |
| 26 | Error Report | BulkDownloadPanel | `_ERROR_REPORT.csv` if any errors |
| 27 | Bundle Naming | BulkDownloadPanel | `name-Bundle1-Item1` for 50+ identical QRs |
| 28 | Smart ZIP Naming | BulkDownloadPanel | Auto-populate from type's filenamePrefix |
| 29 | Cancel Generation | BulkDownloadPanel | Amber "⚠ Cancelled" with accurate count |
| 30 | Scannability Score | BulkDownloadPanel | X/Y scannable (Z%) after generation |
| 31 | Session Persistence | BulkQRForgeApp | IndexedDB auto-save/restore (2s debounce) |
| 32 | Virtualized Table | BulkDataEntry | @tanstack/react-virtual for 500+ rows |
| 33 | Queued Badge | BulkDataEntry | "⏳ Queued" for rows beyond index 50 |
| 34 | Mobile Action Bar | BulkQRForgeApp | Floating Copy/Download bar (lg:hidden) |

---

## 11. Bug Fixes & Security Patches (8)

| # | Bug | Severity | File | Fix |
|---|-----|----------|------|-----|
| 1 | Transparent PNG + Label destroys transparency | 🔴 Critical | BulkDownloadPanel.tsx | `preserveTransparency=true` — draw QR first, fill only label strip |
| 2 | Cancel Generation shows false "Done" | 🔴 Critical | BulkDownloadPanel.tsx | `generationCancelled` guard before `setGenerationDone(true)` + amber UI |
| 3 | Power Paste O(N²) freeze | 🟠 High | BulkDataEntry.tsx + bulk-store.ts | `addMultipleRowsWithDifferentData()` — single `set()` call |
| 4 | IndexedDB quota exceeded silent failure | 🟡 Medium | BulkQRForgeApp.tsx | `toast.warning()` with actionable message |
| 5 | EPS/PDF memory crash | 🔴 Critical | BulkDownloadPanel.tsx | Split download loops — raster (batch 20) vs heavy (batch 5) |
| 6 | CSV header false positive | 🟠 High | bulk-store.ts | 3-tier header detection (exact, partial >50%, keyword) |
| 7 | UTF-8 BOM in CSV | 🟡 Medium | bulk-store.ts | Strip `\uFEFF` from first character |
| 8 | dataUrl stored in bulk state | 🔴 Critical | bulk-store.ts | `batchUpdateRowStatus()` always sets `dataUrl: null` |

### Security Measures
- `crypto.randomUUID()` for all row IDs
- `truncateField()` max 4,000 chars per field
- `sanitizeFilename()` — alphanumeric + `-_.` only
- CSV file size limit: 5MB
- CSV row limit: 10,000
- No `sanitizeInput()` — QR data is binary, React auto-escapes
- No styled-jsx (causes HMR errors in Next.js 16)

---

## 12. Performance Architecture

### Memory Protection
| Strategy | Implementation |
|----------|---------------|
| No dataUrl in state | `batchUpdateRowStatus()` always nulls dataUrl |
| Just-in-time preview | `usePreviewImages()` — max 12 small (256px) images |
| Heavy format batching | PDF/EPS: batch 5 (vs raster: batch 20) |
| Yield to main thread | `setTimeout(resolve, 0)` between batches |
| Undo disabled for large sets | Rows >100 → `_pushUndoSnapshot()` returns early |
| Live encode cap | Only first 50 rows auto-encoded in Step 1 |
| Lazy type loading | `next/dynamic` for BulkTypeList (800KB QR_TYPES) |
| Lightweight category import | `qr-categories.ts` (5KB) vs `qr-types.ts` (821KB) |

### Batch Operations
| Operation | Before Fix | After Fix |
|-----------|-----------|-----------|
| Power Paste 500 URLs | 500× `addRowWithDefaults()` = O(N²) | 1× `addMultipleRowsWithDifferentData()` = O(N) |
| Session restore | N× `addRowWithDefaults()` = O(N²) | 1× `addMultipleRowsWithDifferentData()` = O(N) |
| Status update | Individual `updateRowStatus()` | `batchUpdateRowStatus()` with Map lookup |

### Rendering
| Strategy | Implementation |
|----------|---------------|
| Virtualized table | `@tanstack/react-virtual` (estimateSize: 48px) |
| AnimatePresence | Smooth step transitions with Framer Motion |
| Debounced search | 300ms on category/type search |
| Debounced session save | 2000ms on IndexedDB writes |
| Conditional rendering | Steps not visible are unmounted |

---

## 13. Session Persistence (IndexedDB)

**Key**: `qrforge-bulk-session`

### Save
- Trigger: Zustand `subscribe()` on any state change
- Skip: During `isGenerating`
- Debounce: 2 seconds
- Dedup: Compare JSON with `lastSavedRef` — skip if identical
- Error: `toast.warning('Session could not be saved — storage quota exceeded')` with 5s duration
- Max rows: 5,000 (IndexedDB has no 5MB localStorage limit)

### Restore
- Trigger: `useEffect([], [])` on component mount (once)
- Guard: Only restores if `step === 'choose-type' && selectedTypeId === null`
- Rows restored via `addMultipleRowsWithDifferentData()` — O(N)
- Status forced to `'pending'` (dataUrls not saved)
- Toast: `toast.success('Previous session restored!')` with row count

---

## 14. Download Format Deep-Dive

### PNG (Opaque)
```
QRCode.toCanvas(content, {width, margin, color}) → addLabelToCanvas() → toDataURL('image/png') → base64
```

### JPG
```
QRCode.toCanvas(content, {width, margin, color: {light: '#ffffff'}}) → addLabelToCanvas() → toBlob('image/jpeg', 0.92) → ArrayBuffer
```

### WebP
```
QRCode.toCanvas(content, {width, margin, color}) → addLabelToCanvas() → toBlob('image/webp', 0.90) → ArrayBuffer
```

### Transparent PNG
```
QRCode.toCanvas(content, {width, margin, color: {light: '#ffffff'}}) → drawImage to tCanvas
→ getImageData → pixel manipulation:
  whiteness > 0.94 → alpha = 0 (fully transparent)
  whiteness > 0.5  → alpha = gradient based on distance to foreground color
  else → alpha = 255 (keep foreground)
→ putImageData → addLabelToCanvas(preserveTransparency=true) → toBlob('image/png') → ArrayBuffer
```

### SVG
```
QRCode.toString(content, {type: 'svg', margin}) → string
→ If includeLabel: parse SVG dimensions, increase height by 30px, inject <text> element
→ Return string
```

### PDF (Single)
```
Dynamic import('jspdf') → new jsPDF() → addImage(QR dataUrl) → add label text if enabled → output('blob')
```

### PDF (Grid)
```
Calculate cells per page (gridSize × gridSize) → for each page:
  for each cell: addImage(QR dataUrl, x, y, cellW, cellH) + optional label text
→ output('blob')
```

### EPS
```
QRCode.create(content, {errorCorrectionLevel}) → get QR matrix
→ Generate PostScript string: header + module rectangles + footer
```

---

## 15. CSV Import Pipeline

```
Upload .csv / Paste text / Drag-drop
    │
    ▼
Strip UTF-8 BOM (\uFEFF)
    │
    ▼
Split lines → parseCSVLine() per line (RFC 4180)
    │
    ▼
3-Tier Header Detection:
  Tier 1: Exact positional match (all fields, same order)
  Tier 2: Partial match (>50% of columns match field names)
  Tier 3: Header keyword (any non-numeric field matches)
    │
    ▼
If Smart Column Picker:
  Show CSV columns → user maps to form fields
  Optional: select filename column
  → importCSVWithMapping(text, columnMapping, filenameColumn)
Else:
  → importCSV(text, fieldNames)
    │
    ▼
Create BulkRow[] with truncated fields
  _filename set if filenameColumn provided
    │
    ▼
Append to store.rows (single set() call)
    │
    ▼
Return { imported, skipped }
```

---

## 16. Label Mode Deep-Dive

### 3 Label Sources
| Source | Text | Example |
|--------|------|---------|
| `filename` | `_filename` or `${typePrefix}-${index}` | `menu-1`, `wifi-Bundle2-Item3` |
| `url` | `encodedContent.substring(0, 50)` | `https://example.com/very-long-url...` |
| `data` | First form field value | `John Smith`, `Acme Corp` |

### Canvas Label Rendering
- Label height: 30px below QR code
- Font size: `max(12, round(canvas.width / 35))` px
- Text alignment: center
- Truncation: While `measureText() > maxWidth - 16`, remove last 4 chars + add `...`

### SVG Label Rendering
- Parse SVG `width`/`height` attributes
- Increase SVG height by 30px
- Inject `<text x="50%" y="${svgHeight + 20}" text-anchor="middle">` before `</svg>`
- Escape `&`, `<`, `>` in label text

### PDF Label Rendering
- After adding QR image, add text below at `(pageWidth/2, y + qrHeight + 15)`

---

## 17. Transparent PNG Deep-Dive

### Why Not Just Use `color: { light: '#00000000' }`?
The `qrcode` library misinterprets `#00000000` as black. It only supports 6-char hex colors.

### Solution: White-to-Transparent Pixel Manipulation
1. Render QR with white background (`#ffffff`)
2. Copy to new canvas
3. Get `ImageData` → iterate every pixel:
   - **whiteness > 0.94**: `alpha = 0` (fully transparent — background pixels)
   - **whiteness > 0.5**: `alpha = gradient` based on Euclidean distance to foreground color (anti-aliased edges)
   - **else**: `alpha = 255` (keep foreground)
4. Put modified ImageData back

### Label + Transparent PNG
When `includeLabel=true` AND format is `png-transparent`:
- `addLabelToCanvas(canvas, text, fg, '#ffffff', preserveTransparency=true)`
- QR drawn first (transparent pixels preserved)
- Label strip (30px) filled with white
- Text drawn on opaque strip

---

## 18. Enterprise ZIP Contents

### Single-Format ZIP
```
filename.zip
├── qr-code-1.png (or .jpg, .svg, .pdf, .eps, .webp)
├── qr-code-2.png
├── ...
├── qr-code-N.png
├── _VERIFICATION_CERTIFICATE.csv    ← Always (if >0 rows)
└── _ERROR_REPORT.csv                ← Only if errors exist
```

### Grid PDF ZIP
```
filename.zip
├── menu-grid-3x3.pdf                ← Grid layout
├── _VERIFICATION_CERTIFICATE.csv
└── _ERROR_REPORT.csv (if errors)
```

### All-Formats ZIP
```
filename-all-formats.zip
├── qr-code-1/
│   ├── qr-code-1.png
│   ├── qr-code-1.jpg
│   ├── qr-code-1.webp
│   ├── qr-code-1.png (transparent)
│   ├── qr-code-1.svg
│   ├── qr-code-1.pdf
│   └── qr-code-1.eps
├── qr-code-2/
│   └── ... (same 7 formats)
├── menu-grid-3x3.png.pdf
├── menu-grid-3x3.jpg.pdf
├── menu-grid-3x3.webp.pdf
├── _VERIFICATION_CERTIFICATE.csv
└── _ERROR_REPORT.csv (if errors)
```

### Verification Certificate Format
```csv
Filename,Encoded Content,Status,Generated At
"menu-1","https://example.com",OK,2026-06-04T13:30:00Z
"menu-2","https://example.org",OK,2026-06-04T13:30:01Z
"menu-3","invalid-url",FAILED,2026-06-04T13:30:02Z
```

### Error Report Format
```csv
Row Number,Filename,Error Message,Raw Data
3,"Row 3","Missing required fields","{""url"":""""}"
7,"menu-7","Empty encoded content","{""url"":""not-a-url""}"
```

---

## 19. Keyboard Shortcuts

### Global (BulkQRForgeApp)
| Shortcut | Action |
|----------|--------|
| `Ctrl+Enter` | Generate QR codes |
| `Ctrl+S` | Download ZIP (Step 2 only) |
| `Ctrl+C` | Copy QR data (Step 2, no text selected) |
| `Escape` | Go back one step |
| `/` | Focus search (Step 0) |

### Step 1 (BulkDataEntry)
| Shortcut | Action |
|----------|--------|
| `Ctrl+Z` | Undo |
| `Ctrl+Shift+Z` | Redo |
| `Ctrl+A` | Select all rows (not in input) |
| `Delete` | Delete selected rows (not in input) |
| `Ctrl+Shift+Delete` | Clear all rows |
| `?` | Show keyboard shortcuts help |

---

## 20. Constants & Limits

| Constant | Value | Where |
|----------|-------|-------|
| `MAX_BULK_ROWS` | 500 | bulk-store.ts |
| `MAX_CSV_FILE_SIZE` | 5MB | bulk-store.ts |
| `MAX_FIELD_LENGTH` | 4,000 | bulk-store.ts |
| `MAX_CSV_ROWS` | 10,000 | bulk-store.ts |
| `MAX_UNDO_HISTORY` | 30 | bulk-store.ts |
| `MAX_SAVED_ROWS` | 5,000 | BulkQRForgeApp.tsx |
| Live encode cap | 50 rows | BulkDataEntry.tsx |
| Preview images | 12 max | BulkQRPreview.tsx |
| Preview image size | 256px | BulkQRPreview.tsx |
| Generation batch | 10 parallel | BulkDownloadPanel.tsx |
| Raster download batch | 20 | BulkDownloadPanel.tsx |
| Heavy format batch | 5 | BulkDownloadPanel.tsx |
| Session save debounce | 2,000ms | BulkQRForgeApp.tsx |
| Live encode debounce | 300ms | BulkDataEntry.tsx |
| Label height | 30px | BulkDownloadPanel.tsx |
| Label font size | `max(12, canvas.width/35)` | BulkDownloadPanel.tsx |
| Transparent whiteness threshold | 0.94 | BulkDownloadPanel.tsx |
| Bundle size (naming) | 50 | BulkDownloadPanel.tsx |
| Clear confirm auto-dismiss | 3,000ms | BulkDataEntry.tsx |
| JPG quality | 0.92 | BulkDownloadPanel.tsx |
| WebP quality | 0.90 | BulkDownloadPanel.tsx |
| QR margin range | 0–5 modules | bulk-store.ts |
| QR margin default | 4 modules | bulk-store.ts |

---

## 21. Pending / Planned Features

| # | Feature | Status | Description |
|---|---------|--------|-------------|
| 1 | Grid PDF Label on canvas | 🔲 Planned | Print label text below each QR in grid cells (canvas rendering) |
| 2 | URL Sequencer / UTM Builder | 🔲 Partial | UI state exists (`showURLSequencer`, `sequencerBaseURL`, etc.), handler not wired |
| 3 | Google Sheets Import | 🔲 Partial | UI exists (`showGoogleSheets`, `googleSheetsUrl`), handler shows placeholder toast |
| 4 | Smart ZIP naming (type+count+date) | 🔲 Partial | Type prefix works; count+date only in grid PDF filename |
| 5 | Bulk Password Protection | 🔲 Planned | AES-256 per-row encryption |
| 6 | Batch Edit Selected | 🔲 Planned | Multi-row field update |
| 7 | Custom QR Styles in Bulk | 🔲 Planned | Apply dot/frame styles from Customize tool |

---

*Bulk QR Architecture — complete A-to-Z document. Every component, function, feature, fix, and data flow documented as-implemented.*
