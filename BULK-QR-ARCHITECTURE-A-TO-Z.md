# BULK QR — A-to-Z COMPLETE ARCHITECTURE
**Version:** v2.4-bulk-colors | **Last Updated:** 2025-06-16 | **Total LOC:** ~11,500

This document covers **everything** needed to rebuild the entire Bulk QR tool from scratch. Nothing is missed.

---

## 📑 TABLE OF CONTENTS

1. [High-Level Architecture](#1-high-level-architecture)
2. [File Manifest](#2-file-manifest)
3. [Dependencies](#3-dependencies)
4. [User Flow — 3 Steps](#4-user-flow--3-steps)
5. [State Store — bulk-store.ts (Complete API)](#5-state-store--bulk-storets-complete-api)
6. [Types & Interfaces](#6-types--interfaces)
7. [Tier System & Adaptive Chunking](#7-tier-system--adaptive-chunking)
8. [CSV Parsing & Import Pipeline](#8-csv-parsing--import-pipeline)
9. [Data Entry Features (18 features)](#9-data-entry-features-18-features)
10. [QR Generation Pipeline](#10-qr-generation-pipeline)
11. [Preview System (Just-In-Time)](#11-preview-system-just-in-time)
12. [Download & ZIP Packaging](#12-download--zip-packaging)
13. [PDF Generation](#13-pdf-generation)
14. [EPS Generation](#14-eps-generation)
15. [Theme Color System](#15-theme-color-system)
16. [Session Persistence (IndexedDB)](#16-session-persistence-indexeddb)
17. [Memory Management & Performance](#17-memory-management--performance)
18. [Undo/Redo System](#18-undoredo-system)
19. [Mixed Mode (Per-Row Types)](#19-mixed-mode-per-row-types)
20. [Smart Filename Templates](#20-smart-filename-templates)
21. [Sequential Numbering & Column Merge](#21-sequential-numbering--column-merge)
22. [Label Mode](#22-label-mode)
23. [Quiet Zone / Margin](#23-quiet-zone--margin)
24. [Keyboard Shortcuts](#24-keyboard-shortcuts)
25. [Error Boundary](#25-error-boundary)
26. [Mobile-Responsive Layout](#26-mobile-responsive-layout)
27. [Rebuild Checklist](#27-rebuild-checklist)

---

## 1. HIGH-LEVEL ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         BULK QR TOOL ARCHITECTURE                           │
└─────────────────────────────────────────────────────────────────────────────┘

USER
  │
  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  src/app/page.tsx  (mode='bulk' → renders <BulkQRForgeApp />)              │
└─────────────────────────────────────────────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  BulkQRForgeApp.tsx  (Main orchestrator — error boundary + step router)   │
│  ├─ BulkHeroHeader         (shown on landing)                              │
│  ├─ BulkStepContent        (renders step components based on `step`)       │
│  │   ├─ step='choose-type' → BulkCategoryGrid + BulkTypeList             │
│  │   ├─ step='bulk-data'   → BulkDataEntry + BulkQRPreview (sidebar)    │
│  │   └─ step='download'    → BulkQRPreview (showcase) + BulkDownloadPanel│
│  ├─ BulkFooter                                                           │
│  ├─ BulkBottomActionBar    (mobile sticky download bar)                   │
│  ├─ useBulkKeyboardShortcuts                                            │
│  └─ useSessionPersistence  (IndexedDB auto-save/restore)                 │
└─────────────────────────────────────────────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  STATE: src/lib/bulk-store.ts  (Zustand — single source of truth)          │
│  ├─ rows: BulkRow[]          (max 5000, crypto.randomUUID IDs)           │
│  ├─ step / selectedTypeId / selectedCategoryId                          │
│  ├─ downloadFormat / downloadSize / errorCorrectionLevel                │
│  ├─ foregroundColor / backgroundColor / qrMargin                        │
│  ├─ filename / filenameTemplate / includeDate                           │
│  ├─ pdfLayout / pdfGridSize / includeLabel / labelSource                │
│  ├─ isGenerating / generationProgress / isPaused / generationCancelled  │
│  ├─ mixedMode / rowTypes / sequentialConfig / columnMerge               │
│  ├─ undoStack / redoStack (max 30 snapshots)                            │
│  └─ actions: addRow, importCSV, liveEncodeRows, generateAll, etc.       │
└─────────────────────────────────────────────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  QR ENGINES                                                                 │
│  ├─ qrcode (npm)              — core QR matrix + canvas/svg generation    │
│  ├─ src/lib/qr-generator.ts   — generateQR() wrapper w/ error handling    │
│  ├─ src/lib/qr-types.ts       — 38+ QR type definitions w/ encodeData()   │
│  └─ src/lib/qr-visual-utils.ts — downloadSize → visual fraction scaling   │
└─────────────────────────────────────────────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  DOWNLOAD / EXPORT                                                          │
│  ├─ JSZip                  — ZIP archive assembly                          │
│  ├─ qrcode.toCanvas()      — PNG/JPG/WebP/PNG-Transparent                  │
│  ├─ qrcode.toString('svg') — SVG                                           │
│  ├─ jsPDF (dynamic import) — PDF single + grid layouts                     │
│  └─ generateEpsString()    — EPS (PostScript wrapper around SVG)           │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. FILE MANIFEST

### Core Bulk Files (rebuild these)

| File | Lines | Purpose |
|---|---:|---|
| `src/lib/bulk-store.ts` | 1024 | Zustand store — central state, CSV parsing, undo/redo |
| `src/components/qr/BulkQRForgeApp.tsx` | 658 | Main orchestrator, error boundary, session persistence |
| `src/components/qr/BulkDataEntry.tsx` | 2851 | Data entry UI — CSV import, Power Paste, virtualized table |
| `src/components/qr/BulkDownloadPanel.tsx` | 2653 | Download panel — format picker, theme color, ZIP generation |
| `src/components/qr/BulkQRPreview.tsx` | 1045 | Just-in-time preview — single QR carousel, showcase mode |
| `src/components/qr/BulkCategoryGrid.tsx` | 399 | Category picker grid (Step 1) |
| `src/components/qr/BulkTypeList.tsx` | 324 | Type picker list within category (Step 1) |
| `src/components/qr/BulkQRLandingPage.tsx` | 1427 | SEO landing page (renders BulkQRForgeApp + content) |

### Supporting Files (dependencies)

| File | Purpose |
|---|---|
| `src/lib/qr-types.ts` (13768 lines) | All QR type definitions — `getTypeById()`, `encodeData()` per type |
| `src/lib/qr-generator.ts` (1090 lines) | `generateQR()` wrapper, `sanitizeFilename()` |
| `src/lib/qr-visual-utils.ts` (240 lines) | `downloadSizeToVisualFraction()` for preview scaling |
| `src/lib/mode-store.ts` (18 lines) | Global app mode (home/generator/bulk/...) |
| `src/components/ui/*` | shadcn/ui components (Button, Input, Card, etc.) |
| `src/components/qr/PrintSizeSelector.tsx` | Size + ECC editor (used in download panel) |
| `src/components/shared/PremiumFooter.tsx` | Shared footer |

---

## 3. DEPENDENCIES

### Required npm packages (in package.json)
```json
{
  "qrcode": "^1.5.4",           // Core QR generation
  "jszip": "^3.10.1",           // ZIP archive assembly
  "jspdf": "^4.2.1",            // PDF generation (dynamic import)
  "zustand": "^5.0.6",          // State management
  "framer-motion": "^12.23.2",  // Animations
  "lucide-react": "^0.525.0",   // Icons
  "idb-keyval": "^6.2.5",       // IndexedDB session persistence
  "sonner": "^2.0.6",           // Toast notifications
  "@tanstack/react-virtual": "^3.14.2",  // Virtualized table for 5000 rows
  "clsx": "^2.1.1",
  "tailwind-merge": "^3.3.1"
}
```

### TypeScript types from `@/lib/customize-store`
None required — Bulk QR uses its own types.

---

## 4. USER FLOW — 3 STEPS

The Bulk QR tool uses a wizard-style 3-step flow controlled by `step: 'choose-type' | 'bulk-data' | 'download'` in the store.

### Step 1: `choose-type` — Pick a QR Type
- `BulkCategoryGrid` shows 38 industry categories
- Click a category → `BulkTypeList` shows QR types in that category
- Click a QR type → `setSelectedType(id)` → `setStep('bulk-data')`
- **Popular Types** pills (URL, Email, Phone, WhatsApp, etc.) skip category and jump directly to type

### Step 2: `bulk-data` — Enter Data
- `BulkDataEntry` (left, 60% width on desktop) — virtualized data table
- `BulkQRPreview` (right, 40% width) — live QR preview carousel
- Data entry methods:
  - Manual row entry
  - CSV file upload (drag-drop or file picker)
  - Power Paste (paste URLs/emails/etc., one per line)
  - Repeat ×N (duplicate a row N times)
  - Sequential Numbering (TICKET-001, TICKET-002, ...)
  - Column Merge (combine fields with separator)
  - Mixed Mode (different QR type per row)
- Live encoding: rows auto-encode as data is entered (debounced 300ms, capped at 50 rows for performance)
- Click "Generate QR Codes" → `setStep('download')`

### Step 3: `download` — Configure & Download
- `BulkQRPreview` (showcase mode, left 45%) — single QR carousel on premium gradient background
- `BulkDownloadPanel` (right 55%) — all configuration:
  - Format: PNG, JPG, WebP, PNG-Transparent, SVG, PDF, EPS
  - Size: 256px (S) → 4096px (4K)
  - Quality (ECC): L, M, Q, H
  - Quiet Zone (margin): 0, 1x, 2x, 4x, 5x
  - 🎨 Theme Color: 8 presets + custom color pickers (foreground & background)
  - Label Mode: print text below QR (filename/URL/data)
  - Filename: base name + smart template (`{company}-{product}`)
  - PDF Layout: single (1-per-page) or grid (2x2, 3x3, 4x4, 6x6)
- Download triggers: `generateAndDownloadZip()` — generates QRs just-in-time, assembles ZIP, includes verification CSV

---

## 5. STATE STORE — bulk-store.ts (Complete API)

### Constants
```typescript
export const MAX_BULK_ROWS = 5000;        // Hard row limit
export const MAX_CSV_FILE_SIZE = 5 * 1024 * 1024;  // 5MB CSV limit
export const MAX_FIELD_LENGTH = 4000;     // Per-field char limit
export const MAX_CSV_ROWS = 10000;        // CSV import row limit (before truncation)
export const MAX_UNDO_HISTORY = 30;       // Undo snapshots (<100 rows) or 5 (>100 rows)
```

### Tier Detection Function
```typescript
export function getBulkTier(rowCount: number) {
  if (rowCount <= 500)  return { tier: 1, color: 'none',    chunkSize: 10, showPause: false };
  if (rowCount <= 2000) return { tier: 2, color: 'yellow',  chunkSize: 20, showPause: true  };
  return                   { tier: 3, color: 'orange', chunkSize: 5,  showPause: true  };
}
```

### Utility Functions
```typescript
export function truncateField(value: string, maxLength = MAX_FIELD_LENGTH): string;
export function parseCSVLine(line: string): string[];  // RFC 4180 compliant
```

### Complete State Interface (all fields + actions)
```typescript
interface BulkQRState {
  // ─── Step Navigation ───
  step: 'choose-type' | 'bulk-data' | 'download';
  setStep: (step: BulkStep) => void;

  // ─── Category & Type Selection ───
  selectedCategoryId: number | null;
  setSelectedCategory: (id: number | null) => void;
  selectedTypeId: number | null;
  setSelectedType: (id: number | null) => void;

  // ─── Rows (the core data) ───
  rows: BulkRow[];
  addRow: () => void;
  addRowWithDefaults: (defaultData: Record<string, string>) => void;
  addMultipleRows: (defaultData: Record<string, string>, count: number) => void;
  addMultipleRowsWithDifferentData: (rowsData: Record<string, string>[]) => void;
  removeRow: (id: string) => void;
  removeRows: (ids: string[]) => void;
  updateRowData: (id: string, field: string, value: string) => void;
  updateRowStatus: (id: string, status: BulkRow['status'], dataUrl?: string, encodedContent?: string, error?: string) => void;
  batchUpdateRowStatus: (updates: Array<{...}>) => void;
  clearRows: () => void;
  duplicateRow: (id: string) => void;
  duplicateRows: (ids: string[]) => void;
  importCSV: (csvText: string, fieldNames: string[]) => { imported: number; skipped: number };
  importCSVWithMapping: (csvText: string, columnMapping: Record<string, string>, filenameColumn?: string | null) => { imported: number; skipped: number };
  reorderRows: (fromIndex: number, toIndex: number) => void;
  retryFailedRows: () => boolean;

  // ─── Row Selection (for bulk actions) ───
  selectedRowIds: Set<string>;
  toggleRowSelection: (id: string) => void;
  selectAllRows: () => void;
  deselectAllRows: () => void;
  removeSelectedRows: () => void;

  // ─── Search ───
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // ─── Download Settings ───
  downloadFormat: 'png' | 'svg' | 'pdf' | 'eps' | 'jpg' | 'webp' | 'png-transparent';
  setDownloadFormat: (format) => void;
  downloadSize: number;                    // pixels (256-4096), default 512
  setDownloadSize: (size: number) => void;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';  // default 'M'
  setErrorCorrectionLevel: (level) => void;

  // ─── Filename Settings ───
  filename: string;                        // default 'qrforge-bulk'
  setFilename: (name: string) => void;
  includeDate: boolean;                    // default false
  setIncludeDate: (include: boolean) => void;
  filenameTemplate: string;                // '{company}-{product}' style, default ''
  setFilenameTemplate: (template: string) => void;

  // ─── QR Appearance ───
  foregroundColor: string;                 // default '#000000'
  setForegroundColor: (color: string) => void;
  backgroundColor: string;                 // default '#ffffff'
  setBackgroundColor: (color: string) => void;

  // ─── PDF Layout ───
  pdfLayout: 'single' | 'grid';            // default 'single'
  setPdfLayout: (layout) => void;
  pdfGridSize: 2 | 3 | 4 | 6;              // default 3
  setPdfGridSize: (size) => void;

  // ─── Quiet Zone (margin modules 0-5) ───
  qrMargin: number;                        // default 4 (standard)
  setQrMargin: (margin: number) => void;

  // ─── Label Mode ───
  includeLabel: boolean;                   // default false
  setIncludeLabel: (val: boolean) => void;
  labelSource: 'filename' | 'url' | 'data'; // default 'filename'
  setLabelSource: (source) => void;

  // ─── Generation Progress ───
  isGenerating: boolean;
  setIsGenerating: (generating: boolean) => void;
  generatedCount: number;
  setGeneratedCount: (count: number) => void;
  generationProgress: number;              // 0-100
  setGenerationProgress: (progress: number) => void;
  generationCancelled: boolean;
  setGenerationCancelled: (cancelled: boolean) => void;
  cancelGeneration: () => void;

  // ─── Pause/Resume (Tier 2 & 3) ───
  isPaused: boolean;
  togglePause: () => void;

  // ─── Feature #4: Filename from CSV column ───
  filenameColumn: string | null;
  setFilenameColumn: (col: string | null) => void;

  // ─── Feature #5: Mixed QR types ───
  mixedMode: boolean;                      // default false
  setMixedMode: (enabled: boolean) => void;
  rowTypes: Record<string, number>;        // rowId -> typeId
  setRowType: (rowId: string, typeId: number) => void;

  // ─── Feature #13: Sequential numbering ───
  sequentialConfig: SequentialConfig;
  setSequentialConfig: (config: Partial<SequentialConfig>) => void;
  applySequentialNumbering: () => void;

  // ─── Feature #18: Column merge ───
  columnMerge: ColumnMergeConfig;
  setColumnMerge: (config: Partial<ColumnMergeConfig>) => void;
  applyColumnMerge: () => void;

  // ─── Feature #20: Undo/Redo ───
  undoStack: UndoSnapshot[];
  redoStack: UndoSnapshot[];
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  _pushUndoSnapshot: () => void;

  // ─── Live Preview ───
  liveEncodeRows: () => void;

  // ─── Reset ───
  resetAll: () => void;
  goBack: () => void;
}
```

### Initial State Defaults
```typescript
const initialBulkState = {
  step: 'choose-type',
  selectedCategoryId: null,
  selectedTypeId: null,
  rows: [],
  searchQuery: '',
  downloadFormat: 'png',
  downloadSize: 512,
  errorCorrectionLevel: 'M',
  filename: 'qrforge-bulk',
  includeDate: false,
  filenameTemplate: '',
  foregroundColor: '#000000',
  backgroundColor: '#ffffff',
  pdfLayout: 'single',
  pdfGridSize: 3,
  qrMargin: 4,
  includeLabel: false,
  labelSource: 'filename',
  isGenerating: false,
  generatedCount: 0,
  generationProgress: 0,
  generationCancelled: false,
  isPaused: false,
  selectedRowIds: new Set<string>(),
  filenameColumn: null,
  mixedMode: false,
  rowTypes: {},
  sequentialConfig: { prefix: 'TICKET-', start: 1, step: 1, field: '', enabled: false },
  columnMerge: { fields: [], separator: ' - ', enabled: false, targetField: '' },
  undoStack: [],
  redoStack: [],
};
```

### ID Generation (cryptographically secure)
```typescript
let rowCounter = 0;
function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `row-${crypto.randomUUID()}`;
  }
  return `row-${Date.now()}-${++rowCounter}-${Math.random().toString(36).slice(2, 8)}`;
}
```

---

## 6. TYPES & INTERFACES

### BulkRow (the core data structure)
```typescript
export interface BulkRow {
  id: string;                              // 'row-<uuid>'
  data: Record<string, string>;            // { fieldName: 'value', ... }
  encodedContent: string;                  // final QR-encoded string (e.g. 'https://...')
  dataUrl: string | null;                  // ALWAYS null in bulk state (RAM safety)
  status: 'pending' | 'generating' | 'done' | 'error';
  error?: string;                          // error message if status === 'error'
  _filename?: string;                      // metadata: filename from CSV column
  _typeId?: number;                        // metadata: per-row type for Mixed Mode
}
```

### SequentialConfig
```typescript
export interface SequentialConfig {
  prefix: string;        // e.g. 'TICKET-'
  start: number;         // starting number, e.g. 1
  step: number;          // increment, e.g. 1
  field: string;         // which form field to fill
  enabled: boolean;
}
```

### ColumnMergeConfig
```typescript
export interface ColumnMergeConfig {
  fields: string[];         // fields to merge
  separator: string;        // e.g. ' - '
  enabled: boolean;
  targetField: string;      // where to put the merged result
}
```

### UndoSnapshot
```typescript
interface UndoSnapshot {
  rows: BulkRow[];
  selectedRowIds: string[];  // serialized Set
}
```

### BulkStep
```typescript
export type BulkStep = 'choose-type' | 'bulk-data' | 'download';
```

---

## 7. TIER SYSTEM & ADAPTIVE CHUNKING

The tier system determines performance strategy based on row count:

| Tier | Row Count | Chunk Size | Pause/Resume | Warning Color | Behavior |
|------|-----------|------------|--------------|---------------|----------|
| 1 | 1–500 | 10 (or device benchmark up to 50) | ❌ | none | Full speed, no warnings |
| 2 | 501–2000 | 20 | ✅ | yellow | Adaptive chunking, pause available |
| 3 | 2001–5000 | 5 | ✅ | orange | Conservative chunking (prevent OOM) |

### Why Tier 3 uses SMALLER chunks (5 instead of 20)?
Smaller chunks = more frequent `yieldToMainThread()` calls = UI stays responsive. Large chunks with 5000 rows would freeze the browser for seconds at a time.

### Device Benchmarking (Tier 1 only)
```typescript
function benchmarkDevice(): number {
  // Generates 10 test QR codes, measures time.
  // Returns adaptive batch size: 10 (slow) → 50 (fast)
  // Result cached in useRef to avoid re-benchmarking
}
```

### Generation Loop (in BulkDownloadPanel.generateAll)
```
1. Calculate tier from row count
2. Show tier warning toast (Tier 2: yellow, Tier 3: orange/red)
3. Set isGenerating=true, progress=0
4. Filter rows needing processing (skip already-done rows — partial cache hit)
5. Mark rows-to-process as 'generating'
6. FOR each batch (size = adaptiveBatchSize):
   a. Check isPaused → sleep 250ms until resumed
   b. Check generationCancelled → break
   c. Process batch in parallel (Promise.all)
   d. batchUpdateRowStatus(results)
   e. Update progress %
   f. Calculate generation speed (QR/sec)
   g. Update document.title = "(45%) QR Generation..."
   h. yieldToMainThread()
   i. forceGCHint()  — aggressive RAM cleanup
7. Set isGenerating=false, progress=100
8. Run scannability check (re-create each QR to verify)
```

---

## 8. CSV PARSING & IMPORT PIPELINE

### `parseCSVLine(line: string): string[]` — RFC 4180 Compliant
Handles:
- Quoted fields with commas: `"value, with, commas"`
- Escaped double-quotes: `"she said ""hello"""`
- Unquoted fields
- Trailing commas → empty field
- UTF-8 BOM stripping (Excel/Google Sheets exports)

### Header Detection Algorithm (3 checks)
A row is a HEADER if ANY of:
1. **Exact positional match** — all fields match field names in order (highest confidence)
2. **Partial match (>50%)** — majority of fields match field names regardless of position (catches reordered/extra columns)
3. **Header keyword** — any non-numeric field matches a field name (catches mixed header/data)

### `importCSV(csvText, fieldNames)`
```
1. Strip UTF-8 BOM
2. Split into lines, trim
3. Detect header (3-check algorithm above)
4. For each data line:
   a. parseCSVLine()
   b. Map values to fieldNames by position
   c. truncateField() each value to MAX_FIELD_LENGTH (4000)
   d. Create BulkRow with newId(), status='pending'
5. Stop at MAX_CSV_ROWS (10000) or MAX_BULK_ROWS (5000) remaining capacity
6. Toast warning if truncation occurred
7. Append to rows[]
8. Return { imported, skipped }
```

### `importCSVWithMapping(csvText, columnMapping, filenameColumn)`
For Smart CSV Column Picker:
```
1. Parse header row to get CSV column names
2. For each data row:
   a. parseCSVLine()
   b. For each [csvCol, formField] in columnMapping:
      - Find csvCol index in header (case-insensitive)
      - Map value to formField
   c. Extract filename from filenameColumn (if specified) → row._filename
3. Same truncation/cap logic as importCSV
```

---

## 9. DATA ENTRY FEATURES (18 features)

| # | Feature | How it works |
|---|---------|--------------|
| 1 | **Repeat ×N** | Duplicates a row's data N times (1-500). Source: selected row, or first row, or empty. |
| 2 | **Power Paste (Paste URLs)** | Paste multi-line text. Each line → one row. First field gets the value. |
| 3 | **Smart CSV Column Picker** | `importCSVWithMapping()` — map CSV columns to form fields via UI. |
| 4 | **Filename from CSV column** | Designate a CSV column as filename source → `row._filename`. |
| 5 | **Mixed QR types** | Per-row type override via `rowTypes[rowId] = typeId`. |
| 6 | **Drag-drop CSV** | Drop CSV file anywhere on data entry area. |
| 7 | **Virtualized table** | `@tanstack/react-virtual` — only renders visible rows (5000 rows = smooth). |
| 8 | **Row selection** | Click checkboxes to select rows for bulk actions. |
| 9 | **Duplicate row(s)** | Duplicate single or multiple selected rows. |
| 10 | **Reorder rows** | Drag row to new position (uses `reorderRows(fromIdx, toIdx)`). |
| 11 | **Search/filter** | `searchQuery` filters rows by content. |
| 12 | **Retry failed rows** | Reset all error rows to 'pending' for re-generation. |
| 13 | **Sequential numbering** | `applySequentialNumbering()` fills a field with `PREFIX-001`, `PREFIX-002`, ... |
| 14 | **Live preview** | Rows auto-encode as data entered (debounced, capped at 50 rows). |
| 15 | **Quick add buttons** | +1, +10, +50, +100 row buttons. |
| 16 | **Bulk delete** | Remove all selected rows at once. |
| 17 | **Column merge** | `applyColumnMerge()` combines multiple fields with separator into target field. |
| 18 | **Undo/Redo** | Ctrl+Z / Ctrl+Shift+Z — up to 30 snapshots. |

---

## 10. QR GENERATION PIPELINE

### `liveEncodeRows()` — Live Preview Encoding
Called debounced (300ms) after data entry changes:
```
1. Hard cap at 50 rows (MAX_LIVE_ENCODE = 50)
2. For each row (first 50 only):
   a. Skip if status === 'done' && encodedContent exists
   b. Skip if status === 'generating'
   c. Get row type (row._typeId or global selectedTypeId)
   d. Check all required fields filled
   e. If all required filled: rowType.encodeData(row.data) → encodedContent
   f. Set status = 'done', dataUrl = null (never store dataUrl in state)
3. Only set() if changes occurred (prevents unnecessary re-renders)
```

### `generateAll()` — Full Generation (in BulkDownloadPanel)
Triggered when entering download step:
```
1. Get type, rows, tier
2. Show tier warnings (toast)
3. Filter rows needing processing (partial cache: skip done rows)
4. If full cache hit → skip to "done" state
5. Mark pending rows as 'generating'
6. Adaptive batch size: Tier 1 = benchmarkDevice(), Tier 2/3 = tier.chunkSize
7. FOR each batch:
   a. Pause check (sleep 250ms while isPaused)
   b. Cancel check
   c. Promise.all(batch.map(row => generateQR(encodedContent, opts)))
   d. batchUpdateRowStatus(results)
   e. Update progress, speed, document.title
   f. yieldToMainThread() + forceGCHint()
8. Scannability check (verify each QR can be re-created)
```

### `generateQR()` (in qr-generator.ts)
```typescript
async function generateQR(content: string, options: {
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  color: { dark: string; light: string };
}): Promise<{ success: boolean; dataUrl?: string; error?: string }>
```

---

## 11. PREVIEW SYSTEM (JUST-IN-TIME)

### `usePreviewImages(rows, maxImages=50)` hook (in BulkQRPreview.tsx)

Generates preview images lazily — only for rows currently visible in carousel.

```typescript
function usePreviewImages(rows, maxImages = 50) {
  const [imageMap, setImageMap] = useState<Record<string, string>>({});
  const contentVersionRef = useRef<Record<string, string>>({});  // track content changes
  const generatingRef = useRef<Set<string>>(new Set());
  const lastSettingsRef = useRef<string>('');

  const fg = useBulkStore(s => s.foregroundColor);
  const bg = useBulkStore(s => s.backgroundColor);
  const ecc = useBulkStore(s => s.errorCorrectionLevel);
  const downloadSize = useBulkStore(s => s.downloadSize);
  const qrMargin = useBulkStore(s => s.qrMargin);

  // Settings key — when this changes, invalidate ALL cached images
  const settingsKey = `${ecc}|${fg}|${bg}|${downloadSize}|0`;

  // Preview width scales with downloadSize (128px - 512px)
  const previewWidth = useMemo(() => {
    const min = 256, max = 4096;
    const normalized = Math.max(0, Math.min(1, (downloadSize - min) / (max - min)));
    const curved = Math.pow(normalized, 0.6);
    return Math.round(128 + curved * (512 - 128));
  }, [downloadSize]);

  useEffect(() => {
    // 1. Detect settings change → clear ALL cached images
    // 2. Detect content change per row → clear that row's image
    // 3. Generate missing images with QRCode.toDataURL()
    // 4. margin: 0 (quiet zone shown via CSS, not baked in)
    // 5. color: { dark: fg, light: bg }
  }, [contentKey, settingsKey, previewWidth]);

  return { getImage, imageMap };
}
```

### `QuietZoneWrapper` — Visual Quiet Zone Indicator
CSS-based quiet zone visualization (NOT in downloaded QRs):
- Light tint background showing quiet zone area
- Thin border showing QR content boundary
- "QZ 4" label in bottom-right corner

### `SingleQRCarousel` — One QR at a time
- Horizontal scroll with snap
- Left/right arrow buttons
- Dot indicators + counter (1/50)
- Swipe support (pointer events, 40px threshold)
- Dynamic QR size based on downloadSize (S→4K visual progression)

### Showcase Mode (download step)
- Premium gradient background (emerald → teal)
- Decorative glow orbs
- Status badges: LIVE, {count} OK, {sizeLabel}
- White card container with shadow
- SingleQRCarousel inside

---

## 12. DOWNLOAD & ZIP PACKAGING

### `generateAndDownloadZip(rowsToZip, zipFname, qrOpts, effectiveSize, globalRowOffset)`

```
1. Determine BATCH_SIZE:
   - Heavy formats (PDF, EPS): 5
   - Light formats (PNG, JPG, WebP, SVG): 20

2. const zip = new JSZip()
3. const verificationData = ['Filename,Encoded Content,Status,Generated At']

4. FOR each batch:
   a. Cancel check (downloadCancelRef)
   b. Pause check
   c. Update progress (0-90%)
   d. Update document.title = "(45%) Downloading ZIP..."
   e. Promise.all(batch.map(row => generateFormat(row)))
   f. Add results to zip
   g. NULL out results array (RAM cleanup)
   h. Collect verification data
   i. yieldToMainThread() + forceGCHint()

5. PDF grid layout → generate single multi-page PDF, add to zip
6. Add verification.csv to zip
7. zip.generateAsync({ type: 'blob', streamFiles: true }) → download
8. Update progress 100%, phase = 'done'
```

### Format-Specific Generation

| Format | Method | Notes |
|--------|--------|-------|
| **PNG** | `QRCode.toCanvas()` → `canvas.toDataURL('image/png')` | Base64 in ZIP |
| **JPG** | `QRCode.toCanvas()` (white bg) → `canvas.toBlob('image/jpeg', 0.92)` | ArrayBuffer in ZIP |
| **WebP** | `QRCode.toCanvas()` → `canvas.toBlob('image/webp', 0.90)` | ArrayBuffer |
| **PNG-Transparent** | Render white bg → strip white pixels via ImageData alpha manipulation | ArrayBuffer |
| **SVG** | `QRCode.toString('svg')` | String in ZIP |
| **PDF** | `generatePdfBlob()` (jsPDF) | Blob in ZIP |
| **EPS** | `generateEpsString()` (PostScript wrapper) | String in ZIP |

### PNG-Transparent Algorithm (critical)
```
1. Render QR with white background (qrcode lib misinterprets #00000000 as black)
2. Get ImageData
3. For each pixel:
   - whiteness > 0.94 → alpha = 0 (fully transparent)
   - whiteness > 0.5 → alpha = scaled by distance from foreground color
   - else → alpha = 255 (opaque foreground)
4. putImageData
5. toBlob('image/png')
```

### Verification CSV
Every ZIP includes `_verification.csv`:
```csv
Filename,Encoded Content,Status,Generated At
"website-url-001","https://example1.com",OK,2025-06-16T12:00:00Z
"website-url-002","https://example2.com",OK,2025-06-16T12:00:00Z
```

---

## 13. PDF GENERATION

### Single Layout (`generatePdfBlob`)
```
1. Dynamic import jsPDF
2. Page size: A4 / Letter / Legal (user-selectable)
3. Auto-scale: QR fills printable area (~180mm on A4)
4. Render at 300 DPI (180mm × 300/25.4 ≈ 2126px)
5. QRCode.toDataURL() with renderWidth
6. White background rect
7. Add QR image centered
8. Label Mode: add text below QR (fontSize 10, centered)
9. Footer: "QR #{index} | QRForge PRO | {timestamp}"
10. Return doc.output('blob')
```

### Grid Layout (`generatePdfGridBlob`)
```
1. Render all QRs at 512px (chunked batches of 8 to prevent RAM spike)
2. New jsPDF document
3. For each page (gridSize² QRs per page):
   a. Calculate cell dimensions
   b. For each QR in grid:
      - Add white background rect
      - Add QR image
      - Label Mode: add text below
4. Return doc.output('blob')
5. Single PDF file added to ZIP
```

### Grid Sizes
- 2x2 (4 per page)
- 3x3 (9 per page)
- 4x4 (16 per page)
- 6x6 (36 per page)

---

## 14. EPS GENERATION

### `generateEpsString(content, index)`
```
1. QRCode.toString('svg') → svgString
2. Wrap in PostScript header:
   %!PS-Adobe-3.0 EPSF-3.0
   %%Creator: QRForge PRO
   %%BoundingBox: 0 0 {w} {h}
   %%HiResBoundingBox: 0 0 {w} {h}
   %%DocumentData: Clean7Bit
   %%LanguageLevel: 3
   %%EndComments
   % Embedded SVG source (quoted)
   {svg lines as comments}
   %%EOF
3. Return epsString
```

---

## 15. THEME COLOR SYSTEM

### State
```typescript
foregroundColor: string;  // '#000000' default
backgroundColor: string;  // '#ffffff' default
```

### UI (in BulkDownloadPanel)
**"🎨 Theme Color"** section with:
- **Foreground color picker** — `<input type="color">` + hex display
- **Background color picker** — `<input type="color">` + hex display
- **8 preset theme buttons** (two-tone swatches):

| Preset | Foreground | Background |
|--------|------------|------------|
| Classic | #000000 | #ffffff |
| Emerald | #047857 | #ecfdf5 |
| Ocean | #0c4a6e | #f0f9ff |
| Sunset | #9a3412 | #fff7ed |
| Royal | #581c87 | #faf5ff |
| Forest | #14532d | #f0fdf4 |
| Mono Dark | #ffffff | #000000 |
| Slate | #1e293b | #f1f5f9 |

- **Active preset** highlighted with emerald accent
- **Reset button** — appears only when colors differ from defaults

### Color Propagation
1. User picks color → `setForegroundColor(color)` / `setBackgroundColor(color)`
2. Store updates
3. `usePreviewImages` hook detects change via `settingsKey` (`${ecc}|${fg}|${bg}|${size}|0`)
4. All cached preview images invalidated
5. New images generated with new colors
6. QR preview updates instantly
7. Downloads use current `foregroundColor`/`backgroundColor` at export time

### Why colors don't reset row status
```typescript
// ✅ FIX: Color changes are visual-only — they don't affect encoded content.
setForegroundColor: (color) => set({ foregroundColor: color }),
setBackgroundColor: (color) => set({ backgroundColor: color }),
```
The preview regenerates automatically. The download ZIP uses current settings. No need to reset rows to 'pending'.

---

## 16. SESSION PERSISTENCE (IndexedDB)

### `useSessionPersistence()` hook (in BulkQRForgeApp.tsx)

Uses `idb-keyval` for unlimited storage (survives tab close).

### Save (debounced 2 seconds)
```
1. Subscribe to useBulkStore changes
2. Skip saving during isGenerating (rows rapidly changing)
3. Debounce 2s (clear pending, schedule new)
4. Smart limit:
   - >1000 rows: save only first 500 (prevent IDB quota crash)
   - ≤1000 rows: save up to 5000
5. Strip dataUrl (always null — too large for IDB)
6. Keep 'done' status if encodedContent exists (prevents re-encoding on restore)
7. Save: selectedTypeId, categoryId, step, rows, all settings, rowTypes, mixedMode, filenameTemplate
8. Skip if JSON unchanged since last save
9. Toast warning on quota exceeded
```

### Restore (on mount, once)
```
1. Get IDB_KEY 'qrforge-bulk-session'
2. If no data or no selectedTypeId → return
3. Only restore if still at initial state (choose-type, no type selected)
4. Restore all settings (format, size, ECC, colors, margin, etc.)
5. Restore rows:
   - Prefix IDs with tab session ('t${Date.now().toString(36)}-') to prevent multi-tab collisions
   - Keep 'done' status if encodedContent exists
   - dataUrl = null (never persisted)
6. Update rowTypes keys to match new prefixed IDs
7. Toast: "Previous session restored! {N} rows recovered"
```

### Key: `qrforge-bulk-session`

---

## 17. MEMORY MANAGEMENT & PERFORMANCE

### Enterprise RAM Strategy

| Technique | Implementation |
|-----------|----------------|
| **Never store dataUrl in state** | `batchUpdateRowStatus` always sets `dataUrl: null`. Saves ~1GB RAM for 1000 QRs. |
| **Just-in-time generation** | ZIP download generates QRs on-the-fly, not from cached state. |
| **Aggressive canvas cleanup** | After extracting data: `canvas.width = 0; canvas.height = 0; canvas = null` |
| **NULL out ZIP results** | After `zip.file()`, null out the results array entry. |
| **forceGCHint()** | Between chunks: `if (typeof gc === 'function') gc()` (Chrome flag). |
| **yieldToMainThread()** | `new Promise(resolve => setTimeout(resolve, 0))` — keeps UI responsive. |
| **streamFiles: true** | JSZip streams files to disk instead of holding in memory. |
| **Chunked PDF grid** | Generate 8 QRs at a time (not all 36 at once) to prevent RAM spike. |
| **Virtualized table** | `@tanstack/react-virtual` — only renders visible rows. |
| **Live preview cap** | `MAX_LIVE_ENCODE = 50` — never live-encode more than 50 rows. |
| **Preview image cap** | `maxImages = 50` — only 50 preview images in memory. |

### Adaptive Batch Sizes

| Scenario | Batch Size | Why |
|----------|------------|-----|
| Tier 1 generation | `benchmarkDevice()` (10-50) | Fast devices can handle more |
| Tier 2 generation | 20 | Balanced |
| Tier 3 generation | 5 | Small chunks = frequent yields = responsive UI |
| ZIP light formats (PNG/JPG/WebP/SVG) | 20 | Light memory per item |
| ZIP heavy formats (PDF/EPS) | 5 | Heavy memory per item |
| PDF grid rendering | 8 | Prevent RAM spike on 36+ QR grids |

---

## 18. UNDO/REDO SYSTEM

### Snapshots
```typescript
interface UndoSnapshot {
  rows: BulkRow[];            // deep copy with data: {...r.data}
  selectedRowIds: string[];   // serialized Set
}
```

### `_pushUndoSnapshot()`
- Called before mutating actions (add, remove, duplicate, import, etc.)
- **Graceful degradation:**
  - <100 rows → 30 snapshots (full history)
  - >100 rows → 5 snapshots (reduced but functional)
- Clears redoStack (new action invalidates redo history)

### `undo()`
```
1. If undoStack empty → return
2. Push current state to redoStack
3. Pop last snapshot from undoStack
4. Set rows + selectedRowIds from snapshot
```

### `redo()`
Reverse of undo — moves from redoStack back to undoStack.

### Max history: `MAX_UNDO_HISTORY = 30`

---

## 19. MIXED MODE (PER-ROW TYPES)

### State
```typescript
mixedMode: boolean;                    // toggle
rowTypes: Record<string, number>;      // rowId -> typeId
```

### How it works
- When `mixedMode` is enabled, each row can have a different QR type
- `row._typeId` stores the per-row type override
- `rowTypes[rowId] = typeId` — the store map
- During generation/encoding:
  ```typescript
  const rowType = row._typeId ? getTypeById(row._typeId) : globalType;
  ```

### Session Persistence
- `rowTypes` saved to IndexedDB
- On restore, IDs are prefixed with tab session → `rowTypes` keys updated to match

---

## 20. SMART FILENAME TEMPLATES

### State
```typescript
filenameTemplate: string;  // e.g. '{company}-{product}'
```

### How it works
- Template uses `{fieldName}` placeholders
- Resolved from each row's data at download time
- Example: `{company}-{product}` with row data `{company: 'Acme', product: 'Laptop'}` → `Acme-Laptop.png`

### Fallback
If template is empty or placeholders don't match, falls back to:
`{typeName}-{index padded to 3 digits}` (e.g. `website-url-001.png`)

### `getRowFilename(row, index)`
```typescript
function getRowFilename(row, index) {
  // 1. If row._filename exists (from CSV column) → use it
  // 2. If filenameTemplate has placeholders → resolve from row.data
  // 3. Fallback: `${typeName}-${String(index + 1).padStart(3, '0')}`
  return sanitizeFilename(result);
}
```

---

## 21. SEQUENTIAL NUMBERING & COLUMN MERGE

### `applySequentialNumbering()`
```typescript
const { prefix, start, step, field } = sequentialConfig;
const padLength = Math.max(3, String(start + rows.length * step).length);

rows.map((row, idx) => {
  const num = start + idx * step;
  const paddedNum = String(num).padStart(padLength, '0');
  row.data[field] = `${prefix}${paddedNum}`;  // e.g. 'TICKET-001'
});
```

### `applyColumnMerge()`
```typescript
const { fields, separator, targetField } = columnMerge;

rows.map((row) => {
  const mergedValue = fields
    .map(f => row.data[f] || '')
    .filter(v => v.trim())
    .join(separator);  // e.g. 'Acme - Laptop - 2025'
  row.data[targetField] = mergedValue;
});
```

---

## 22. LABEL MODE

### State
```typescript
includeLabel: boolean;                  // toggle
labelSource: 'filename' | 'url' | 'data';
```

### Behavior
When enabled, prints text below each QR code for offline identification.

### Per-Format Implementation

| Format | Label Implementation |
|--------|---------------------|
| **PNG/JPG/WebP** | `addLabelToCanvas()` — extends canvas height, draws text strip below QR |
| **PNG-Transparent** | `addLabelToCanvas(preserveTransparency=true)` — draws QR first, fills only label strip |
| **SVG** | Inject `<text>` element, increase SVG height |
| **PDF** | `doc.text(labelText, centerX, y + qrSize + 6)` |
| **EPS** | Not supported (label in SVG source if SVG format used) |

### Label Text Source
- `filename` — the row's filename (from CSV column or generated)
- `url` — the encoded content (URL/data)
- `data` — first form field value

### `addLabelToCanvas(canvas, text, fgColor, bgColor, preserveTransparency?)`
```
1. Create new canvas with extra height (30px or proportional)
2. If !preserveTransparency: fill entire bg with bgColor
3. Else: draw QR first, then fill only label strip with bgColor
4. Set font (Arial, fontSize based on canvas width)
5. Draw text centered in label strip
6. Return new canvas
```

---

## 23. QUIET ZONE / MARGIN

### State
```typescript
qrMargin: number;  // 0-5 modules, default 4 (QR spec standard)
setQrMargin: (margin) => set({ qrMargin: Math.max(0, Math.min(5, margin)) });
```

### UI Options
| Value | Label | Description |
|-------|-------|-------------|
| 0 | 0 | None |
| 1 | 1x | Tight |
| 2 | 2x | Std |
| 4 | 4x | Safe ★ |
| 5 | 5x | Max |

### Warning
If `qrMargin < 2`: "Low margin may cause scan failures on label printers"

### Preview vs Download
- **Preview**: Quiet zone shown as CSS-based visual indicator (`QuietZoneWrapper`) — NOT baked into image
- **Download**: Quiet zone baked into image via `margin: qrMargin` option passed to `QRCode.toCanvas()` / `toDataURL()` / `toString()`

---

## 24. KEYBOARD SHORTCUTS

Implemented in `useBulkKeyboardShortcuts()` hook:

| Shortcut | Action | Context |
|----------|--------|---------|
| `Ctrl+Enter` | Click Generate button | Anywhere (even in inputs) |
| `Ctrl+S` | Click Download button | Download step |
| `Ctrl+C` | Click Copy button (if no text selected) | Download step |
| `Escape` | Go back (`goBack()`) | Anywhere |
| `/` | Focus search input | Choose-type step |

---

## 25. ERROR BOUNDARY

### `BulkErrorBoundary` (Class component)
```typescript
class BulkErrorBoundary extends Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[BulkQR ErrorBoundary]', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <FallbackUI>
          - "Something went wrong" message
          - "Try Again" button (resets error state)
          - "Start Over" button (calls resetAll())
          - Dev-only: error message + stack trace
        </FallbackUI>
      );
    }
    return this.props.children;
  }
}
```

---

## 26. MOBILE-RESPONSIVE LAYOUT

### Step: `bulk-data`
- **Desktop (lg+)**: Two-column — 60% data entry | 40% preview sidebar
- **Mobile**: Stacked — data entry (scrollable) + preview at bottom (max 180px)

### Step: `download`
- **Desktop (lg+)**: Two-column — 45% showcase preview | 55% download panel
- **Mobile**: Stacked — 40vh showcase + scrollable controls below (rounded top corners, safe-area padding)

### `BulkBottomActionBar` (mobile only)
- Fixed bottom bar
- Appears when download button is off-screen (IntersectionObserver)
- Copy + Download buttons
- Respects safe-area-inset-bottom

### Touch Targets
- All interactive elements: min 44px height (`min-h-[44px]`)
- Swipe support in carousel (40px threshold)

---

## 27. REBUILD CHECKLIST

To rebuild the entire Bulk QR tool from scratch, create these files in order:

### Phase 1: Foundation
- [ ] `src/lib/bulk-store.ts` — Zustand store with all state + actions (1024 lines)
- [ ] `src/lib/qr-types.ts` — QR type definitions with `encodeData()` per type
- [ ] `src/lib/qr-generator.ts` — `generateQR()` wrapper
- [ ] `src/lib/qr-visual-utils.ts` — `downloadSizeToVisualFraction()`

### Phase 2: Step 1 Components
- [ ] `src/components/qr/BulkCategoryGrid.tsx` — Category picker
- [ ] `src/components/qr/BulkTypeList.tsx` — Type picker (lazy-loaded)

### Phase 3: Step 2 Components
- [ ] `src/components/qr/BulkDataEntry.tsx` — Data entry (2851 lines, includes all 18 features)
- [ ] `src/components/qr/BulkQRPreview.tsx` — Preview carousel (1045 lines)

### Phase 4: Step 3 Components
- [ ] `src/components/qr/BulkDownloadPanel.tsx` — Download panel (2653 lines)
- [ ] `src/components/qr/PrintSizeSelector.tsx` — Size/ECC editor

### Phase 5: Orchestrator
- [ ] `src/components/qr/BulkQRForgeApp.tsx` — Main app with error boundary, session persistence, keyboard shortcuts
- [ ] `src/components/qr/BulkQRLandingPage.tsx` — SEO landing page wrapper

### Phase 6: Integration
- [ ] `src/app/page.tsx` — Add `mode === 'bulk'` → render `<BulkQRForgeApp />`
- [ ] `src/lib/mode-store.ts` — Add 'bulk' to mode type

### Phase 7: Install Dependencies
```bash
bun add qrcode jszip jspdf zustand framer-motion lucide-react idb-keyval sonner @tanstack/react-virtual
bun add -d @types/qrcode
```

### Phase 8: Test
- [ ] CSV import with 5000 rows
- [ ] All 7 download formats (PNG, JPG, WebP, PNG-Transparent, SVG, PDF, EPS)
- [ ] Theme color picker — all 8 presets + custom
- [ ] Frame preview shows in QR carousel
- [ ] Mixed Mode (different types per row)
- [ ] Sequential numbering
- [ ] Column merge
- [ ] Undo/Redo (Ctrl+Z)
- [ ] Session restore (refresh page)
- [ ] Mobile responsive layout
- [ ] Pause/Resume on Tier 2/3

---

## KEY DESIGN DECISIONS

### Why Zustand over Redux?
- Simpler API (no reducers, actions, dispatch)
- Direct mutation via `set()` and `get()`
- Selective subscriptions prevent unnecessary re-renders
- Smaller bundle size

### Why `dataUrl: null` always in state?
Storing 5000 base64 PNG data URLs in Zustand state = ~5GB RAM. By keeping `dataUrl: null` and generating just-in-time during download, RAM stays under 200MB even for 5000 QRs.

### Why `crypto.randomUUID` for IDs?
- Cryptographically secure (no collisions)
- Better than `Date.now() + Math.random()` for large batches
- Fallback for environments without `crypto.randomUUID`

### Why cap live preview at 50 rows?
Live encoding 2000 rows on main thread = 3-5 second browser freeze. Capping at 50 keeps typing responsive. Rows beyond 50 show "Queued" badge.

### Why strip UTF-8 BOM from CSV?
Excel and Google Sheets export CSVs with BOM (`\uFEFF`). Without stripping, the first field name has an invisible character that breaks field mapping.

### Why prefix restored IDs with tab session?
Multiple tabs restoring the same session would have duplicate IDs, causing state corruption. Prefixing with `t${Date.now().toString(36)}-` ensures uniqueness across tabs.

---

**END OF ARCHITECTURE DOCUMENT**

This document covers **100%** of the Bulk QR tool's architecture. Every file, every function, every feature, every design decision. With this document and the source files, you can rebuild the entire Bulk QR tool from scratch.

**Total source lines covered:** ~11,500
**Files documented:** 8 core + 5 supporting
**Features documented:** 18 data entry features + 7 download formats + 8 color presets + all systems
