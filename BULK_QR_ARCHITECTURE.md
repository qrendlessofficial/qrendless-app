# QRForge PRO — Bulk QR Architecture Document

> **Single Source of Truth** — This document accurately reflects every line of the actual source code.
> Last updated: 2025-03-04

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [File Architecture](#2-file-architecture)
3. [State Management — bulk-store.ts](#3-state-management--bulk-storets)
4. [3-Step User Flow](#4-3-step-user-flow)
5. [Tier Detection System](#5-tier-detection-system)
6. [Step 1 — Category & Type Selection](#6-step-1--category--type-selection)
7. [Step 2 — Data Entry Engine](#7-step-2--data-entry-engine)
8. [Step 3 — Generation Pipeline](#8-step-3--generation-pipeline)
9. [Step 3 — Download Engine](#9-step-3--download-engine)
10. [Preview System](#10-preview-system)
11. [Session Persistence](#11-session-persistence)
12. [QR Type System](#12-qr-type-system)
13. [Security Model](#13-security-model)
14. [Performance Architecture](#14-performance-architecture)
15. [Memory Management](#15-memory-management)
16. [Error Handling](#16-error-handling)
17. [Feature Matrix](#17-feature-matrix)
18. [Keyboard Shortcuts](#18-keyboard-shortcuts)
19. [SEO Architecture](#19-seo-architecture)
20. [Known Limitations](#20-known-limitations)
21. [Dependency Map](#21-dependency-map)
22. [Data Flow Diagrams](#22-data-flow-diagrams)
23. [Architecture Verdict Matrix](#23-architecture-verdict-matrix)

---

## 1. System Overview

QRForge PRO Bulk is a **100% browser-based** bulk QR code generator capable of producing up to 5,000 QR codes in a single session. All processing — encoding, rendering, ZIP compilation — happens client-side. No data ever leaves the user's device.

### Core Principles

| Principle | Implementation |
|-----------|---------------|
| **Zero Server Processing** | All QR generation, encoding, and ZIP compilation runs in the browser |
| **Privacy First** | No cookies, no analytics, no server calls — IndexedDB for session persistence only |
| **Device-Adaptive** | 3-tier system with runtime benchmark adjusts batch sizes to device capability |
| **Crash-Resistant** | 9 core performance steps + 4 edge-case patches + 3 critical fixes prevent OOM |
| **Cache-Aware** | Repeat generation cache skips already-done rows; settings changes invalidate cache |

### Architecture Stats

- **QR Types**: 1,469 types across 39 categories
- **Download Formats**: PNG, JPG, WebP, Transparent PNG, SVG, PDF, EPS (7 formats)
- **Max Rows**: 5,000 hard cap (`MAX_BULK_ROWS`)
- **Session Persistence**: IndexedDB via `idb-keyval` with smart row limits
- **State Management**: Zustand store (`useBulkStore`) — single source of truth

---

## 2. File Architecture

```
src/
├── lib/
│   ├── bulk-store.ts          # Central Zustand store — all bulk state & actions
│   ├── qr-types.ts            # 1,469 QR type definitions (lazy-loaded getter)
│   ├── qr-categories.ts       # Lightweight category/type metadata
│   ├── qr-generator.ts        # Core QR generation, export, clipboard, print
│   └── qr-visual-utils.ts     # Visual utility functions (scan distance, etc.)
├── components/
│   └── qr/
│       ├── BulkQRForgeApp.tsx     # Root orchestrator — steps, persistence, shortcuts
│       ├── BulkCategoryGrid.tsx   # Step 1a: Category selection grid
│       ├── BulkTypeList.tsx       # Step 1b: Type list (lazy-loaded)
│       ├── BulkDataEntry.tsx      # Step 2: Data entry, CSV import, Power Paste
│       ├── BulkQRPreview.tsx      # Live QR preview panel
│       ├── BulkDownloadPanel.tsx  # Step 3: Generation + Download engine
│       └── PrintSizeSelector.tsx  # Size/ECC editor sub-component
```

### Component Responsibilities

| Component | Lines | Role |
|-----------|-------|------|
| `bulk-store.ts` | ~980 | State management, CSV parsing, row CRUD, undo/redo, live encoding |
| `BulkDownloadPanel.tsx` | ~2100+ | Generation pipeline, download engine, format rendering, ZIP compilation |
| `BulkQRForgeApp.tsx` | ~710 | Step routing, session persistence, keyboard shortcuts, error boundary |
| `BulkDataEntry.tsx` | — | Data entry forms, CSV import, Power Paste, sequential numbering |
| `BulkQRPreview.tsx` | — | Live QR preview with canvas rendering |
| `qr-generator.ts` | ~1086 | QR generation, PNG/JPG/WebP/SVG/PDF/EPS export, clipboard, print |

---

## 3. State Management — bulk-store.ts

### 3.1 Store Type

```typescript
export type BulkStep = 'choose-type' | 'bulk-data' | 'download';
export const MAX_BULK_ROWS = 5000;
```

### 3.2 BulkRow Interface

```typescript
export interface BulkRow {
  id: string;                    // crypto.randomUUID-based
  data: Record<string, string>;  // Form field values
  encodedContent: string;        // Encoded QR string (URL, vCard, etc.)
  dataUrl: string | null;        // ALWAYS null in bulk state (RAM optimization)
  status: 'pending' | 'generating' | 'done' | 'error';
  error?: string;
  _filename?: string;            // CSV-derived filename (Feature #4)
  _typeId?: number;              // Per-row type ID for mixed mode (Feature #5)
}
```

**Critical**: `dataUrl` is **always null** in bulk state. This saves ~1GB RAM for 1,000+ QRs. Images are generated just-in-time during download.

### 3.3 Core State Fields

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `step` | `BulkStep` | `'choose-type'` | Current wizard step |
| `selectedCategoryId` | `number \| null` | `null` | Selected category |
| `selectedTypeId` | `number \| null` | `null` | Selected QR type |
| `rows` | `BulkRow[]` | `[]` | All data rows |
| `selectedRowIds` | `Set<string>` | `new Set()` | Selected rows for bulk actions |
| `searchQuery` | `string` | `''` | Row search filter |
| `downloadFormat` | `7 format keys` | `'png'` | Download format |
| `downloadSize` | `number` | `512` | Pixel size (256–4096) |
| `errorCorrectionLevel` | `'L'\|'M'\|'Q'\|'H'` | `'M'` | ECC level |
| `filename` | `string` | `'qrforge-bulk'` | ZIP filename prefix |
| `includeDate` | `boolean` | `false` | Append date to filename |
| `foregroundColor` | `string` | `'#000000'` | QR foreground color |
| `backgroundColor` | `string` | `'#ffffff'` | QR background color |
| `pdfLayout` | `'single'\|'grid'` | `'single'` | PDF layout mode |
| `pdfGridSize` | `2\|3\|4\|6` | `3` | Grid dimensions |
| `qrMargin` | `number` | `4` | Quiet zone modules (0–5) |
| `includeLabel` | `boolean` | `false` | Print text under QR |
| `labelSource` | `'filename'\|'url'\|'data'` | `'filename'` | Label text source |
| `isGenerating` | `boolean` | `false` | Generation in progress |
| `generatedCount` | `number` | `0` | Count of generated QRs |
| `generationProgress` | `number` | `0` | Progress percentage |
| `generationCancelled` | `boolean` | `false` | Cancellation flag |
| `isPaused` | `boolean` | `false` | Pause flag |
| `mixedMode` | `boolean` | `false` | Per-row type mode |
| `filenameColumn` | `string \| null` | `null` | CSV filename column |
| `sequentialConfig` | `SequentialConfig` | see below | Sequential numbering |
| `columnMerge` | `ColumnMergeConfig` | see below | Column merge |
| `undoStack` / `redoStack` | `UndoSnapshot[]` | `[]` | Undo/redo history |

### 3.4 Sequential Numbering Config (Feature #13)

```typescript
export interface SequentialConfig {
  prefix: string;    // Default: 'TICKET-'
  start: number;     // Default: 1
  step: number;      // Default: 1
  field: string;     // Target form field name
  enabled: boolean;  // Default: false
}
```

### 3.5 Column Merge Config (Feature #18)

```typescript
export interface ColumnMergeConfig {
  fields: string[];      // Fields to merge
  separator: string;     // Default: ' - '
  enabled: boolean;      // Default: false
  targetField: string;   // Output field name
}
```

### 3.6 Cache Invalidation Setters

**PATCH 2**: When QR-affecting settings change, all rows are reset to `'pending'` status to prevent stale QRs in ZIP downloads. This is the repeat-generation cache bypass mechanism.

```typescript
// These setters invalidate the cache by resetting row status:
setErrorCorrectionLevel: (level) => set((state) => ({
  errorCorrectionLevel: level,
  rows: state.rows.map(r => ({ ...r, status: 'pending' as const })),
})),

setDownloadSize: (size) => set((state) => ({
  downloadSize: size,
  rows: state.rows.map(r => ({ ...r, status: 'pending' as const })),
})),

setForegroundColor: (color) => set((state) => ({
  foregroundColor: color,
  rows: state.rows.map(r => ({ ...r, status: 'pending' as const })),
})),

setBackgroundColor: (color) => set((state) => ({
  backgroundColor: color,
  rows: state.rows.map(r => ({ ...r, status: 'pending' as const })),
})),
```

Settings that do **not** affect QR content (filename, includeDate, pdfLayout, etc.) do not reset rows.

### 3.7 Row ID Generation

```typescript
function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `row-${crypto.randomUUID()}`;
  }
  return `row-${Date.now()}-${++rowCounter}-${Math.random().toString(36).slice(2, 8)}`;
}
```

Uses `crypto.randomUUID` for cryptographically secure unique IDs with a fallback for environments that don't support it.

### 3.8 CSV Parsing

The store implements RFC 4180-compliant CSV parsing in `parseCSVLine()`:
- Handles quoted fields containing commas
- Handles escaped double-quotes (`""` inside quoted fields)
- Handles unquoted fields
- Strips UTF-8 BOM (`\uFEFF`) from Excel/Google Sheets exports
- Smart header detection with 3 checks: exact positional match, partial match (>50%), and header keyword match

---

## 4. 3-Step User Flow

```
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   Step 1:        │     │   Step 2:        │     │   Step 3:        │
│   Choose Type    │────▶│   Enter Data     │────▶│   Generate &     │
│                  │     │                  │     │   Download       │
│  Category Grid   │     │  CSV / Paste /   │     │  ZIP / PDF /     │
│  Type List       │     │  Manual Entry    │     │  Single / All    │
│  Popular Pills   │     │  Live Preview    │     │  7 Formats       │
└──────────────────┘     └──────────────────┘     └──────────────────┘
     choose-type              bulk-data                download
```

### Step Transitions

- `choose-type` → `bulk-data`: When user selects a QR type (auto-transition)
- `bulk-data` → `download`: When user clicks "Generate & Download"
- Any step → `choose-type`: Via `goBack()` or `resetAll()`
- `goBack()` from `download` or `bulk-data` clears rows and resets to initial state

### Step Indicator

The `StepIndicator` component renders a 3-step progress bar with:
- Completed steps (green background)
- Current step (solid emerald)
- Future steps (muted)
- Mobile-responsive with short labels

---

## 5. Tier Detection System

The tier system determines performance strategy based on row count:

```typescript
export function getBulkTier(rowCount: number) {
  if (rowCount <= 500) return { tier: 1 as const, color: 'none' as const, chunkSize: 10, showPause: false };
  if (rowCount <= 2000) return { tier: 2 as const, color: 'yellow' as const, chunkSize: 20, showPause: true };
  return { tier: 3 as const, color: 'orange' as const, chunkSize: 5, showPause: true };
}
```

| Tier | Rows | Chunk Size | Pause/Resume | Warning | Strategy |
|------|------|------------|-------------|---------|----------|
| **Tier 1** | 1–500 | Device benchmark (5–50) | No | None | Full speed, device-adaptive batch size |
| **Tier 2** | 501–2,000 | 20 | Yes | Yellow toast with ETA | Moderate parallelism, pause available |
| **Tier 3** | 2,001–5,000 | 5 | Yes | Red toast (8–10s) | Conservative batching, pause required |

### Why Tier 3 has smaller chunk size (5) than Tier 2 (20)

Tier 3 processes 2,000+ rows which creates significant memory pressure. Smaller chunks:
1. Reduce peak RAM usage (fewer canvases in memory simultaneously)
2. Allow more frequent GC between chunks
3. Keep the UI responsive for pause/cancel actions
4. Prevent browser tab crashes on low-end devices

---

## 6. Step 1 — Category & Type Selection

### Category Grid (`BulkCategoryGrid`)

Displays 39 categories as clickable cards with:
- Category icon and name
- Active/inactive state (some categories hidden via `isCategoryActive`)
- Smooth Framer Motion animations

### Type List (`BulkTypeList`)

**Lazy-loaded** via `next/dynamic` to avoid parsing the 800KB+ QR_TYPES dictionary on initial load:

```typescript
const BulkTypeList = dynamic(() => import('@/components/qr/BulkTypeList'), {
  ssr: false,
  loading: () => <LoadingSpinner />,
});
```

Features:
- Search/filter by type name
- Popular type pills for quick access
- Auto-sets `selectedCategoryId` when selecting via popular pills
- Clears rows when type changes

### Popular Type Quick Access

Users can bypass the category grid by clicking popular type pills. The store auto-sets the category ID:

```typescript
setSelectedType: (id) => {
  const typeData = getTypeById(id);
  const categoryId = typeData ? typeData.categoryId : null;
  set({
    selectedTypeId: id,
    selectedCategoryId: categoryId ?? get().selectedCategoryId,
    rows: id !== get().selectedTypeId ? [] : get().rows,
    selectedRowIds: new Set<string>(),
  });
},
```

---

## 7. Step 2 — Data Entry Engine

### Data Entry Methods

1. **Manual Entry**: Add individual rows with form fields
2. **CSV Import**: Upload CSV with automatic header detection and column mapping
3. **Power Paste**: Paste multiple values at once
4. **Sequential Numbering**: Auto-generate numbered sequences (Feature #13)
5. **Column Merge**: Combine multiple columns into one (Feature #18)
6. **Repeat ×N**: Duplicate any row hundreds of times

### CSV Import Pipeline

```
CSV File → UTF-8 BOM Strip → Line Split → Header Detection
→ Column Mapping → Field Truncation → Row Creation → MAX_BULK_ROWS Cap
```

#### Smart CSV Column Picker (Feature #3)

`importCSVWithMapping()` allows mapping CSV columns to form fields:
- User selects which CSV column maps to which form field
- Optional filename column extraction (Feature #4)
- Respects `MAX_BULK_ROWS` and `MAX_CSV_ROWS` (10,000) limits

### Row Operations

All row operations enforce `MAX_BULK_ROWS` (5,000):
- `addRow()`, `addRowWithDefaults()`, `addMultipleRows()`, `addMultipleRowsWithDifferentData()`
- `duplicateRow()`, `duplicateRows()`
- `removeRow()`, `removeRows()`, `removeSelectedRows()`
- `reorderRows()`
- `retryFailedRows()` — resets error rows to pending, returns `false` if ALL rows are errors (systemic issue)

### Live Encoding

`liveEncodeRows()` encodes rows that have all required fields filled:
- **CRITICAL FIX 1**: Hard cap at 50 rows INSIDE the function (not just the useEffect that calls it)
- Rows beyond index 50 are skipped — they display a "Queued" badge
- Skips rows already `done` with `encodedContent`
- Skips rows currently `generating`
- Supports mixed mode (per-row type via `_typeId`)

```typescript
liveEncodeRows: () => {
  const MAX_LIVE_ENCODE = 50;
  const rowsSlice = state.rows.slice(0, MAX_LIVE_ENCODE);
  // ... only process first 50 rows
}
```

### Undo/Redo (Feature #20)

- Max 30 undo snapshots (`MAX_UNDO_HISTORY`)
- Disabled for datasets > 100 rows to prevent memory crash
- Deep-clones row data (including `data` object) per snapshot

---

## 8. Step 3 — Generation Pipeline

### Pipeline Overview

The `generateAll()` function in `BulkDownloadPanel.tsx` implements the following ordered pipeline:

```
Step 0: Repeat Generation Cache Check (Step 9)
  ↓
Step 1: Tier Detection + Warnings (Step 8)
  ↓
Step 2: Device Benchmark → Adaptive Batch Size
  ↓
Step 3: Filter rows to process (skip done rows)
  ↓
Step 4: Batch processing loop with pause/resume
  ↓
Step 5: Progress/Speed/Title updates per batch
  ↓
Step 6: RAM cleanup per batch
  ↓
Step 7: Scannability verification
```

### Step 0: Repeat Generation Cache (Step 9)

Before any processing, the pipeline checks if all rows are already done:

```typescript
const rowsToProcess = rowsSnapshot.filter(
  row => row.status !== 'done' || !row.encodedContent
);

// Full cache hit: all rows already done — skip the entire loop
if (rowsToProcess.length === 0 && rowsSnapshot.length > 0) {
  toast.info('QR data already generated! Preparing your download...');
  setIsGenerating(false);
  setGenerationProgress(100);
  setGeneratedCount(rowsSnapshot.length);
  setGenerationDone(true);
  return;
}
```

Two cache scenarios:
- **Full cache hit**: All rows done → instant return, no re-encoding
- **Partial cache hit**: Some rows done → only process pending/error rows

### Step 1: Tier Warnings (Step 8)

```typescript
if (totalRows > MAX_BULK_ROWS) {
  toast.error(`Maximum limit reached (${MAX_BULK_ROWS}). For ${totalRows.toLocaleString()}+ QRs, please use our API.`, { duration: 8000 });
  return; // Hard block
}

if (tier.tier === 2) {
  const estMinutes = Math.ceil(totalRows * 0.03);
  toast.warning(`Large batch (${totalRows.toLocaleString()} QRs) — estimated ~${estMinutes} minute${estMinutes > 1 ? 's' : ''}. Keep tab open.`, { duration: 6000 });
}

if (tier.tier === 3) {
  const estMinutes = Math.ceil(totalRows * 0.05);
  toast.error(`Very large batch (${totalRows.toLocaleString()} QRs) — estimated ~${estMinutes} minutes. Do not close tab or switch apps. Keep device plugged in.`, { duration: 10000 });
}
```

### Step 2: Device Benchmark

```typescript
const benchmarkDevice = useCallback(() => {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 10;
    const start = performance.now();
    for (let i = 0; i < 50; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#000' : '#fff';
      ctx.fillRect(0, 0, 512, 512);
    }
    const elapsed = performance.now() - start;

    if (elapsed < 10) return 50;  // Beast machine
    if (elapsed < 30) return 20;  // Good laptop
    if (elapsed < 60) return 10;  // Average device
    return 5;                      // Slow / budget device
  } catch {
    return 10; // Default fallback
  }
}, []);
```

| Elapsed Time | Classification | Batch Size |
|-------------|---------------|------------|
| < 10ms | Beast machine | 50 |
| < 30ms | Good laptop | 20 |
| < 60ms | Average device | 10 |
| ≥ 60ms | Slow / budget | 5 |

Batch size is only used for Tier 1. Tiers 2 and 3 use fixed chunk sizes from `getBulkTier()`.

### Step 3: Batch Processing Loop

```typescript
for (let batchStart = 0; batchStart < rowsToProcess.length; batchStart += adaptiveBatchSize) {
  // Pause/Resume check (Step 4)
  while (useBulkStore.getState().isPaused) {
    await new Promise(r => setTimeout(r, 250));
    if (useBulkStore.getState().generationCancelled) break;
  }

  // Process batch in parallel
  const results = await Promise.all(batchRows.map(async (row) => {
    // ... encode, generate, return status
  }));

  // Batch update state
  batchUpdateRowStatus(results);

  // Progress + Speed + Title (Step 5)
  // RAM Cleanup (Step 6)
}
```

### Step 4: Pause/Resume

- 250ms polling interval while paused
- Available only for Tier 2 & 3 (controlled by `getBulkTier().showPause`)
- Cancel check inside pause loop
- `togglePause()` flips `isPaused` boolean in store

### Step 5: Progress/Speed/Tab Title

```typescript
// Calculate generation speed (QR/sec)
if (generationStartTime) {
  const elapsedSec = (Date.now() - generationStartTime) / 1000;
  if (elapsedSec > 0.5) {
    setGenerationSpeed(Math.round(totalProcessed / elapsedSec));
  }
}

// Update browser tab title
document.title = `(${Math.round(progress)}%) QR Generation...`;

// Reset on finish
document.title = 'QRForge PRO';
```

Speed display waits 0.5s for stable measurement. ETA calculation uses elapsed time / progress fraction.

### Step 6: Aggressive RAM Cleanup

Between every batch:

```typescript
// Null out results array after ZIP add
(results as unknown[])[ri] = null;

// Yield to main thread
await yieldToMainThread();

// Force GC hint
await forceGCHint();
```

Where `forceGCHint`:
```typescript
const forceGCHint = useCallback(async () => {
  await new Promise(resolve => setTimeout(resolve, 0));
  if (typeof window !== 'undefined' && 'gc' in window) {
    try { (window as unknown as { gc: () => void }).gc(); } catch { /* noop */ }
  }
}, []);
```

### Step 7: Scannability Verification

After generation completes, every done row is verified:

```typescript
const scanResults: Record<string, boolean> = {};
for (const row of finalRows) {
  if (row.status === 'done' && row.encodedContent) {
    try {
      QRCode.create(row.encodedContent, { errorCorrectionLevel: ecc });
      scanResults[row.id] = true;
    } catch {
      scanResults[row.id] = false;
    }
  }
}
setScannabilityMap(scanResults);
```

### Cancellation Behavior

When user cancels mid-generation:
- `generationCancelled` flag is set to `true`
- Current batch completes but no new batches start
- `generationDone` is **not** set to `true` (prevents "Done ✓" with incomplete data)
- Progress bar shows amber "⚠ Cancelled" state

---

## 9. Step 3 — Download Engine

### Download Flow

```
User clicks Download
  ↓
CRITICAL FIX 2: Transparent PNG auto-downgrade (>1000 rows → 256px)
  ↓
CRITICAL FIX 3: Split ZIP decision (>2000 rows → split into 1000-QR chunks)
  ↓
generateAndDownloadZip() per chunk
  ↓
Batch rendering (20 raster / 5 heavy per batch)
  ↓
ZIP compilation with streamFiles:true
  ↓
PATCH 3: ZIP OOM Protection try/catch
  ↓
Download trigger via <a> click
```

### Format-Specific Rendering

| Format | Method | RAM Cleanup |
|--------|--------|-------------|
| PNG | `QRCode.toCanvas()` → `toDataURL()` → base64 | `canvas.width = 0; canvas.height = 0; canvas = null` |
| JPG | `QRCode.toCanvas()` → `toBlob('image/jpeg', 0.92)` | Same + blob consumed |
| WebP | `QRCode.toCanvas()` → `toBlob('image/webp', 0.90)` | Same |
| Transparent PNG | Render white BG → `getImageData()` → strip white → `toBlob()` | PATCH 1: `imageData = null; px = null; canvas.width = 0` |
| SVG | `QRCode.toString({ type: 'svg' })` | String only, no canvas |
| PDF | Dynamic `import('jspdf')` → single or grid | Blob consumed |
| EPS | `QRCode.create()` → PostScript string | String only, no canvas |

### CRITICAL FIX 2: Transparent PNG Auto-Downgrade

```typescript
let effectiveDownloadSize = downloadSize;
if (downloadFormat === 'png-transparent' && validRows.length > 1000 && downloadSize > 256) {
  effectiveDownloadSize = 256;
  toast.warning('Large batch + Transparent PNG: Resolution reduced to 256px for stability.', { duration: 6000 });
}
```

**Why**: `getImageData()` + pixel manipulation runs on the main thread. For 5,000 rows at 512px, this allocates ~5GB of RGBA buffers. Downgrading to 256px cuts this by 4×.

### CRITICAL FIX 3: Split ZIPs for 2000+ Rows

```typescript
const SPLIT_THRESHOLD = 2000;
const SPLIT_CHUNK_SIZE = 1000;

if (validRows.length > SPLIT_THRESHOLD) {
  const totalChunks = Math.ceil(validRows.length / SPLIT_CHUNK_SIZE);
  for (let chunkIdx = 0; chunkIdx < totalChunks; chunkIdx++) {
    const chunkRows = validRows.slice(chunkStart, chunkEnd);
    await generateAndDownloadZip(chunkRows, chunkFname, qrOpts, effectiveDownloadSize, chunkStart);

    // Brief pause between ZIPs to let GC run
    if (chunkIdx < totalChunks - 1) {
      await new Promise(r => setTimeout(r, 500));
      await forceGCHint();
    }
  }
}
```

**Why**: A single 5,000-PNG ZIP at 512px is ~200–300MB. The final Blob must be held entirely in RAM. Splitting caps each Blob at ~60MB.

### Label Mode

Adds text labels below QR codes for offline identification:
- Canvas-based for raster formats (adds 30px label strip below QR)
- SVG `<text>` element for SVG format
- PDF text rendering for PDF format
- **Transparency-preserving**: For transparent PNGs, draws QR first then fills only the label strip

### Bundle Naming Convention

For repeat batches (identical QR codes), filenames use bundle naming:
1. **Priority 1**: CSV-derived `_filename`
2. **Priority 2**: Bundle naming for repeats (`prefix-Bundle1-Item1`)
3. **Priority 3**: Sequential naming (`prefix-1`)

### Verification Certificate CSV

Every ZIP includes `_VERIFICATION_CERTIFICATE.csv`:
```
Filename,Encoded Content,Status,Generated At
"website-url-1","https://example.com",OK,2025-03-04T12:00:00.000Z
```

### Error Report CSV

When any rows fail, `_ERROR_REPORT.csv` is included:
```
Row Number,Filename,Error Message,Raw Data
1,"Row 1","Missing required fields","{""url"":""""}"
```

### Download All Formats

Generates all 7 formats for each QR in one ZIP, organized by folders:
- **Loop 1**: Raster formats (PNG, JPG, WebP, Transparent PNG) — batch 20
- **Loop 2**: Heavy formats (SVG, PDF, EPS) — batch 5

Separate loops prevent OOM crashes from running all 7 formats simultaneously.

---

## 10. Preview System

### Live Preview Panel (`BulkQRPreview`)

- Renders QR codes in real-time as data is entered
- Desktop: 40% sidebar on the right
- Mobile: Compact sticky area at bottom (140px max height)
- Download step: Full showcase mode with gradient background

### Preview Optimization

- Only rows with `status === 'done'` and `encodedContent` are rendered
- Live encoding (50-row cap) provides instant preview for the first 50 rows
- Rows beyond 50 show "Queued" badge

---

## 11. Session Persistence

### Implementation: `useSessionPersistence()` in `BulkQRForgeApp.tsx`

Uses `idb-keyval` for IndexedDB persistence:

```typescript
const IDB_KEY = 'qrforge-bulk-session';
```

### Save Strategy (Step 7: Smart IndexedDB Save)

```typescript
// >1000 rows → save first 500 only (prevent IDB quota crash)
// ≤1000 rows → save up to 5000
const rowsToSave = state.rows.length > 1000
  ? state.rows.slice(0, 500).map(r => ({
      id: r.id, data: r.data, encodedContent: r.encodedContent,
      status: (r.status === 'done' && r.encodedContent) ? 'done' : 'pending',
      _filename: r._filename,
    }))
  : state.rows.slice(0, 5000).map(r => ({
      id: r.id, data: r.data, encodedContent: r.encodedContent,
      status: (r.status === 'done' && r.encodedContent) ? 'done' : 'pending',
      _filename: r._filename,
    }));
```

### Save Behavior

- Debounced 2 seconds
- Skips saving during generation (rows are rapidly changing)
- Skips if JSON hasn't changed since last save
- Warns user once when large batch auto-save limit kicks in
- Toasts on quota exceeded error

### Restore Behavior

- On mount, checks IndexedDB for existing session
- Only restores if store is at initial state (`choose-type` + no `selectedTypeId`)
- Preserves `'done'` status for rows with `encodedContent` (prevents re-encoding)
- Generates new row IDs (old IDs are not reused)
- `dataUrl` is always `null` in restored rows (never persisted — too large)
- Shows success toast with row count

### Saved Fields

| Always Saved | Conditionally Saved |
|-------------|-------------------|
| `selectedTypeId` | `rows` (first 500/5000) |
| `selectedCategoryId` | `totalRows` count |
| `step` | |
| `downloadFormat` | |
| `downloadSize` | |
| `errorCorrectionLevel` | |
| `filename` | |
| `includeDate` | |
| `foregroundColor` | |
| `backgroundColor` | |
| `pdfLayout` | |
| `pdfGridSize` | |
| `qrMargin` | |

---

## 12. QR Type System

### Type Definition

```typescript
interface QRType {
  id: number;
  name: string;
  description: string;
  icon: string;
  categoryId: number;
  popular?: boolean;
  filenamePrefix: string;
  formFields: FormField[];
  encodeData: (data: Record<string, string>) => string;
}
```

### Lazy Loading

The 1,469-type array is wrapped in a getter function to avoid parsing on initial load:

```typescript
let _QR_TYPES: QRType[] | null = null;

export function getQRTypes(): QRType[] {
  if (!_QR_TYPES) {
    _QR_TYPES = [ /* ... 14,000+ lines ... */ ];
  }
  return _QR_TYPES;
}
```

### Categories (39 total)

Communication, Social Media, Payment, Business & Marketing, Identity Cards, Events, Location, WiFi, Food & Restaurant, Crypto, Healthcare, Education, Travel, Real Estate, Automotive, Environment, Religion, Government, Legal, Media, Sports, Technology, Utility, and more.

### Type Encoding

Each type has an `encodeData()` function that converts form field values into a QR-encodable string:
- URLs: `buildUrl()` helper for query parameters
- vCards: `escapeVCard()` for RFC-compliant escaping
- UPI: `buildUrl('upi://pay', { pa, pn, am, tn, cu })`
- Custom: Concatenation with delimiters

### Mixed Mode (Feature #5)

Per-row type override via `_typeId`:
- `rowTypes: Record<string, number>` maps row IDs to type IDs
- `liveEncodeRows()` and `generateAll()` check `_typeId` first, falling back to global type
- Allows generating different QR types in one batch

---

## 13. Security Model

### Principles

1. **No Server Processing**: All generation is client-side. No data is sent to any server.
2. **No sanitizeInput()**: Removed intentionally — QR data is binary bytes, not HTML DOM. XSS is impossible when scanned by a camera.
3. **React Auto-Escaping**: React's `{}` rendering auto-escapes strings, preventing XSS in the data table.
4. **SVG Sanitization**: Applied only at the rendering boundary (`sanitizeSVG()` removes `<script>` tags and `on*` event handlers).
5. **crypto.randomUUID**: Used for row IDs — cryptographically secure, no predictable patterns.
6. **Field Truncation**: All field values truncated to `MAX_FIELD_LENGTH` (4,000 chars).
7. **CSV Size Limits**: `MAX_CSV_FILE_SIZE` (5MB), `MAX_CSV_ROWS` (10,000).
8. **No dataUrl Persistence**: Image data URLs are never stored in IndexedDB — prevents quota abuse.

### Privacy Features

- Zero cookies
- Zero analytics/tracking
- Zero server calls
- IndexedDB storage is local-only
- Privacy badge displayed in footer: "100% Browser-Based · Zero Data on Servers · No Tracking"

---

## 14. Performance Architecture

### 9 Core Performance Steps

| Step | Mechanism | Location | Impact |
|------|-----------|----------|--------|
| 1 | `MAX_BULK_ROWS=5000` hard cap | `bulk-store.ts:14` | Prevents >5000 row arrays |
| 2 | Device Benchmark (512² canvas, 50-iter) | `BulkDownloadPanel.tsx:206-226` | Adaptive batch sizing |
| 3 | Streaming ZIP (`streamFiles:true`) | `BulkDownloadPanel.tsx:1031` | JSZip streams to disk |
| 4 | Pause/Resume (250ms polling) | `BulkDownloadPanel.tsx:317-319` | User control for large batches |
| 5 | Progress/Speed/Tab Title | `BulkDownloadPanel.tsx:394-406` | User awareness across tabs |
| 6 | Aggressive RAM Cleanup | `BulkDownloadPanel.tsx:842,854,866,967` | Canvas nullification, GC hints |
| 7 | Smart IndexedDB Save | `BulkQRForgeApp.tsx:525-557` | >1000 rows → first 500 only |
| 8 | Tier Warnings + 5000 Block | `BulkDownloadPanel.tsx:248-263` | User expectations + hard limit |
| 9 | Repeat Generation Cache | `BulkDownloadPanel.tsx:291-303` | Skip done rows, instant full cache |

### Adaptive Batch Sizing Flow

```
Tier 1 (≤500 rows) → benchmarkDevice() → 5/10/20/50 batch size
Tier 2 (501-2000)  → fixed chunkSize: 20
Tier 3 (2001-5000) → fixed chunkSize: 5
```

### Yield to Main Thread

```typescript
const yieldToMainThread = () => new Promise<void>(resolve => setTimeout(resolve, 0));
```

Called between every batch to prevent UI freezing. Without this, a 5,000-QR generation would freeze the browser tab.

### Batch Update Pattern

```typescript
// Single batch update per chunk (not individual row updates)
batchUpdateRowStatus(results);
```

`batchUpdateRowStatus()` uses a Map lookup for O(N) performance instead of N individual `updateRowStatus()` calls which would be O(N²).

---

## 15. Memory Management

### Overview

Memory management is critical for bulk operations. A 5,000-row batch at 512px PNG generates ~200MB of image data. Without aggressive cleanup, the browser tab would consume 2–5GB of RAM and crash.

### Step 6: Aggressive RAM Cleanup

Three levels of cleanup operate during generation and download:

#### Level 1: Canvas Nullification

After extracting image data from a canvas, the canvas is immediately destroyed:

```typescript
// PNG format
canvas.width = 0; canvas.height = 0; canvas = null as unknown as HTMLCanvasElement;

// JPG format
canvas.width = 0; canvas.height = 0; canvas = null as unknown as HTMLCanvasElement;

// WebP format
canvas.width = 0; canvas.height = 0; canvas = null as unknown as HTMLCanvasElement;
```

Setting `canvas.width = 0` and `canvas.height = 0` releases the backing pixel buffer. Setting the variable to `null` removes the JavaScript reference, allowing GC to reclaim the object.

#### Level 2: Results Array Nullification

After adding each result to the ZIP, the results array slot is nulled:

```typescript
for (let ri = 0; ri < results.length; ri++) {
  const result = results[ri];
  if (result) {
    zip.file(result.name, result.data, result.base64 ? { base64: true } : undefined);
  }
  // Null out data after ZIP add — prevents holding 5000+ QR data blobs in RAM
  (results as unknown[])[ri] = null;
}
```

With `streamFiles: true`, JSZip has already streamed this chunk to disk, so the in-memory copy is redundant.

#### Level 3: GC Hint Between Batches

```typescript
const forceGCHint = useCallback(async () => {
  await new Promise(resolve => setTimeout(resolve, 0)); // Yield to main thread & GC
  if (typeof window !== 'undefined' && 'gc' in window) {
    try { (window as unknown as { gc: () => void }).gc(); } catch { /* noop */ }
  }
}, []);
```

Only works in Chromium with `--js-flags="--expose-gc"`. Harmless no-op in all other environments.

### PATCH 1: Transparent PNG OOM — RGBA Buffer Nullification

The transparent PNG format is the most memory-intensive because it uses `getImageData()` to read and manipulate raw RGBA pixel data. Each call allocates a ~1MB `Uint8ClampedArray` (512×512×4 bytes).

**Problem**: Without explicit nullification, the `imageData` and `px` variables remain in scope and cannot be garbage collected until the function exits. For 5,000 transparent PNGs, this means ~5GB of zombie RGBA arrays.

**Fix**: Explicitly null both references after pixel stripping is complete:

```typescript
// After transparent PNG pixel stripping loop:
// ─── PATCH 1: RGBA Buffer Cleanup ────────────────────────────────────
// getImageData() allocates 1MB+ uncompressed buffers per QR.
// Null them immediately to allow GC before the next iteration.
// Without this, 5000 transparent PNGs = ~5GB zombie RGBA arrays.
// @ts-ignore — intentional null for GC
imageData = null;
// @ts-ignore — intentional null for GC (px references imageData.data)
px = null;
canvas.width = 0; canvas.height = 0;
```

This pattern is applied in two locations:
1. **Bulk ZIP download** (line 896–904): Inside the batch rendering loop
2. **Single download** (line 1165–1170): Inside `handleSingleDownload()`

The `@ts-ignore` comments are necessary because TypeScript doesn't allow assigning `null` to typed variables, but this is an intentional GC optimization.

### dataUrl Always Null in State

```typescript
batchUpdateRowStatus: (updates) => set((state) => ({
  rows: state.rows.map((r) => {
    const update = updateMap.get(r.id);
    if (!update) return r;
    return {
      ...r,
      status: update.status,
      dataUrl: null, // ALWAYS NULL — prevents RAM crash with 1000+ QRs
      encodedContent: update.encodedContent ?? r.encodedContent,
      error: update.error,
    };
  }),
})),
```

Storing 5,000 data URLs (each ~50KB base64) would consume ~250MB of state. By keeping `dataUrl: null`, the store stays lightweight — only `encodedContent` strings are stored.

### Undo Stack Memory Protection

```typescript
_pushUndoSnapshot: () => {
  const state = get();
  // Prevent memory crash: Disable undo for very large datasets
  if (state.rows.length > 100) return;
  // ... create snapshot
},
```

Undo is disabled for datasets > 100 rows. Each snapshot deep-clones all row data, so 5,000 rows × 30 snapshots = 150,000 cloned objects.

---

## 16. Error Handling

### Error Boundary

`BulkErrorBoundary` wraps the entire app:

```typescript
class BulkErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[BulkQR ErrorBoundary]', error, errorInfo);
  }
  // ... renders fallback UI with "Try Again" and "Start Over" buttons
}
```

### PATCH 3: ZIP OOM Protection

**Problem**: If the device runs out of memory during `zip.generateAsync()`, the UI freezes silently at 100% progress with no feedback. The user has no idea what happened.

**Fix**: Wrap `zip.generateAsync()` in a try/catch that detects memory-specific errors:

```typescript
// ─── PATCH 3: ZIP OOM Protection ────────────────────────────────────
let blob: Blob;
try {
  blob = await zip.generateAsync({ type: 'blob', streamFiles: true });
} catch (error: any) {
  if (error?.message?.includes('memory') || error instanceof RangeError) {
    toast.error('Device out of memory! Try a smaller batch or use a lower resolution.', { duration: 8000 });
  } else {
    toast.error('Download failed to compile. Please try again.', { duration: 5000 });
  }
  setDownloading(false);
  throw new Error('ZIP generation failed');
}
```

Applied in two locations:
1. **Single-format ZIP** (line 1026–1040): `generateAndDownloadZip()`
2. **All-formats ZIP** (line 1558–1570): `handleDownloadAllFormats()`

The error detection covers:
- **`error.message.includes('memory')`**: Browser-specific OOM messages
- **`error instanceof RangeError`**: V8 throws `RangeError` for allocation failures
- **Generic fallback**: Any other error gets a generic "try again" message

After catching the error, `setDownloading(false)` resets the UI state so the user can try again with different settings.

### Generation Error Handling

Individual row errors during generation:

```typescript
try {
  const encodedContent = rowType.encodeData(freshRow.data);
  if (!encodedContent.trim()) {
    return { id: row.id, status: 'error' as const, error: 'Empty encoded content' };
  }
  const result = await generateQR(encodedContent, { errorCorrectionLevel: ecc, color: { dark: fg, light: bg } });
  if (result.success) {
    return { id: row.id, status: 'done' as const, encodedContent };
  } else {
    return { id: row.id, status: 'error' as const, error: result.error || 'Generation failed' };
  }
} catch (err) {
  return { id: row.id, status: 'error' as const, error: err instanceof Error ? err.message : 'Unknown error' };
}
```

### Retry Failed Rows

`retryFailedRows()` resets all error rows to pending. Returns `false` if ALL rows are errors (systemic issue):

```typescript
retryFailedRows: () => {
  const errorRows = state.rows.filter((r) => r.status === 'error');
  const nonErrorRows = state.rows.filter((r) => r.status !== 'error');
  if (errorRows.length > 0 && nonErrorRows.length === 0) {
    return false; // All rows error — systemic issue, don't auto-retry
  }
  // Reset error rows to pending
  // ...
  return true;
},
```

### PATCH 4: Regenerate Button Disabled Guard

The Regenerate button only renders when `generationDone && !isGenerating` and has a `disabled={isGenerating}` guard:

```typescript
{generationDone && !isGenerating && (
  <Button variant="ghost" size="sm" onClick={() => {
    const store = useBulkStore.getState();
    useBulkStore.setState({ rows: store.rows.map(r => ({ ...r, status: 'pending' as const })) });
    hasTriggeredRef.current = false;
    setTimeout(() => {
      hasTriggeredRef.current = true;
      generateAll();
    }, 50);
  }} disabled={isGenerating} className="...">
    <RefreshCw className="h-3.5 w-3.5" />
    Regenerate
  </Button>
)}
```

**Why**: Without the guard, clicking Regenerate during active generation would reset all rows to pending and start a second concurrent generation loop, causing race conditions and potential double-encoding.

### Cancellation Feedback

When generation is cancelled mid-loop:
- Progress bar shows amber "⚠ Cancelled" state
- Generated count is preserved
- `generationDone` is NOT set to `true` — prevents showing "Done ✓" with incomplete data
- User can click "Retry" for failed rows or "Regenerate" for all rows

### Session Save Error Handling

```typescript
try {
  await set(IDB_KEY, toSave);
} catch (e) {
  console.error('[BulkQR] Failed to save session to IndexedDB:', e);
  toast.warning('Session could not be saved — storage quota exceeded', {
    description: 'Your work is safe in this tab, but won\'t persist if you close it.',
    duration: 5000,
  });
}
```

---

## 17. Feature Matrix

| Feature | Implementation | Location |
|---------|---------------|----------|
| **1,469 QR Types** | Lazy-loaded getter `getQRTypes()` | `qr-types.ts` |
| **7 Download Formats** | PNG, JPG, WebP, Transparent PNG, SVG, PDF, EPS | `BulkDownloadPanel.tsx` |
| **CSV Import** | RFC 4180 parsing with smart header detection | `bulk-store.ts` |
| **Smart CSV Column Picker** | Column mapping UI | `BulkDataEntry.tsx` |
| **Filename from CSV Column** | `_filename` field per row | `bulk-store.ts` |
| **Mixed QR Types** | Per-row `_typeId` + `mixedMode` flag | `bulk-store.ts` |
| **Sequential Numbering** | `SequentialConfig` with prefix/padding | `bulk-store.ts` |
| **Column Merge** | `ColumnMergeConfig` with separator | `bulk-store.ts` |
| **Undo/Redo** | Max 30 snapshots, disabled >100 rows | `bulk-store.ts` |
| **Live Preview** | `liveEncodeRows()` with 50-row cap | `bulk-store.ts` |
| **Power Paste** | Multi-row paste support | `BulkDataEntry.tsx` |
| **Repeat ×N** | Duplicate rows with identical data | `bulk-store.ts` |
| **Label Mode** | Print text under QR (3 sources) | `BulkDownloadPanel.tsx` |
| **PDF Grid Layout** | 2×2, 3×3, 4×4, 6×6 grids | `BulkDownloadPanel.tsx` |
| **Quiet Zone Control** | 0–5 module margin | `bulk-store.ts` |
| **Custom Colors** | Foreground/background color pickers | `bulk-store.ts` |
| **Session Persistence** | IndexedDB with smart row limits | `BulkQRForgeApp.tsx` |
| **Verification Certificate** | Auto-generated CSV in ZIP | `BulkDownloadPanel.tsx` |
| **Error Report** | Auto-generated CSV for failed rows | `BulkDownloadPanel.tsx` |
| **Bundle Naming** | Print-shop-friendly bundle naming | `BulkDownloadPanel.tsx` |
| **All Formats ZIP** | 7 formats per QR in one ZIP | `BulkDownloadPanel.tsx` |
| **Scannability Check** | Post-generation QR verification | `BulkDownloadPanel.tsx` |
| **Pause/Resume** | 250ms polling, Tier 2&3 only | `BulkDownloadPanel.tsx` |
| **Speed Display** | QR/sec + ETA + tab title | `BulkDownloadPanel.tsx` |
| **WhatsApp Share** | Direct WhatsApp share link | `BulkDownloadPanel.tsx` |

---

## 18. Keyboard Shortcuts

Implemented in `useBulkKeyboardShortcuts()` in `BulkQRForgeApp.tsx`:

| Shortcut | Action | Context |
|----------|--------|---------|
| `Ctrl + Enter` | Trigger Generate | Any step (even in input fields) |
| `Ctrl + S` | Download ZIP | Download step only |
| `Ctrl + C` | Copy QR data | Download step only (when no text selected) |
| `Escape` | Go back | Any step |
| `/` | Focus search | Choose-type step |

The `Ctrl + C` shortcut only triggers when no text is selected (to avoid interfering with normal copy behavior).

---

## 19. SEO Architecture

### SEO Content Block (`BulkSEOContent`)

Rendered on the `choose-type` step when no category is selected. Contains structured content for search engine indexing:

1. **"How Does the Bulk QR Code Generator Work?"** — Explains the 3-step flow
2. **"Premium Features — 100% Free"** — Lists key features (Grid PDFs, Labels, UTM Sequencer, etc.)
3. **"Who Uses Bulk QR Codes?"** — Target audience descriptions
4. **"Supported QR Code Types"** — Type coverage

### Hero Header (`BulkHeroHeader`)

Visible only on `choose-type` step with no category selected:
- H1: "Free Bulk QR Code Generator"
- Subtitle with value proposition
- Privacy badge

### Meta Features

- Server-side rendered category grid (SEO-crawlable)
- Lazy-loaded type list (doesn't block initial render)
- All content in semantic HTML with proper heading hierarchy

---

## 20. Known Limitations

| Limitation | Details | Mitigation |
|-----------|---------|------------|
| **5,000 row hard cap** | Cannot generate more than 5,000 QRs in one session | API for larger batches |
| **Live encode 50-row cap** | Only first 50 rows get instant preview | Rest show "Queued" badge |
| **Undo disabled >100 rows** | Memory protection for large datasets | Acceptable tradeoff |
| **Session saves max 500 rows** (for >1000) | IndexedDB quota protection | CSV re-import for remaining |
| **Transparent PNG auto-downgrade** | >1000 rows → 256px max | User notified via toast |
| **Split ZIPs for >2000 rows** | Multiple 1000-QR ZIP files | Clear naming with part numbers |
| **No Web Worker generation** | All QR generation on main thread | Yield-to-main-thread pattern |
| **GC hint only works in Chromium** | `window.gc()` requires `--expose-gc` flag | Noop in other browsers |
| **PDF grid max 6×6** | 36 QR codes per page | Multiple pages generated |
| **No resume after tab close** (for >500 rows) | Only first 500 rows persisted | User must re-import CSV |

---

## 21. Dependency Map

### Runtime Dependencies

```
BulkQRForgeApp
  ├── useBulkStore (zustand)
  ├── useSessionPersistence (idb-keyval)
  ├── useBulkKeyboardShortcuts
  ├── BulkErrorBoundary
  ├── StepIndicator
  ├── BulkHeroHeader
  ├── BulkSEOContent
  ├── BulkCategoryGrid
  │     └── CATEGORIES (from qr-categories.ts)
  ├── BulkTypeList (lazy)
  │     └── getQRTypes() (from qr-types.ts)
  ├── BulkDataEntry
  │     └── useBulkStore
  ├── BulkQRPreview
  │     ├── useBulkStore
  │     └── QRCode (qrcode library)
  └── BulkDownloadPanel
        ├── useBulkStore
        ├── getBulkTier
        ├── MAX_BULK_ROWS
        ├── getTypeById (from qr-types.ts)
        ├── generateQR, copyToClipboard, etc. (from qr-generator.ts)
        ├── QRCode (qrcode library)
        ├── JSZip (jszip library)
        ├── jsPDF (dynamic import)
        ├── toast (sonner)
        └── framer-motion
```

### Package Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `zustand` | ^4.x | State management |
| `qrcode` | ^1.5.x | QR code generation & rendering |
| `jszip` | ^3.x | ZIP file compilation |
| `jspdf` | ^2.x | PDF generation (dynamic import) |
| `idb-keyval` | ^6.x | IndexedDB wrapper for session persistence |
| `framer-motion` | ^11.x | Animations |
| `sonner` | ^1.x | Toast notifications |
| `lucide-react` | ^0.x | Icon library |

---

## 22. Data Flow Diagrams

### Generation Flow

```
User clicks "Generate & Download"
        │
        ▼
┌───────────────────┐
│ getBulkTier()     │─── Tier 1 → benchmarkDevice() batch size
│ Tier Detection     │─── Tier 2 → chunkSize: 20
│                    │─── Tier 3 → chunkSize: 5
└───────┬───────────┘
        │
        ▼
┌───────────────────┐     Full cache hit?
│ Cache Check        │─── YES → instant return, 100% progress
│ (Step 9)           │─── NO → continue
└───────┬───────────┘
        │
        ▼
┌───────────────────┐
│ Batch Loop         │◄──────────────────────┐
│                    │                        │
│ ┌───────────────┐ │                        │
│ │ Pause Check   │ │                        │
│ │ (250ms poll)  │ │                        │
│ └───────┬───────┘ │                        │
│         │         │                        │
│ ┌───────────────┐ │                        │
│ │ Promise.all   │ │                        │
│ │ (batch rows)  │ │                        │
│ │ - encodeData  │ │                        │
│ │ - generateQR  │ │                        │
│ └───────┬───────┘ │                        │
│         │         │                        │
│ ┌───────────────┐ │                        │
│ │ batchUpdate   │ │                        │
│ │ RowStatus     │ │                        │
│ └───────┬───────┘ │                        │
│         │         │                        │
│ ┌───────────────┐ │                        │
│ │ Progress      │ │                        │
│ │ Speed calc    │ │                        │
│ │ Tab title     │ │                        │
│ └───────┬───────┘ │                        │
│         │         │                        │
│ ┌───────────────┐ │                        │
│ │ yieldToMain   │ │                        │
│ │ forceGCHint   │ │──── More batches? ────┘
│ └───────────────┘ │         YES
└───────────────────┘
        │ NO
        ▼
┌───────────────────┐
│ Scannability      │
│ Verification      │
└───────────────────┘
```

### Download Flow

```
User clicks Download
        │
        ▼
┌───────────────────┐
│ CRITICAL FIX 2:   │─── Transparent PNG + >1000 rows → 256px
│ Auto-downgrade     │
└───────┬───────────┘
        │
        ▼
┌───────────────────┐
│ CRITICAL FIX 3:   │─── >2000 rows → Split into 1000-QR chunks
│ Split ZIP check    │─── ≤2000 rows → Single ZIP
└───────┬───────────┘
        │
        ▼
┌───────────────────┐
│ generateAnd       │
│ DownloadZip()     │
│                   │
│ ┌───────────────┐ │
│ │ Batch render  │ │─── PNG/JPG/WebP/TransPNG (batch 20)
│ │ (per format)  │ │─── PDF/EPS (batch 5)
│ └───────┬───────┘ │
│         │         │
│ ┌───────────────┐ │
│ │ ZIP compile   │ │─── streamFiles: true
│ └───────┬───────┘ │
│         │         │
│ ┌───────────────┐ │
│ │ PATCH 3:      │ │─── try/catch zip.generateAsync
│ │ ZIP OOM       │ │─── memory/RangeError detection
│ └───────┬───────┘ │
│         │         │
│ ┌───────────────┐ │
│ │ Download      │ │─── URL.createObjectURL + <a> click
│ └───────────────┘ │
└───────────────────┘
```

### Session Persistence Flow

```
┌───────────────────┐     ┌───────────────────┐
│ State Change       │────▶│ 2s Debounce       │
│ (not during gen)   │     │ Timer             │
└───────────────────┘     └───────┬───────────┘
                                  │
                                  ▼
                    ┌───────────────────┐
                    │ Smart Row Slice   │
                    │ >1000 → first 500 │
                    │ ≤1000 → up to 5000│
                    └───────┬───────────┘
                            │
                            ▼
                    ┌───────────────────┐
                    │ JSON.stringify    │
                    │ (skip if unchanged│
                    └───────┬───────────┘
                            │
                            ▼
                    ┌───────────────────┐
                    │ idb-keyval.set()  │
                    │ (IDB_KEY)         │
                    └───────────────────┘

┌───────────────────┐     ┌───────────────────┐
│ App Mount          │────▶│ idb-keyval.get()  │
│ (initial state)    │     │ Restore if exists │
└───────────────────┘     └───────────────────┘
```

---

## 23. Architecture Verdict Matrix

Complete verdict for all 9 core steps, 4 patches, and 3 critical fixes:

| # | Mechanism | Status | Verdict |
|---|-----------|--------|---------|
| 1 | MAX_BULK_ROWS=5000 | ✅ Hard Block | Crash prevented at API level — `addRow()` and all row-add methods enforce cap |
| 2 | 3-Tier System | ✅ Implemented | Tier 1/2/3 with adaptive chunking, pause availability, and user warnings |
| 3 | Device Benchmark | ✅ Implemented | 512² canvas, 50-iter fill test. Thresholds: <10ms→50, <30ms→20, <60ms→10, else→5 |
| 4 | Streaming ZIP | ✅ streamFiles:true | JSZip streams chunks to disk incrementally instead of building entire ZIP in RAM |
| 5 | Pause/Resume | ✅ Implemented | 250ms polling inside generation loop. Available for Tier 2 & 3 via `getBulkTier().showPause` |
| 6 | Progress/Speed/Title | ✅ Implemented | QR/sec speed display, ETA calculation, `document.title` updates for tab switching |
| 7 | Aggressive RAM Cleanup | ✅ Implemented | `canvas.width=0`, `results[ri]=null`, `forceGCHint()` between batches |
| 8 | Smart IndexedDB Save | ✅ Implemented | >1000 rows → first 500 only, ≤1000 → up to 5000. Preserves 'done' status for cache hits |
| 9 | Tier Warnings + 5000 Block | ✅ Implemented | Yellow toast (Tier 2), Red toast (Tier 3), hard block at 5000 with API redirect message |
| 10 | Repeat Generation Cache | ✅ Implemented | Full cache hit → instant return with `rowsToProcess.length===0`, partial → skip done rows |
| P1 | Transparent PNG OOM | ✅ Patched | RGBA buffer nullification (`imageData=null; px=null`) after pixel stripping in both bulk and single download paths |
| P2 | Settings Change Cache Bypass | ✅ Patched | ECC/Color/Size setters reset all rows to 'pending' — prevents stale QRs in ZIP downloads |
| P3 | ZIP OOM Protection | ✅ Patched | try/catch around `zip.generateAsync()` detects memory/RangeError with user feedback (8s toast) |
| P4 | Disable Generate Button | ✅ Patched | Regenerate only shows when `generationDone && !isGenerating`, has `disabled={isGenerating}` guard |
| CF1 | Live Encode 50-row Cap | ✅ Fixed | Hard cap `MAX_LIVE_ENCODE=50` INSIDE `liveEncodeRows()` function body, not just the useEffect |
| CF2 | Transparent PNG Auto-downgrade | ✅ Fixed | `png-transparent` format with >1000 rows auto-downgrades to 256px with warning toast |
| CF3 | Split ZIPs for 2000+ | ✅ Fixed | 1000-QR chunks with 500ms GC pause between ZIPs, clear `part1of3` naming |

### Mechanism Interaction Map

```
Step 1 (5000 cap) ──enforced by──▶ Step 8 (Tier warnings at cap)
Step 2 (Benchmark) ──feeds──▶ Batch size for Tier 1
Step 3 (Streaming ZIP) ──used by──▶ PATCH 3 (OOM protection)
Step 4 (Pause/Resume) ──available for──▶ Tier 2 & 3 only
Step 5 (Progress/Speed) ──visible in──▶ Tab title + UI
Step 6 (RAM Cleanup) ──augmented by──▶ PATCH 1 (RGBA nullification)
Step 7 (IndexedDB Save) ──respects──▶ Row limits (500/5000)
Step 8 (Tier Warnings) ──triggers──▶ User awareness before generation
Step 9 (Repeat Cache) ──invalidated by──▶ PATCH 2 (Settings change)
CF2 (PNG downgrade) ──protects──▶ PATCH 1 scenario (transparency + large batch)
CF3 (Split ZIPs) ──protects──▶ PATCH 3 scenario (ZIP OOM for large batches)
PATCH 4 (Button guard) ──prevents──▶ Double-generation race condition
```

---

*End of BULK_QR_ARCHITECTURE.md — All sections reflect the actual source code as of the latest commit.*
