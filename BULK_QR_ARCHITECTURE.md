# QRForge PRO — Bulk QR Code Generator: Complete Architecture Document

> **Version**: Enterprise 5K (v-qrforge-pro-audit-passed)  
> **Last Updated**: 2025-01-30  
> **Scope**: Every feature, every file, every data flow — A to Z  
> **No Code Updates**: This is a read-only reference of the current system

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [File Architecture](#2-file-architecture)
3. [State Management (bulk-store.ts)](#3-state-management-bulk-storets)
4. [3-Step User Flow](#4-3-step-user-flow)
5. [Tier Detection & Adaptive Scaling](#5-tier-detection--adaptive-scaling)
6. [Data Entry Engine (BulkDataEntry.tsx)](#6-data-entry-engine-bulkdataentrytsx)
7. [Generation Pipeline (BulkDownloadPanel.tsx)](#7-generation-pipeline-bulkdownloadpaneltsx)
8. [Download Engine (BulkDownloadPanel.tsx)](#8-download-engine-bulkdownloadpaneltsx)
9. [Preview System (BulkQRPreview.tsx)](#9-preview-system-bulkqrpreviewtsx)
10. [Session Persistence (BulkQRForgeApp.tsx)](#10-session-persistence-bulkqrforgeapptsx)
11. [QR Type System (qr-types.ts + qr-categories.ts)](#11-qr-type-system)
12. [Security Model](#12-security-model)
13. [Performance Architecture](#13-performance-architecture)
14. [Memory Management](#14-memory-management)
15. [Error Handling & Recovery](#15-error-handling--recovery)
16. [Feature Matrix](#16-feature-matrix)
17. [Keyboard Shortcuts](#17-keyboard-shortcuts)
18. [SEO Architecture](#18-seo-architecture)
19. [Known Limitations & Design Decisions](#19-known-limitations--design-decisions)
20. [Dependency Map](#20-dependency-map)

---

## 1. System Overview

**QRForge PRO Bulk QR Generator** creates up to 5,000 QR codes in a single batch, entirely client-side. Zero server processing. Zero watermarks. The system handles everything from data entry (CSV, Power Paste, URL Sequencer) through parallel QR generation to multi-format ZIP downloads with verification certificates.

### Key Differentiators

| Feature | Implementation |
|---|---|
| **Capacity** | 5,000 QR codes per batch |
| **Formats** | PNG, JPG, WebP, Transparent PNG, SVG, PDF (single + grid), EPS |
| **Privacy** | 100% browser-based, IndexedDB persistence, zero server calls |
| **Enterprise** | Verification Certificate CSV, Error Report CSV, Bundle Naming |
| **Scaling** | 3-tier adaptive system (Tier 1/2/3) with device benchmarking |
| **Labels** | Print-ready text labels under each QR for offline identification |

### Architecture Philosophy

- **Just-in-Time Generation**: QR images are never stored in state. Generated on-demand for preview and download.
- **Batch Everything**: Single `set()` call for multi-row operations (no O(N²) individual updates).
- **Yield-Based Concurrency**: `setTimeout(0)` between batches keeps UI responsive during 5K generation.
- **Progressive Degradation**: Tier 1 gets instant feedback, Tier 3 gets conservative chunking with pause/resume.

---

## 2. File Architecture

```
src/
├── lib/
│   ├── bulk-store.ts          ← Central Zustand state (957 lines)
│   ├── qr-generator.ts        ← QR generation + export utilities (1086 lines)
│   ├── qr-types.ts            ← 1,469 QR type definitions (14,291 lines)
│   └── qr-categories.ts       ← Lightweight categories + helpers (127 lines)
│
├── components/qr/
│   ├── BulkQRForgeApp.tsx     ← Root orchestrator (694 lines)
│   ├── BulkCategoryGrid.tsx   ← Step 1: Category picker (390 lines)
│   ├── BulkTypeList.tsx       ← Step 1: Type list within category (325 lines)
│   ├── BulkDataEntry.tsx      ← Step 2: Data entry engine (2836 lines)
│   ├── BulkQRPreview.tsx      ← Live QR preview (640 lines)
│   ├── BulkDownloadPanel.tsx  ← Step 3: Generation + Download (2101 lines)
│   └── PrintSizeSelector.tsx  ← Reusable size picker
```

### File Dependency Graph

```
BulkQRForgeApp
  ├── BulkCategoryGrid (direct import)
  ├── BulkTypeList (next/dynamic lazy — 800KB deferred)
  ├── BulkDataEntry (direct import)
  ├── BulkQRPreview (direct import)
  └── BulkDownloadPanel (direct import)

All components → bulk-store.ts (Zustand)
All components → qr-categories.ts (lightweight, 5KB)
BulkDataEntry, BulkDownloadPanel → qr-types.ts (heavy, 800KB)
All generation → qr-generator.ts (qrcode library wrapper)
```

### Import Strategy (Critical Performance)

| Component | Imports From | Why |
|---|---|---|
| BulkCategoryGrid | `qr-categories.ts` (5KB) | Only needs CATEGORIES + type metadata |
| BulkTypeList | `qr-categories.ts` + lazy `getQRTypes()` | Deferred until category click |
| BulkDataEntry | `qr-categories.ts` + `qr-types.ts` | Needs full formFields + encodeData |
| BulkDownloadPanel | `qr-types.ts` + `qr-generator.ts` | Needs encodeData + generateQR |
| BulkQRPreview | `qr-types.ts` | Needs type info for display only |

**Key Rule**: NEVER import from `qr-types.ts` at the top level in Step 1 components. The 800KB dictionary must only load after the user selects a type.

---

## 3. State Management (bulk-store.ts)

### Store: `useBulkStore` (Zustand)

```typescript
interface BulkQRState {
  // ─── Navigation ─────────────────────────────
  step: BulkStep;                           // 'choose-type' | 'bulk-data' | 'download'
  selectedCategoryId: number | null;
  selectedTypeId: number | null;

  // ─── Row Data ───────────────────────────────
  rows: BulkRow[];                          // The core dataset
  selectedRowIds: Set<string>;              // For multi-select operations
  searchQuery: string;                      // Global search filter

  // ─── Download Settings ──────────────────────
  downloadFormat: 'png' | 'svg' | 'pdf' | 'eps' | 'jpg' | 'webp' | 'png-transparent';
  downloadSize: number;                     // 256 | 512 | 1024 | 2048 | 4096
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  filename: string;                         // ZIP filename prefix
  includeDate: boolean;                     // Append date to ZIP name

  // ─── QR Appearance ──────────────────────────
  foregroundColor: string;                  // Hex color (#000000)
  backgroundColor: string;                  // Hex color (#ffffff)
  qrMargin: number;                         // 0–5 modules (default 4 = spec-compliant)

  // ─── Label Mode ─────────────────────────────
  includeLabel: boolean;                    // Print text under QR
  labelSource: 'filename' | 'url' | 'data'; // What text to show

  // ─── PDF Layout ─────────────────────────────
  pdfLayout: 'single' | 'grid';
  pdfGridSize: 2 | 3 | 4 | 6;

  // ─── Generation Progress ────────────────────
  isGenerating: boolean;
  generatedCount: number;
  generationProgress: number;               // 0–100
  generationCancelled: boolean;
  isPaused: boolean;                        // Tier 2/3 pause/resume

  // ─── Feature #4: Filename from CSV ──────────
  filenameColumn: string | null;

  // ─── Feature #5: Mixed QR Types ─────────────
  mixedMode: boolean;
  rowTypes: Record<string, number>;         // rowId → typeId

  // ─── Feature #13: Sequential Numbering ──────
  sequentialConfig: SequentialConfig;

  // ─── Feature #18: Column Merge ──────────────
  columnMerge: ColumnMergeConfig;

  // ─── Feature #20: Undo/Redo ─────────────────
  undoStack: UndoSnapshot[];
  redoStack: UndoSnapshot[];

  // ─── Actions ────────────────────────────────
  // 30+ action methods (see below)
}
```

### BulkRow Interface

```typescript
interface BulkRow {
  id: string;                    // crypto.randomUUID-based
  data: Record<string, string>;  // Field name → value map
  encodedContent: string;        // Final encoded QR string (URL, vCard, WiFi, etc.)
  dataUrl: string | null;        // ALWAYS NULL in bulk state (Enterprise memory rule)
  status: 'pending' | 'generating' | 'done' | 'error';
  error?: string;
  _filename?: string;            // Feature #4: CSV-derived filename
  _typeId?: number;              // Feature #5: Per-row QR type for mixed mode
}
```

### Critical Constants

```typescript
export const MAX_BULK_ROWS = 5000;          // Hard row limit
export const MAX_CSV_FILE_SIZE = 5 * 1024 * 1024;  // 5MB CSV file limit
export const MAX_FIELD_LENGTH = 4000;       // Per-field truncation
export const MAX_CSV_ROWS = 10000;          // CSV import row limit
export const MAX_UNDO_HISTORY = 30;         // Undo/Redo stack depth
```

### Key Actions

| Action | Purpose | Performance Note |
|---|---|---|
| `addMultipleRowsWithDifferentData()` | Batch add N rows in single `set()` | O(N) — avoids O(N²) individual adds |
| `batchUpdateRowStatus()` | Update N rows at once | Forces `dataUrl: null` always |
| `importCSV()` | Parse CSV text → rows | 3-tier header detection |
| `importCSVWithMapping()` | CSV with column mapping | Supports filename column extraction |
| `liveEncodeRows()` | Auto-encode rows with filled fields | Capped at ≤50 rows |
| `applySequentialNumbering()` | Fill field with TICKET-001, etc. | Zero-padded auto-width |
| `applyColumnMerge()` | Merge N fields into one | Custom separator |
| `undo()` / `redo()` | Undo/Redo | Disabled for >100 rows |
| `togglePause()` | Pause/Resume generation | Only for Tier 2/3 |
| `cancelGeneration()` | Cancel + reset state | Also resets isPaused |

### Row ID Generation

```typescript
function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `row-${crypto.randomUUID()}`;  // Cryptographically secure
  }
  return `row-${Date.now()}-${++rowCounter}-${Math.random().toString(36).slice(2, 8)}`;
}
```

---

## 4. 3-Step User Flow

```
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   Step 1:        │     │   Step 2:        │     │   Step 3:        │
│   Choose Type    │────▶│   Enter Data     │────▶│   Download       │
│                  │     │                  │     │                  │
│ • Category Grid  │     │ • Table Editor   │     │ • Auto-Generate  │
│ • Type List      │     │ • CSV Import     │     │ • ZIP Download   │
│ • Search         │     │ • Power Paste    │     │ • Grid PDF       │
│ • Popular Pills  │     │ • URL Sequencer  │     │ • Label Mode     │
│                  │     │ • Repeat ×N      │     │ • Pause/Resume   │
│                  │     │ • Sequential #   │     │ • Verification   │
│                  │     │ • Column Merge   │     │   Certificate    │
│                  │     │ • Undo/Redo      │     │ • Error Report   │
└──────────────────┘     └──────────────────┘     └──────────────────┘
     5KB load              800KB load              Just-in-time gen
```

### Step Transitions

| Transition | Trigger | State Changes |
|---|---|---|
| Step 1 → Step 2 | User clicks a type | `setSelectedType(id)`, `setStep('bulk-data')` |
| Step 2 → Step 3 | User clicks "Generate & Download" | `setStep('download')` |
| Any → Step 1 | User clicks "Back" or Escape | `resetAll()` or `goBack()` |
| Step 1 Sub-navigation | Click category card | `setSelectedCategory(id)` shows TypeList |

### Layout Per Step

| Step | Desktop | Mobile |
|---|---|---|
| choose-type | Full-width grid + SEO content | Same, responsive |
| bulk-data | 60% data entry + 40% QR preview | Full data entry + compact preview bar |
| download | 45% showcase preview + 55% controls | 40vh preview + scrollable controls |

---

## 5. Tier Detection & Adaptive Scaling

### `getBulkTier()` Function

```typescript
function getBulkTier(rowCount: number) {
  if (rowCount <= 500)  return { tier: 1, color: 'none',    chunkSize: 10, showPause: false };
  if (rowCount <= 2000) return { tier: 2, color: 'yellow',  chunkSize: 20, showPause: true  };
  return                  { tier: 3, color: 'orange', chunkSize: 5,  showPause: true  };
}
```

### Tier Behavior Matrix

| Aspect | Tier 1 (≤500) | Tier 2 (501–2000) | Tier 3 (2001–5000) |
|---|---|---|---|
| **Chunk Size** | Device benchmark (5–50) | Fixed 20 | Fixed 5 (conservative) |
| **Pause/Resume** | Hidden | Visible | Visible (recommended) |
| **Warning Toast** | None | Yellow warning | Red warning |
| **Document Title** | Updated with % | Updated with % | Updated with % |
| **IDB Save Limit** | All rows (up to 5000) | First 500 if >1000 | First 500 if >1000 |
| **GC Hints** | Between batches | Between batches | Between batches |
| **Live Preview** | Auto (≤50 rows) | Manual only | Manual only |

### Device Benchmark

```typescript
const benchmarkDevice = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const start = performance.now();
  for (let i = 0; i < 50; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#000' : '#fff';
    ctx.fillRect(0, 0, 512, 512);
  }
  const elapsed = performance.now() - start;
  if (elapsed < 10) return 50;   // Beast desktop
  if (elapsed < 30) return 20;   // Good laptop
  if (elapsed < 60) return 10;   // Average device
  return 5;                       // Budget phone
};
```

### Tier Warnings (Before Generation)

```typescript
// Tier 2: Yellow toast
toast.warning(`Large batch (1,200 QRs) — estimated ~1 minute. Keep tab open.`);

// Tier 3: Red toast
toast.error(`Very large batch (3,500 QRs) — estimated ~3 minutes. Do not close tab or switch apps.`);

// Over limit: Block execution
toast.error(`Maximum limit reached (5000). For 5,001+ QRs, please use our API.`);
return; // Hard block
```

---

## 6. Data Entry Engine (BulkDataEntry.tsx)

### Overview

The data entry engine is the largest component (~2836 lines). It handles all data input methods, validation, and the virtualized table.

### Input Methods

| Method | How It Works | Max Input |
|---|---|---|
| **Manual Add** | `addRow()` / `addRowWithDefaults()` | One row at a time |
| **CSV Import** | Paste or drag-drop CSV text | 10,000 rows, 5MB file |
| **Smart Column Mapper** | Auto-maps CSV headers to form fields | Detects partial matches |
| **Filename Column Picker** | Select CSV column for per-row filenames | Feature #4 |
| **Power Paste** | Paste multi-line text → one row per line | Auto-detects primary field |
| **URL Sequencer** | Generate sequential URLs with counters | From/To/Step/Zero-pad |
| **Repeat ×N** | Duplicate a row N times | 1–500 copies |
| **Google Sheets Import** | Paste public Sheets URL | Fetches CSV export |
| **Sequential Numbering** | Auto-fill field with TICKET-001 pattern | Zero-padded auto-width |
| **Column Merge** | Combine N fields into one with separator | Custom separator |

### CSV Import Pipeline

```
CSV Text Input
      │
      ▼
┌─────────────────────────────┐
│ 1. Strip UTF-8 BOM (0xFEFF) │  ← Excel/Google Sheets compatibility
└──────────┬──────────────────┘
           │
           ▼
┌─────────────────────────────────────────────────────┐
│ 2. Header Detection (3-tier algorithm)               │
│    a. Exact positional match (original check)        │
│    b. Partial match >50% columns match field names   │
│    c. Header keyword: non-numeric field matching name│
└──────────┬──────────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────┐
│ 3. Parse each line via RFC 4180 parser │
│    - Quoted fields with commas        │
│    - Escaped double-quotes (""→")     │
│    - Unquoted fields                  │
└──────────┬──────────────────┘
           │
           ▼
┌─────────────────────────────┐
│ 4. Truncate each field to MAX_FIELD_LENGTH (4000) │
└──────────┬──────────────────┘
           │
           ▼
┌─────────────────────────────┐
│ 5. Create BulkRow objects (status: 'pending', dataUrl: null) │
└──────────┬──────────────────┘
           │
           ▼
┌─────────────────────────────┐
│ 6. Single set() call via addMultipleRowsWithDifferentData() │
└─────────────────────────────┘
```

### Smart Column Mapper (Feature #3)

When CSV headers don't exactly match form field names:
1. Parse all CSV header columns
2. Auto-map matching headers (case-insensitive)
3. Show dropdown for unmapped columns: map to any form field or skip
4. Show filename column picker: select any CSV column for per-row filenames

### Virtualized Table

Uses `@tanstack/react-virtual` for desktop:
- Only renders visible rows (~15–20 at a time)
- Fixed header row stays in view
- Overscan: 5 rows above/below viewport
- Row height estimate: 48px
- Row count indicator when >20 rows visible

### Validation

- **Touched-only**: Only validates fields the user has interacted with
- **Per-field validation**: email, URL, phone, number (min/max), maxLength, regex pattern
- **Required field detection**: Checks all required fields are filled
- **Status icons**: CheckCircle (done), XCircle (error), Clock (pending), AlertTriangle (missing required), "Queued" badge (row >50)

### Live Encoding (Feature: Auto-Preview)

```typescript
// In BulkDataEntry.tsx useEffect:
useEffect(() => {
  if (!selectedTypeId) return;
  if (useBulkStore.getState().isGenerating) return;
  if (rows.length > 50) return;  // ← CAP: Skip for large datasets

  const timer = setTimeout(() => {
    liveEncodeRows();  // Debounced 300ms
  }, 300);
  return () => clearTimeout(timer);
}, [rows, selectedTypeId, liveEncodeRows]);
```

**Why the 50-row cap?** Auto-encoding 500+ rows on every keystroke would freeze the UI. Step 3 (BulkDownloadPanel) handles heavy generation with chunked batches.

---

## 7. Generation Pipeline (BulkDownloadPanel.tsx)

### Flow Diagram

```
User clicks "Generate & Download" (or auto-triggers on mount)
      │
      ▼
┌──────────────────────────────┐
│ 1. Tier Detection            │
│    getBulkTier(totalRows)    │
│    → Show tier warnings      │
│    → Block if >5000          │
└──────────┬───────────────────┘
           │
           ▼
┌──────────────────────────────┐
│ 2. Set generation state      │
│    isGenerating = true       │
│    generationCancelled = false│
│    generationProgress = 0    │
│    isPaused = false          │
└──────────┬───────────────────┘
           │
           ▼
┌──────────────────────────────┐
│ 3. Device Benchmark (Tier 1) │
│    or Fixed chunk size (2/3) │
│    adaptiveBatchSize = 5-50  │
└──────────┬───────────────────┘
           │
           ▼
┌──────────────────────────────┐
│ 4. Mark all pending → generating (batch update) │
└──────────┬───────────────────┘
           │
           ▼
┌──────────────────────────────────────────────┐
│ 5. LOOP: For each batch (batchStart += adaptiveBatchSize) │
│    ┌────────────────────────────────────┐    │
│    │ a. Pause check: while(isPaused)   │    │
│    │    sleep 250ms, check cancelled   │    │
│    ├────────────────────────────────────┤    │
│    │ b. Cancel check                    │    │
│    ├────────────────────────────────────┤    │
│    │ c. Slice batch rows               │    │
│    ├────────────────────────────────────┤    │
│    │ d. Promise.all: generate each row │    │
│    │    - Read fresh row state          │    │
│    │    - Skip if already done          │    │
│    │    - Resolve per-row type (mixed)  │    │
│    │    - Check required fields         │    │
│    │    - encodeData(row.data)          │    │
│    │    - generateQR(encoded, opts)     │    │
│    │    - Return {id, status, content}  │    │
│    │    - DO NOT save dataUrl           │    │
│    ├────────────────────────────────────┤    │
│    │ e. batchUpdateRowStatus(results)   │    │
│    ├────────────────────────────────────┤    │
│    │ f. Update progress (0–100%)       │    │
│    ├────────────────────────────────────┤    │
│    │ g. document.title = "(XX%) QR..." │    │
│    ├────────────────────────────────────┤    │
│    │ h. yieldToMainThread()            │    │
│    ├────────────────────────────────────┤    │
│    │ i. forceGCHint()                  │    │
│    └────────────────────────────────────┘    │
└──────────┬───────────────────────────────────┘
           │
           ▼
┌──────────────────────────────┐
│ 6. Finalize                  │
│    setGeneratedCount(count)  │
│    isGenerating = false      │
│    setGenerationDone(true)   │  ← Only if NOT cancelled
│    document.title = "QRForge PRO" │
└──────────┬───────────────────┘
           │
           ▼
┌──────────────────────────────┐
│ 7. Scannability Check        │
│    QRCode.create() each row  │
│    → scannabilityMap[id]     │
└──────────────────────────────┘
```

### Mixed Mode Encoding

When `mixedMode` is enabled, each row can have a different QR type:

```typescript
// In generation loop:
const rowType = freshRow._typeId ? getTypeById(freshRow._typeId) : type;
```

This allows WiFi + URL + vCard rows in the same batch. Falls back to the global `selectedTypeId` when `_typeId` is not set.

### Cancel Guard (Critical Fix)

```typescript
// After loop ends:
if (!useBulkStore.getState().generationCancelled) {
  setGenerationDone(true);  // Only show "Done ✓" if NOT cancelled
}
```

**Why this matters**: Without this guard, cancelling mid-generation shows "Done ✓" with 100% progress — users download incomplete ZIPs thinking generation completed.

### Pause/Resume Mechanism

```typescript
// At the start of every batch iteration:
while (useBulkStore.getState().isPaused) {
  await new Promise(r => setTimeout(r, 250));  // Sleep while paused
  if (useBulkStore.getState().generationCancelled) break;
}
```

- Pause button only visible for Tier 2/3 (`getBulkTier().showPause`)
- During pause: amber progress bar, "⏸ Paused" text
- Cancel still works during pause (checks `generationCancelled` every 250ms)

### Document Title Updates

```typescript
// During generation:
document.title = `(${Math.round(progress)}%) QR Generation...`;

// During download:
document.title = `(${Math.min(downloadProgress, 100)}%) Downloading ZIP...`;

// After completion:
document.title = 'QRForge PRO';
```

This allows users to switch tabs and still track progress via browser tab title.

---

## 8. Download Engine (BulkDownloadPanel.tsx)

### Format Support Matrix

| Format | Extension | Method | Label Support | Notes |
|---|---|---|---|---|
| PNG | `.png` | Canvas → toDataURL | Canvas label | Default format |
| JPG | `.jpg` | Canvas → toBlob | Canvas label | White BG forced (no transparency) |
| WebP | `.webp` | Canvas → toBlob | Canvas label | Quality 0.90 |
| Transparent PNG | `.png` | Canvas → pixel strip | Canvas label (opaque strip) | Alpha threshold 0.94 |
| SVG | `.svg` | QRCode.toString | SVG `<text>` element | Vector, infinite zoom |
| PDF Single | `.pdf` | jsPDF | jsPDF text | One QR per page |
| PDF Grid | `.pdf` | jsPDF grid | jsPDF text below cells | 2×2, 3×3, 4×4, 6×6 |
| EPS | `.eps` | Manual PostScript | N/A | Pro print shops |

### ZIP Download Pipeline

```
handleDownload() called
      │
      ▼
┌──────────────────────────────┐
│ 1. Create JSZip instance     │
│    Init verificationData[]   │
└──────────┬───────────────────┘
           │
           ▼
┌────────────────────────────────────────────────────┐
│ 2. LOOP: For each batch (BATCH_SIZE = 5 for heavy, 20 for raster) │
│    ┌──────────────────────────────────────────┐    │
│    │ a. Pause check (same as generation)      │    │
│    ├──────────────────────────────────────────┤    │
│    │ b. Cancel check                          │    │
│    ├──────────────────────────────────────────┤    │
│    │ c. document.title update                 │    │
│    ├──────────────────────────────────────────┤    │
│    │ d. Promise.all: generate each file       │    │
│    │    - Generate QR just-in-time            │    │
│    │    - Apply label if enabled              │    │
│    │    - Convert to format (PNG/JPG/WebP/…)  │    │
│    │    - Return {name, data, base64}         │    │
│    ├──────────────────────────────────────────┤    │
│    │ e. Add files to ZIP                      │    │
│    ├──────────────────────────────────────────┤    │
│    │ f. Collect verification data             │    │
│    ├──────────────────────────────────────────┤    │
│    │ g. yieldToMainThread() + forceGCHint()   │    │
│    └──────────────────────────────────────────┘    │
└──────────┬─────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────┐
│ 3. Add Grid PDF (if layout=grid) │
│    Generate all QRs at 512px │
│    Create multi-page jsPDF   │
│    Add to ZIP as single file │
└──────────┬───────────────────┘
           │
           ▼
┌──────────────────────────────┐
│ 4. Add Verification Certificate CSV │
│    _VERIFICATION_CERTIFICATE.csv │
│    Filename, Content, Status, Timestamp │
└──────────┬───────────────────┘
           │
           ▼
┌──────────────────────────────┐
│ 5. Add Error Report CSV (if errors) │
│    _ERROR_REPORT.csv          │
│    Row, Filename, Error, Data │
└──────────┬───────────────────┘
           │
           ▼
┌──────────────────────────────┐
│ 6. Generate ZIP blob         │
│    zip.generateAsync({       │
│      type: 'blob',           │
│      streamFiles: true       │  ← Streaming ZIP (low RAM)
│    })                        │
└──────────┬───────────────────┘
           │
           ▼
┌──────────────────────────────┐
│ 7. Trigger browser download  │
│    saveAs(blob, fname.zip)   │
└──────────────────────────────┘
```

### Label Mode

#### Canvas Label (PNG, JPG, WebP, Transparent PNG)

```typescript
function addLabelToCanvas(
  canvas: HTMLCanvasElement,
  labelText: string,
  fgColor: string,     // Label text color
  bgColor: string,     // Label background color
  preserveTransparency: boolean  // Critical for transparent PNGs
): HTMLCanvasElement
```

**Transparent PNG Fix**: When `preserveTransparency=true`:
1. Draw QR code FIRST (preserves alpha=0 pixels)
2. Fill ONLY the 30px label strip below the QR
3. Draw label text on the opaque strip

Without this fix, `fillRect(0, 0, w, h)` with bgColor would make all transparent pixels opaque white.

#### SVG Label

```typescript
// Increase SVG height by 30px and add <text> element
svgString = svgString
  .replace(`height="${svgHeight}"`, `height="${newHeight}"`)
  .replace('</svg>', `<text x="50%" y="${svgHeight + 20}" ...>${escapedLabel}</text></svg>`);
```

#### PDF Label

```typescript
// Single page: label text below QR
doc.text(truncatedLabel, pageWidth / 2, y + clampedSizeMM + 6, { align: 'center' });

// Grid page: label text below each cell
doc.text(truncatedLabel, x + qrSize / 2, y + qrSize + 3.5, { align: 'center' });
```

### Label Source Options

| Source | Text Display | Example |
|---|---|---|
| `filename` | `_filename` field or `{typePrefix}-{N}` | `website-url-5` |
| `url` | Encoded content (truncated to 50 chars) | `https://example.com/page...` |
| `data` | First non-empty form field value (truncated to 40) | `John Smith` |

### Bundle Naming Convention

For Repeat ×N batches (>50 identical QR codes):

```
{prefix}-Bundle{N}-Item{M}
e.g., restaurant-menu-Bundle1-Item1 through Bundle1-Item50, Bundle2-Item1...
```

Bundle size: 50 items. Print shops use bundles to track which stack a QR belongs to.

### Smart ZIP Naming

```
{typePrefix}-{count}codes_{date}.zip
e.g., website-url-10codes_2025-01-30.zip
```

Auto-populated from `selectedType.filenamePrefix` when type changes.

### PDF Grid Layout

| Grid Size | QRs Per Page | Use Case |
|---|---|---|
| 2×2 | 4 | Large QR codes for posters |
| 3×3 | 9 | Conference badges |
| 4×4 | 16 | Sticker sheets |
| 6×6 | 36 | Small QR codes for labels |

Paper sizes: A4, Letter, Legal. Footer with generation timestamp.

### EPS Generation (Enterprise)

Generates valid PostScript with:
- `%!PS-Adobe-3.0 EPSF-3.0` header
- BoundingBox
- Custom foreground/background colors
- Each dark module as a filled rectangle
- PostScript coordinate system (origin bottom-left, y-flipped)

### Verification Certificate CSV

Auto-generated in every ZIP download:

```csv
Filename,Encoded Content,Status,Generated At
"website-url-1","https://example.com/page1",OK,2025-01-30T10:30:00.000Z
"website-url-2","https://example.com/page2",OK,2025-01-30T10:30:00.123Z
```

Purpose: Businesses downloading 5,000 codes can programmatically verify each QR maps to the correct URL without manually scanning.

### Error Report CSV

Generated only when errors exist:

```csv
Row Number,Filename,Error Message,Raw Data
5,"website-url-5","Missing required fields","{url: ''}"
12,"website-url-12","Empty encoded content","{url: 'invalid'}"
```

---

## 9. Preview System (BulkQRPreview.tsx)

### Three Modes

| Mode | When Used | Layout |
|---|---|---|
| **Showcase** | Step 3 (download), left panel | Gradient background, glow orbs, rich badges |
| **Full** | Step 2 (data entry), desktop sidebar | Card layout, QR grid, metadata cards |
| **Compact** | Step 2, mobile bottom bar | Single QR + count badge |

### Just-in-Time Preview Images

```typescript
function usePreviewImages(rows, maxImages = 12) {
  const [imageMap, setImageMap] = useState<Record<string, string>>({});
  // Only generates dataUrl for visible rows on-the-fly
  // NOT stored in Zustand state — prevents 1GB RAM usage
  // Uses QRCode.toDataURL at 256px (small preview size)
  // Respects fg/bg/ecc settings
}
```

**Why not store dataUrl in state?** At 5,000 rows, each 256px PNG is ~4KB base64 → 20MB just for previews. At 512px download size, it would be ~100KB each → 500MB. Preview images are generated on-demand and stored only in local component state.

### Preview Limits

| Context | Max Visible | Scroll |
|---|---|---|
| Showcase grid | 12 (2×6) | "View All" modal |
| Full sidebar | 50 | Scrollable with max-height |
| Compact mobile | 1 | No scroll |

### View All Modal

Shows all valid QR codes in a responsive grid (3–5 columns). Click to expand individual QR.

### Expanded QR Overlay

Full-size view of a single QR code with:
- 280px max width
- Encoded content text (truncated)
- QR #N of M label
- Close on Escape or click outside

---

## 10. Session Persistence (BulkQRForgeApp.tsx)

### Architecture: IndexedDB via idb-keyval

```typescript
const IDB_KEY = 'qrforge-bulk-session';

// SAVE: Debounced 2 seconds (subscribed to Zustand changes)
useBulkStore.subscribe((state) => {
  if (state.isGenerating) return;  // Skip during rapid changes
  // Debounce 2000ms...
  // Save to IndexedDB...
});

// RESTORE: On mount (runs once)
useEffect(() => {
  const data = await get(IDB_KEY);
  if (data.selectedTypeId) {
    // Restore all settings + rows
    store.addMultipleRowsWithDifferentData(rowsData);  // Single set() call
    toast.success('Previous session restored!');
  }
}, []);
```

### Smart Save Strategy (Step 7)

```typescript
// For >1000 rows: only save first 500 (without dataUrl)
const rowsToSave = state.rows.length > 1000
  ? state.rows.slice(0, 500).map(r => ({
      id: r.id, data: r.data, encodedContent: r.encodedContent,
      status: 'pending' as const, _filename: r._filename
    }))
  : state.rows.slice(0, 5000).map(r => ({
      id: r.id, data: r.data, encodedContent: r.encodedContent,
      status: 'pending' as const, _filename: r._filename
    }));
```

**Why force `status: 'pending'`?** Stored dataUrls would be stale (wrong colors, wrong size, wrong ECC). Forcing pending ensures full regeneration on restore.

### Saved Data

| Field | Saved? | Notes |
|---|---|---|
| selectedTypeId | ✅ | To restore the correct QR type |
| selectedCategoryId | ✅ | Category context |
| step | ✅ | Which step user was on |
| rows (limited) | ✅ | Max 500 for >1000, max 5000 otherwise |
| totalRows | ✅ | Original count (may differ from saved rows) |
| downloadFormat | ✅ | |
| downloadSize | ✅ | |
| errorCorrectionLevel | ✅ | |
| filename | ✅ | |
| includeDate | ✅ | |
| foregroundColor | ✅ | |
| backgroundColor | ✅ | |
| pdfLayout | ✅ | |
| pdfGridSize | ✅ | |
| qrMargin | ✅ | |
| dataUrl | ❌ | NEVER saved — too large, always stale |
| isGenerating | ❌ | Always false on restore |
| generationProgress | ❌ | Always 0 on restore |

### Quota Exceeded Handling

```typescript
catch (e) {
  toast.warning('Session could not be saved — storage quota exceeded', {
    description: "Your work is safe in this tab, but won't persist if you close it."
  });
}
```

---

## 11. QR Type System

### Architecture: Lazy-Loaded 800KB Dictionary

```typescript
// qr-types.ts uses a Proxy-based lazy loader:
let _qrTypes: QRType[] | null = null;

export function getQRTypes(): QRType[] {
  if (!_qrTypes) {
    _qrTypes = [ /* 1,469 type definitions */ ];
  }
  return _qrTypes;
}

// Backward-compatible export (lazy via Proxy):
export const QR_TYPES = new Proxy([] as QRType[], {
  get(target, prop) {
    if (prop === 'length') return getQRTypes().length;
    return Reflect.get(getQRTypes(), prop);
  }
});
```

### Type Definition

```typescript
interface QRType {
  id: number;
  name: string;
  description: string;
  icon: string;            // Emoji icon
  categoryId: number;
  formFields: FormField[];
  encodeData: (data: Record<string, string>) => string;  // ← THE ENCODER
  popular?: boolean;
  filenamePrefix: string;  // e.g., "website-url"
  subcategory?: string;
}
```

### Category System

```typescript
// qr-categories.ts (5KB — safe for top-level import)
interface QRCategory {
  id: number;
  name: string;
  icon: string;
  description: string;
  typeCount: number;
  color: string;
  active: boolean;  // Only active categories show types
}
// 39 categories, from Communication to Customize QR
```

### Encoding Pipeline

```
User fills form fields → row.data = { url: 'https://example.com', label: 'My Site' }
                              │
                              ▼
                    type.encodeData(row.data)
                              │
                              ▼
                    "https://example.com"  (for URL type)
                    "WIFI:T:WPA;S:MyWiFi;P:password;;"  (for WiFi type)
                    "BEGIN:VCARD\nVERSION:3.0\nFN:John\nEND:VCARD"  (for vCard type)
```

Each type's `encodeData()` function is the bridge between user input and the QR-encodable string.

---

## 12. Security Model

### No Input Sanitization (By Design)

```typescript
// REMOVED: sanitizeInput() — was corrupting legitimate data
// "ConnectOn5G" WiFi SSID became "C5G" due to /on/i regex match
// QR data is binary bytes, not HTML DOM — XSS is impossible upon scanning
// React's {} rendering auto-escapes strings for the data table
```

### Where Sanitization IS Applied

| Context | Method | Why |
|---|---|---|
| SVG rendering | `sanitizeSVG()` | Prevents XSS via `<script>` or `on*` in innerHTML |
| Filenames | `sanitizeFilename()` | Removes special chars: only `[a-zA-Z0-9._-]` |
| CSV output | Double-quote escaping | Prevents CSV injection in verification/error reports |

### ID Generation

```typescript
// Cryptographically secure via crypto.randomUUID()
// Fallback: Date.now() + counter + random(36) for environments without crypto
```

### Client-Side Only

- Zero server calls for QR generation
- Zero tracking/analytics on QR data
- IndexedDB for session persistence (not cookies, not server storage)
- All QR encoding happens in the browser

---

## 13. Performance Architecture

### Critical Performance Decisions

| Decision | Rationale |
|---|---|
| `dataUrl: null` always in state | Prevents ~1GB RAM for 1000+ QRs |
| Just-in-time preview generation | Only 12 images generated at a time |
| Virtualized table (@tanstack/react-virtual) | Renders ~20 rows, not 5000 |
| Batch operations (single `set()` call) | Avoids O(N²) re-renders |
| Lazy QR_TYPES import | 800KB only loads when needed |
| `next/dynamic` for BulkTypeList | Deferred until category click |
| `streamFiles: true` in JSZip | Streaming ZIP, low RAM footprint |
| `yieldToMainThread()` between batches | Keeps UI responsive during generation |
| Debounced auto-save (2 seconds) | Prevents IndexedDB spam during rapid edits |
| `liveEncodeRows` capped at 50 rows | Prevents UI freeze on data entry step |

### Yield Pattern

```typescript
const yieldToMainThread = () => new Promise<void>(resolve => setTimeout(resolve, 0));
```

Called after every batch in:
- `generateAll()` — QR code generation
- `handleDownload()` — ZIP file creation
- `handleDownloadAllFormats()` — All-formats ZIP

### GC Hint Pattern

```typescript
const forceGCHint = async () => {
  await new Promise(resolve => setTimeout(resolve, 0));  // Yield + GC opportunity
  if (typeof window !== 'undefined' && 'gc' in window) {
    try { (window as any).gc(); } catch { /* noop */ }
  }
};
```

Only works in Chromium with `--js-flags="--expose-gc"`. Harmless in other browsers.

### Streaming ZIP

```typescript
zip.generateAsync({ type: 'blob', streamFiles: true }, (metadata) => {
  // metadata.percent — ZIP generation progress
});
```

`streamFiles: true` tells JSZip to stream file data instead of buffering everything in memory. This keeps RAM flat during 5,000-file ZIP generation.

---

## 14. Memory Management

### RAM Budget at Scale

| Scenario | Rows | RAM per QR | Total RAM | Strategy |
|---|---|---|---|---|
| Small batch | 50 | ~4KB | ~200KB | Live preview, store dataUrl |
| Medium batch | 500 | ~4KB | ~2MB | No dataUrl in state, JIT preview |
| Large batch | 2000 | ~4KB | ~8MB | JIT only, Tier 2 warnings |
| Max batch | 5000 | ~4KB | ~20MB | JIT only, Tier 3 warnings, pause/resume |

Note: The "RAM per QR" is for encoded content only (no dataUrl). If dataUrl were stored:
- 512px PNG base64 = ~100KB × 5000 = ~500MB → Browser crash

### Memory Rules

1. **NEVER store `dataUrl` in Zustand state** — `batchUpdateRowStatus()` forces `dataUrl: null`
2. **Preview images generated on-demand** — `usePreviewImages()` hook, max 12–50 images
3. **Download images generated just-in-time** — Each QR re-rendered during ZIP creation
4. **Smart IDB save** — Max 500 rows when >1000 total
5. **Undo/Redo disabled for >100 rows** — Prevents snapshot memory crash

---

## 15. Error Handling & Recovery

### Error Boundary

`BulkErrorBoundary` wraps the entire Bulk QR app:
- Catches render errors
- Shows "Something went wrong" with Try Again / Start Over buttons
- Dev mode shows error stack trace
- Does NOT lose data — rows are in Zustand, not component state

### Row-Level Errors

Each row has `status: 'error'` and `error: string`:
- "Missing required fields"
- "Empty encoded content"
- "No type selected"
- "Generation failed"
- "Row not found" (edge case during generation)

### Retry Failed Rows

```typescript
retryFailedRows(): boolean {
  // Resets all error rows to 'pending' for re-generation
  // Returns false if ALL rows are error (likely systemic issue)
}
```

### Cancel Generation

```typescript
cancelGeneration(): void {
  set({ generationCancelled: true, isGenerating: false, isPaused: false });
}
```

Cancels immediately. Rows already generated remain as `done`. Partially processed rows stay as `pending`. The generationCancelled guard prevents showing "Done ✓" after cancel.

---

## 16. Feature Matrix

| # | Feature | File | Status |
|---|---|---|---|
| 1 | Repeat ×N | BulkDataEntry.tsx | ✅ Built |
| 2 | Power Paste (multi-line) | BulkDataEntry.tsx | ✅ Built |
| 3 | Smart Column Mapper | BulkDataEntry.tsx | ✅ Built |
| 4 | Filename from CSV Column | bulk-store.ts + BulkDataEntry.tsx | ✅ Built |
| 5 | Mixed QR Types per Batch | bulk-store.ts + BulkDownloadPanel.tsx | ✅ Built |
| 6 | Drag-Drop CSV | BulkDataEntry.tsx | ✅ Built |
| 7 | Row Reorder | bulk-store.ts | ✅ Built |
| 8 | Enhanced Status Icons | BulkDataEntry.tsx | ✅ Built |
| 9 | Clear All with Confirm | BulkDataEntry.tsx | ✅ Built |
| 10 | Search/Filter Rows | BulkDataEntry.tsx | ✅ Built |
| 11 | Sort Rows | BulkDataEntry.tsx | ✅ Built |
| 12 | Rename Rows | BulkDataEntry.tsx | ✅ Built |
| 13 | Sequential Numbering | bulk-store.ts + BulkDataEntry.tsx | ✅ Built |
| 14 | Live QR Preview | BulkQRPreview.tsx | ✅ Built |
| 15 | Multi-format ZIP Download | BulkDownloadPanel.tsx | ✅ Built |
| 16 | Google Sheets Import | BulkDataEntry.tsx | ✅ Built |
| 17 | Keyboard Shortcuts | BulkDataEntry.tsx + BulkQRForgeApp.tsx | ✅ Built |
| 18 | Column Merge | bulk-store.ts + BulkDataEntry.tsx | ✅ Built |
| 19 | Live Size Estimate | BulkDataEntry.tsx | ✅ Built |
| 20 | Undo/Redo | bulk-store.ts + BulkDataEntry.tsx | ✅ Built |
| 21 | Label Mode (Print Text) | BulkDownloadPanel.tsx | ✅ Built |
| 22 | Grid PDF Layouts | BulkDownloadPanel.tsx | ✅ Built |
| 23 | Smart ZIP Naming | BulkDownloadPanel.tsx | ✅ Built |
| 24 | URL Sequencer / UTM Builder | BulkDataEntry.tsx | ✅ Built |
| 25 | QR Margin / Quiet Zone | bulk-store.ts + BulkDownloadPanel.tsx | ✅ Built |
| 26 | Verification Certificate CSV | BulkDownloadPanel.tsx | ✅ Built |
| 27 | Error Report CSV | BulkDownloadPanel.tsx | ✅ Built |
| 28 | Bundle Naming (Repeat ×N) | BulkDownloadPanel.tsx | ✅ Built |
| 29 | Tier Detection (1/2/3) | bulk-store.ts | ✅ Built |
| 30 | Device Benchmark | BulkDownloadPanel.tsx | ✅ Built |
| 31 | Pause/Resume Generation | bulk-store.ts + BulkDownloadPanel.tsx | ✅ Built |
| 32 | Progress + Document Title | BulkDownloadPanel.tsx | ✅ Built |
| 33 | GC Hints Between Batches | BulkDownloadPanel.tsx | ✅ Built |
| 34 | Smart IndexedDB Save | BulkQRForgeApp.tsx | ✅ Built |
| 35 | Tier Warnings (Toast) | BulkDownloadPanel.tsx | ✅ Built |
| 36 | Cancel Generation Guard | BulkDownloadPanel.tsx | ✅ Built |
| 37 | Streaming ZIP | BulkDownloadPanel.tsx | ✅ Built |
| 38 | Virtualized Table | BulkDataEntry.tsx | ✅ Built |
| 39 | Just-in-Time Preview | BulkQRPreview.tsx | ✅ Built |
| 40 | Session Restore (IndexedDB) | BulkQRForgeApp.tsx | ✅ Built |
| 41 | Transparent PNG Label Fix | BulkDownloadPanel.tsx | ✅ Built |
| 42 | UTF-8 BOM Stripping | bulk-store.ts | ✅ Built |
| 43 | EPS Format (Pro Print) | BulkDownloadPanel.tsx | ✅ Built |
| 44 | 3-Tier CSV Header Detection | bulk-store.ts | ✅ Built |
| 45 | Mixed Mode Live Encoding | bulk-store.ts | ✅ Built |
| 46 | SEO Content Block | BulkQRForgeApp.tsx | ✅ Built |
| 47 | Sticky Bottom Action Bar (Mobile) | BulkQRForgeApp.tsx | ✅ Built |

---

## 17. Keyboard Shortcuts

| Shortcut | Context | Action |
|---|---|---|
| `Ctrl+Enter` | Any step | Click Generate button |
| `Ctrl+S` | Step 3 | Click Download button |
| `Ctrl+C` | Step 3 (no selection) | Click Copy button |
| `Escape` | Any step | Go back / close panels |
| `/` | Step 1 | Focus search input |
| `Ctrl+Z` | Step 2 | Undo |
| `Ctrl+Shift+Z` | Step 2 | Redo |
| `Ctrl+A` | Step 2 (not in input) | Select all rows |
| `Delete` | Step 2 (not in input, rows selected) | Delete selected rows |
| `Ctrl+Shift+Delete` | Step 2 | Clear all rows |
| `?` | Step 2 (not in input) | Toggle shortcuts panel |

---

## 18. SEO Architecture

### Meta Tags (layout.tsx)

```
Title: "Free Bulk QR Code Generator — Print-Ready Grids & Labels | QRForge PRO"
Description: "Generate up to 5,000 QR codes instantly. CSV import, URL sequencing, custom labels, grid PDFs for badges..."
Keywords: "bulk qr code generator, qr code batch, qr code csv, bulk qr download..."
```

### JSON-LD Structured Data

```json
{
  "@type": "SoftwareApplication",
  "name": "QRForge Bulk QR Generator",
  "applicationCategory": "UtilitiesApplication",
  "operatingSystem": "Web",
  "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" }
}
```

No fake `aggregateRating` — Google penalizes fabricated reviews.

### Content Architecture (Step 1)

- **H1**: "Free Bulk QR Code Generator"
- **H2**: "How Does the Bulk QR Code Generator Work?"
- **H3**: "Premium Features — 100% Free"
- **H3**: "Who Uses Bulk QR Codes?"
- **H3**: "Supported QR Code Types"

### Internal Linking

- PremiumHomePage links to "Free Bulk QR Generator"
- Security badge: "Zero-knowledge · No server processing"

---

## 19. Known Limitations & Design Decisions

### Intentional Limitations

| Limitation | Reason |
|---|---|
| Max 5,000 rows | Browser memory ceiling for ZIP generation |
| Live preview capped at 50 rows | Prevents UI freeze on data entry |
| Undo/Redo disabled >100 rows | Snapshot deep-clone would crash memory |
| IDB saves max 500 rows for >1000 | Prevents storage quota exceeded |
| EPS has no label support | PostScript text rendering is unreliable cross-platform |
| Google Sheets import requires public URL | No OAuth — client-side only |
| `window.gc()` only works with `--js-flags="--expose-gc"` | V8-specific, harmless no-op elsewhere |

### Design Decisions

| Decision | Alternative Considered | Why This Way |
|---|---|---|
| No input sanitization | HTML-escape all inputs | QR data is binary, not DOM. XSS impossible on scan. |
| Force `dataUrl: null` in state | Cache generated images | 5000 × 100KB = 500MB RAM crash |
| Just-in-time generation | Pre-generate all images | Download re-renders each QR but keeps RAM flat |
| IndexedDB over sessionStorage | Server-side sessions | 100% client-side, unlimited storage, survives tab close |
| Zustand over Redux | Context API | Better performance for high-frequency updates |
| Framer Motion for animations | CSS transitions | Better control over stagger, spring physics |
| RFC 4180 CSV parser | String.split(',') | Handles quoted fields, escaped quotes, edge cases |
| 3-tier header detection | Exact match only | Prevents "FirstName" QR codes from Salesforce exports |

---

## 20. Dependency Map

### npm Dependencies

| Package | Version | Purpose |
|---|---|---|
| `zustand` | ^4.x | State management |
| `qrcode` | ^1.5.x | QR code generation (canvas, SVG, data URL) |
| `jszip` | ^3.10.x | ZIP file creation with streaming |
| `jspdf` | ^2.5.x | PDF generation (dynamically imported) |
| `@tanstack/react-virtual` | ^3.14.x | Virtualized table rendering |
| `idb-keyval` | ^6.2.x | IndexedDB wrapper for session persistence |
| `framer-motion` | ^11.x | Animations and transitions |
| `sonner` | ^1.x | Toast notifications |
| `lucide-react` | ^0.x | Icon library |

### Internal Dependencies

```
bulk-store.ts
  ├── qr-types.ts (getTypeById for type resolution)
  └── No other internal deps

BulkDownloadPanel.tsx
  ├── bulk-store.ts (state + getBulkTier + MAX_BULK_ROWS)
  ├── qr-types.ts (getTypeById for mixed mode)
  ├── qr-generator.ts (generateQR, sanitizeFilename, copy utilities)
  └── qrcode (direct for canvas/dataURL/PDF/EPS generation)

BulkDataEntry.tsx
  ├── bulk-store.ts (all state + actions)
  ├── qr-categories.ts (CATEGORIES, lightweight)
  └── qr-types.ts (getTypeById, FormField type)

BulkQRPreview.tsx
  ├── bulk-store.ts (state)
  ├── qr-types.ts (getTypeById)
  └── qrcode (direct for preview generation)

BulkQRForgeApp.tsx
  ├── bulk-store.ts (all state)
  ├── qr-categories.ts (NOT qr-types — performance)
  └── idb-keyval (session persistence)

BulkCategoryGrid.tsx
  ├── bulk-store.ts (search, category selection)
  ├── qr-categories.ts (CATEGORIES, isCategoryActive, QRType)
  └── qr-types.ts (getQRTypes lazy, POPULAR_TYPE_IDS)

BulkTypeList.tsx
  ├── bulk-store.ts (category, type selection, search)
  ├── qr-categories.ts (CATEGORIES, isCategoryActive, QRType)
  └── qr-types.ts (getQRTypes lazy)
```

---

## Appendix A: Critical Bug Fixes Applied

| Bug | Impact | Fix |
|---|---|---|
| `sanitizeInput()` data corruption | "ConnectOn5G" WiFi SSID → "C5G" | Removed entirely, use `truncateField()` only |
| Cancel shows "Done ✓" | Users download incomplete ZIPs | `generationCancelled` guard prevents false "done" state |
| Power Paste O(N²) | 500-row paste = 250,000 re-renders | `addMultipleRowsWithDifferentData()` — single `set()` |
| IndexedDB quota crash | 5000 rows × 100KB dataUrl = crash | Smart save (first 500 rows, no dataUrl) |
| Transparent PNG + Label | Transparent background becomes opaque | `preserveTransparency=true` — draw QR first, fill label strip only |
| 4K PDF crop | 4096px QR → 347mm → cropped image | `clampedSizeMM` for render resolution |
| UTF-8 BOM import failure | Excel CSVs with BOM corrupt first field | Strip `0xFEFF` character before parsing |
| Mixed mode encoding | WiFi rows encoded as URLs | Per-row `_typeId` resolution in both `liveEncodeRows` and `generateAll` |

---

## Appendix B: Data Flow Diagrams

### Single Row Lifecycle

```
CREATE: addRow() / importCSV() / Power Paste / URL Sequencer
    ↓
row = { id, data: {}, encodedContent: '', dataUrl: null, status: 'pending' }
    ↓
EDIT: updateRowData() → status reverts to 'pending' if was 'done'
    ↓
LIVE ENCODE: liveEncodeRows() (if ≤50 rows)
    ↓
row = { ..., encodedContent: 'https://...', status: 'done' }
    ↓
GENERATE: generateAll() → batch loop
    ↓
row = { ..., encodedContent: 'https://...', status: 'done', dataUrl: null }
    ↓
DOWNLOAD: handleDownload() → just-in-time QR generation → ZIP file
```

### Error Recovery Flow

```
row.status === 'error'
    ↓
User clicks "Retry Failed"
    ↓
retryFailedRows() → status = 'pending'
    ↓
Next generation picks them up
    ↓
If ALL rows error → retryFailedRows() returns false (systemic issue)
```

---

*End of Bulk QR Architecture Document. This is a living reference — update when features change.*
