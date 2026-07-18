/**
 * QREndless - Bulk QR Store
 * Central state management for the Bulk QR creation tool
 *
 * Security: crypto.randomUUID for IDs, field truncation, file size limits
 * Performance: Batch operations, throttled updates, memory management
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';
import { toast } from 'sonner';
import { getTypeById } from '@/lib/qr-types';
import { logger } from '@/lib/logger';

export type BulkStep = 'choose-type' | 'bulk-data' | 'download';

export const MAX_BULK_ROWS = 5000;

// ─── Download Safety Caps (C2/C3/C4) ───────────────────────────────────────
// All-Formats ZIP multiplies row count by 7 — 500 rows × 7 = 3,500 files is the
// safe ceiling before JSZip's generateAsync() OOMs on low-end devices.
export const MAX_ALL_FORMATS_ROWS = 500;
// EPS PostScript string construction is CPU-heavy and runs on the main thread.
// At 1,000+ rows on iOS Safari / low-end Android the tab dies silently.
export const MAX_EPS_ROWS = 1000;
// Single-page PDF = 1 jsPDF instance per row. At 500+ rows that is 25+ sequential
// heavy downloads and certain mobile crash. Grid layout combines all into one file.
export const MAX_PDF_SINGLE_ROWS = 500;

/**
 * Tier Detection — determines performance strategy based on row count.
 * Tier 1 (1–500): Zero changes, full speed, no warnings
 * Tier 2 (501–2000): Adaptive chunking, pause/resume available, yellow warning
 * Tier 3 (2001–5000): Conservative chunking, pause required, orange warning
 *
 * 🔴 FIX G1: Tier 2 chunkSize reduced from 20 → 15.
 * Previously Tier 2 (chunk 20) was LARGER than Tier 1's minimum (10), meaning
 * adding more rows INCREASED download batch size — the opposite of conservative
 * scaling. Tier 2 is now 15 (mid-point), Tier 3 stays at 5.
 */
export function getBulkTier(rowCount: number) {
  if (rowCount <= 500) return { tier: 1 as const, color: 'none' as const, chunkSize: 10, showPause: false };
  if (rowCount <= 2000) return { tier: 2 as const, color: 'yellow' as const, chunkSize: 15, showPause: true };
  return { tier: 3 as const, color: 'orange' as const, chunkSize: 5, showPause: true };
}
export const MAX_CSV_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const MAX_FIELD_LENGTH = 4000; // Per field value
export const MAX_CSV_ROWS = 10000; // Max rows in a CSV before truncation
export const MAX_UNDO_HISTORY = 30; // Max undo/redo snapshots

// ─── D6: Smart Filename Template placeholder validator ───────────────────────
/**
 * Validates a filename template's {placeholders} against actual field names.
 * Returns an array of unrecognized placeholders (e.g. ["{compny}"] for a typo).
 * Recognized special tokens: {id}, {index}, {row} (always valid).
 */
export function validateFilenameTemplate(template: string, fieldNames: string[]): string[] {
  const matches = template.match(/\{(\w+)\}/g) || [];
  const valid = new Set([...fieldNames, 'id', 'index', 'row']);
  const invalid: string[] = [];
  for (const m of matches) {
    const name = m.slice(1, -1);
    if (!valid.has(name) && !invalid.includes(m)) {
      invalid.push(m);
    }
  }
  return invalid;
}

export interface BulkRow {
  id: string;
  data: Record<string, string>;
  encodedContent: string;
  dataUrl: string | null;
  status: 'pending' | 'generating' | 'done' | 'error';
  error?: string;
  _filename?: string; // Metadata: filename derived from CSV column (Feature #4)
  _typeId?: number; // Per-row type ID for mixed mode (Feature #5)
}

// Sequential numbering config (Feature #13)
export interface SequentialConfig {
  prefix: string;
  start: number;
  step: number;
  field: string;
  enabled: boolean;
}

// Column merge config (Feature #18)
export interface ColumnMergeConfig {
  fields: string[];
  separator: string;
  enabled: boolean;
  targetField: string;
}

/**
 * sanitizeInput() was removed — raw QR data is binary bytes, not HTML DOM.
 * It cannot execute XSS when scanned by a camera. React's {} rendering
 * auto-escapes strings, so XSS is impossible in the data table anyway.
 */

/**
 * Truncate a string to a maximum length.
 */
export function truncateField(value: string, maxLength: number = MAX_FIELD_LENGTH): string {
  if (value.length <= maxLength) return value;
  return value.slice(0, maxLength);
}

/**
 * Parse a single CSV line according to RFC 4180.
 * Handles:
 *  - Quoted fields containing commas: "value, with, commas"
 *  - Escaped double-quotes inside quoted fields: "she said ""hello"""
 *  - Unquoted fields
 */
export function parseCSVLine(line: string): string[] {
  const fields: string[] = [];
  let i = 0;
  const len = line.length;

  while (i <= len) {
    // Start of a new field
    if (i >= len) {
      // Trailing comma or empty line produces one empty field
      fields.push('');
      break;
    }

    if (line[i] === '"') {
      // Quoted field
      i++; // skip opening quote
      let field = '';
      while (i < len) {
        if (line[i] === '"') {
          // Could be end of field or escaped quote
          if (i + 1 < len && line[i + 1] === '"') {
            // Escaped double-quote ""
            field += '"';
            i += 2;
          } else {
            // End of quoted field
            i++; // skip closing quote
            break;
          }
        } else {
          field += line[i];
          i++;
        }
      }
      fields.push(field);
      // Skip the comma separator after quoted field
      if (i < len && line[i] === ',') {
        i++;
      }
    } else {
      // Unquoted field — read until comma or end of line
      let field = '';
      while (i < len && line[i] !== ',') {
        field += line[i];
        i++;
      }
      fields.push(field);
      // Skip the comma separator
      if (i < len && line[i] === ',') {
        i++;
      }
    }
  }

  return fields;
}

// ─── Undo/Redo History Types (Feature #20) ────────────────────────────────────

interface UndoSnapshot {
  rows: BulkRow[];
  selectedRowIds: string[]; // Serialize Set for storage
}

interface BulkQRState {
  // Current step
  step: BulkStep;
  setStep: (step: BulkStep) => void;

  // Selected category & type
  selectedCategoryId: number | null;
  setSelectedCategory: (id: number | null) => void;
  selectedTypeId: number | null;
  setSelectedType: (id: number | null) => void;

  // Bulk rows
  rows: BulkRow[];
  addRow: () => void;
  addRowWithDefaults: (defaultData: Record<string, string>) => void;
  addMultipleRows: (defaultData: Record<string, string>, count: number) => void;
  addMultipleRowsWithDifferentData: (rowsData: Record<string, string>[]) => void;
  removeRow: (id: string) => void;
  removeRows: (ids: string[]) => void;
  updateRowData: (id: string, field: string, value: string) => void;
  updateRowStatus: (id: string, status: BulkRow['status'], dataUrl?: string, encodedContent?: string, error?: string) => void;
  batchUpdateRowStatus: (updates: Array<{ id: string; status: BulkRow['status']; dataUrl?: string; encodedContent?: string; error?: string }>) => void;
  clearRows: () => void;
  duplicateRow: (id: string) => void;
  duplicateRows: (ids: string[]) => void;
  importCSV: (csvText: string, fieldNames: string[]) => { imported: number; skipped: number };
  importCSVWithMapping: (csvText: string, columnMapping: Record<string, string>, filenameColumn?: string | null) => { imported: number; skipped: number };
  reorderRows: (fromIndex: number, toIndex: number) => void;
  retryFailedRows: () => boolean;

  // Selected rows for bulk actions
  selectedRowIds: Set<string>;
  toggleRowSelection: (id: string) => void;
  selectAllRows: () => void;
  deselectAllRows: () => void;
  removeSelectedRows: () => void;

  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // Download settings
  downloadFormat: 'png' | 'svg' | 'pdf' | 'eps' | 'jpg' | 'webp' | 'png-transparent';
  setDownloadFormat: (format: 'png' | 'svg' | 'pdf' | 'eps' | 'jpg' | 'webp' | 'png-transparent') => void;
  downloadSize: number;
  setDownloadSize: (size: number) => void;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  setErrorCorrectionLevel: (level: 'L' | 'M' | 'Q' | 'H') => void;

  // Filename & date settings (persisted in store, not local state)
  filename: string;
  setFilename: (name: string) => void;
  includeDate: boolean;
  setIncludeDate: (include: boolean) => void;
  // 🟢 NEW: Smart Filename Template
  filenameTemplate: string;
  setFilenameTemplate: (template: string) => void;

  // QR Appearance customization
  foregroundColor: string;
  setForegroundColor: (color: string) => void;
  backgroundColor: string;
  setBackgroundColor: (color: string) => void;

  // PDF Layout options
  pdfLayout: 'single' | 'grid';
  setPdfLayout: (layout: 'single' | 'grid') => void;
  pdfGridSize: 2 | 3 | 4 | 6;
  setPdfGridSize: (size: 2 | 3 | 4 | 6) => void;

  // ─── QR Margin / Quiet Zone (Enterprise Print Safety) ────────────────────
  qrMargin: number; // 0–5 modules. Default 4 (standard). 4+ for Zebra/Dymo label printers.
  setQrMargin: (margin: number) => void;

  // ─── Label Mode (Print text under QR for offline identification) ────────────
  includeLabel: boolean; // Print filename/URL as text below QR code
  setIncludeLabel: (val: boolean) => void;
  labelSource: 'filename' | 'url' | 'data'; // What text to show under QR
  setLabelSource: (source: 'filename' | 'url' | 'data') => void;

  // Generation progress
  isGenerating: boolean;
  setIsGenerating: (generating: boolean) => void;
  generatedCount: number;
  setGeneratedCount: (count: number) => void;
  generationProgress: number;
  setGenerationProgress: (progress: number) => void;

  // Generation cancellation
  generationCancelled: boolean;
  setGenerationCancelled: (cancelled: boolean) => void;
  cancelGeneration: () => void;

  // ─── Pause / Resume (Enterprise: for Tier 2 & 3 large batches) ──────────
  isPaused: boolean;
  togglePause: () => void;

  // ─── NEW: Feature #4 - Filename from CSV column ─────────────────────────
  filenameColumn: string | null;
  setFilenameColumn: (col: string | null) => void;

  // ─── NEW: Feature #5 - Mixed QR types in one batch ─────────────────────
  mixedMode: boolean;
  setMixedMode: (enabled: boolean) => void;
  rowTypes: Record<string, number>; // rowId -> typeId
  setRowType: (rowId: string, typeId: number) => void;

  // ─── NEW: Feature #13 - Sequential numbering ───────────────────────────
  sequentialConfig: SequentialConfig;
  setSequentialConfig: (config: Partial<SequentialConfig>) => void;
  applySequentialNumbering: () => void;

  // ─── NEW: Feature #18 - Column merge ────────────────────────────────────
  columnMerge: ColumnMergeConfig;
  setColumnMerge: (config: Partial<ColumnMergeConfig>) => void;
  applyColumnMerge: () => void;

  // ─── NEW: Feature #20 - Undo/Redo ──────────────────────────────────────
  undoStack: UndoSnapshot[];
  redoStack: UndoSnapshot[];
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  _pushUndoSnapshot: () => void;

  // ─── Live Preview: Auto-encode rows as data is entered ──────────────────
  liveEncodeRows: () => void;

  // Reset
  resetAll: () => void;
  goBack: () => void;
}

let rowCounter = 0;
function newId(): string {
  // Use crypto.randomUUID for cryptographically secure unique IDs
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `row-${crypto.randomUUID()}`;
  }
  // Fallback for environments without crypto.randomUUID
  return `row-${Date.now()}-${++rowCounter}-${Math.random().toString(36).slice(2, 8)}`;
}

const initialBulkState = {
  step: 'choose-type' as BulkStep,
  selectedCategoryId: null as number | null,
  selectedTypeId: null as number | null,
  rows: [] as BulkRow[],
  searchQuery: '',
  downloadFormat: 'png' as const,
  downloadSize: 1536, // Default XL size — best clarity for QR scanning
  errorCorrectionLevel: 'M' as const,
  filename: 'qrendless-bulk',
  includeDate: false,
  // 🟢 NEW: Smart Filename Template — Dynamic ZIP filenames based on row data.
  // E.g. "{company}-{product}" → "Acme-Laptop.png" instead of "website-url-001.png"
  // Uses {fieldName} placeholders that are resolved from each row's data at download time.
  filenameTemplate: '',
  foregroundColor: '#000000',
  backgroundColor: '#ffffff',
  pdfLayout: 'single' as const,
  pdfGridSize: 3 as const,
  qrMargin: 4, // Standard QR quiet zone (4 modules = spec-compliant)
  includeLabel: false,
  labelSource: 'filename' as const,
  isGenerating: false,
  generatedCount: 0,
  generationProgress: 0,
  generationCancelled: false,
  isPaused: false,
  selectedRowIds: new Set<string>(),
  // New state
  filenameColumn: null as string | null,
  mixedMode: false,
  rowTypes: {} as Record<string, number>,
  sequentialConfig: {
    prefix: 'TICKET-',
    start: 1,
    step: 1,
    field: '',
    enabled: false,
  } as SequentialConfig,
  columnMerge: {
    fields: [] as string[],
    separator: ' - ',
    enabled: false,
    targetField: '',
  } as ColumnMergeConfig,
  undoStack: [] as UndoSnapshot[],
  redoStack: [] as UndoSnapshot[],
};

export const useBulkStore = create<BulkQRState>((set, get) => ({
  ...initialBulkState,

  setStep: (step) => set({ step }),

  setSelectedCategory: (id) => set({
    selectedCategoryId: id,
    selectedTypeId: null,
  }),

  setSelectedType: (id) => {
    // Guard: null id means deselection — always clear rows
    if (id === null) {
      set({
        selectedTypeId: null,
        selectedCategoryId: null,
        rows: [],
        selectedRowIds: new Set<string>(),
      });
      return;
    }
    // Auto-set selectedCategoryId from the type's category so state stays consistent
    // This is important when selecting via popular type pills which skip setSelectedCategory
    const typeData = getTypeById(id);
    const categoryId = typeData ? typeData.categoryId : null;
    set({
      selectedTypeId: id,
      selectedCategoryId: categoryId ?? get().selectedCategoryId,
      rows: id !== get().selectedTypeId ? [] : get().rows,
      selectedRowIds: new Set<string>(),
    });
  },

  // ─── Undo/Redo helpers (Feature #20) ──────────────────────────────────
  _pushUndoSnapshot: () => {
    const state = get();
    // ✅ Fix: Graceful degradation instead of hard cliff at 100 rows.
    // Under 100 rows: 30 snapshots (full undo history).
    // Over 100 rows: 5 snapshots (reduced but still functional).
    // This prevents the jarring experience where Ctrl+Z suddenly stops working.
    const maxSnaps = state.rows.length > 100 ? 5 : MAX_UNDO_HISTORY;
    const snapshot: UndoSnapshot = {
      rows: state.rows.map(r => ({ ...r, data: { ...r.data } })),
      selectedRowIds: [...state.selectedRowIds],
    };

    // 🔴 FIX L2: Flush undo/redo history when row count crosses the 100-row boundary.
    // When rows go from 95 → 105, the maxSnaps regime changes from 30 → 5.
    // Without flushing, the stack still contains 30-entry-regime snapshots, and
    // undoing back below 100 produces mixed-regime snapshots (30-cap snapshots
    // used while the current cap is 5). Flushing on regime change keeps history
    // consistent. We push ONE fresh snapshot so the current state is recoverable.
    const lastSnap = state.undoStack[state.undoStack.length - 1];
    const lastRegime = lastSnap && lastSnap.rows.length > 100 ? 'large' : 'small';
    const currentRegime = state.rows.length > 100 ? 'large' : 'small';
    if (lastSnap && lastRegime !== currentRegime) {
      set({ undoStack: [snapshot], redoStack: [] });
      return;
    }

    const newStack = [...state.undoStack, snapshot];
    if (newStack.length > maxSnaps) {
      newStack.shift();
    }
    set({ undoStack: newStack, redoStack: [] });
  },

  canUndo: () => get().undoStack.length > 0,
  canRedo: () => get().redoStack.length > 0,

  undo: () => {
    const state = get();
    if (state.undoStack.length === 0) return;
    const currentSnapshot: UndoSnapshot = {
      rows: state.rows.map(r => ({ ...r, data: { ...r.data } })),
      selectedRowIds: [...state.selectedRowIds],
    };
    const previousSnapshot = state.undoStack[state.undoStack.length - 1];
    set({
      rows: previousSnapshot.rows,
      selectedRowIds: new Set(previousSnapshot.selectedRowIds),
      undoStack: state.undoStack.slice(0, -1),
      redoStack: [...state.redoStack, currentSnapshot].slice(-MAX_UNDO_HISTORY),
    });
  },

  redo: () => {
    const state = get();
    if (state.redoStack.length === 0) return;
    const currentSnapshot: UndoSnapshot = {
      rows: state.rows.map(r => ({ ...r, data: { ...r.data } })),
      selectedRowIds: [...state.selectedRowIds],
    };
    const nextSnapshot = state.redoStack[state.redoStack.length - 1];
    set({
      rows: nextSnapshot.rows,
      selectedRowIds: new Set(nextSnapshot.selectedRowIds),
      undoStack: [...state.undoStack, currentSnapshot].slice(-MAX_UNDO_HISTORY),
      redoStack: state.redoStack.slice(0, -1),
    });
  },

  addRow: () => set((state) => {
    if (state.rows.length >= MAX_BULK_ROWS) return state;
    return {
      rows: [...state.rows, { id: newId(), data: {}, encodedContent: '', dataUrl: null, status: 'pending' as const }],
    };
  }),

  addRowWithDefaults: (defaultData) => set((state) => {
    if (state.rows.length >= MAX_BULK_ROWS) return state;
    const data: Record<string, string> = {};
    for (const [key, val] of Object.entries(defaultData)) {
      data[key] = truncateField(val);
    }
    return {
      rows: [...state.rows, { id: newId(), data, encodedContent: '', dataUrl: null, status: 'pending' as const }],
    };
  }),

  addMultipleRows: (defaultData, count) => {
    const state = get();
    const remaining = MAX_BULK_ROWS - state.rows.length;
    const actualCount = Math.min(count, remaining);
    if (actualCount <= 0) {
      // 🔴 FIX G6: Inform user when nothing could be added (limit already reached)
      toast.error('Row limit reached', {
        description: `Maximum ${MAX_BULK_ROWS.toLocaleString()} rows. Delete some rows first.`,
        duration: 4000,
      });
      return;
    }
    const data: Record<string, string> = {};
    for (const [key, val] of Object.entries(defaultData)) {
      data[key] = truncateField(val);
    }
    const newRows: BulkRow[] = Array.from({ length: actualCount }, () => ({
      id: newId(),
      data: { ...data },
      encodedContent: '',
      dataUrl: null,
      status: 'pending' as const,
    }));
    // 🔴 FIX G6: Warn user when fewer rows were added than requested (partial add)
    if (actualCount < count) {
      toast.warning(`Added ${actualCount} of ${count} rows`, {
        description: `${MAX_BULK_ROWS.toLocaleString()}-row limit reached. ${count - actualCount} rows could not be added.`,
        duration: 4000,
      });
    }
    set({ rows: [...state.rows, ...newRows] });
  },

  // ✅ Batch add with DIFFERENT data per row — O(N) single set() call
  // Used by Power Paste and session restore to avoid O(N²) individual addRowWithDefaults calls
  addMultipleRowsWithDifferentData: (rowsData) => set((state) => {
    const remaining = MAX_BULK_ROWS - state.rows.length;
    const actualRows = rowsData.slice(0, remaining);
    if (actualRows.length === 0) return state;
    const newRows: BulkRow[] = actualRows.map((data) => {
      const truncated: Record<string, string> = {};
      for (const [key, val] of Object.entries(data)) {
        truncated[key] = truncateField(val);
      }
      return { id: newId(), data: truncated, encodedContent: '', dataUrl: null, status: 'pending' as const };
    });
    return { rows: [...state.rows, ...newRows] };
  }),

  removeRow: (id) => set((state) => ({
    rows: state.rows.filter((r) => r.id !== id),
    selectedRowIds: new Set([...state.selectedRowIds].filter((rid) => rid !== id)),
  })),

  removeRows: (ids) => set((state) => {
    const idSet = new Set(ids);
    return {
      rows: state.rows.filter((r) => !idSet.has(r.id)),
      selectedRowIds: new Set([...state.selectedRowIds].filter((rid) => !idSet.has(rid))),
    };
  }),

  updateRowData: (id, field, value) => {
    const isTruncated = value.length > MAX_FIELD_LENGTH;
    const safeValue = isTruncated ? value.slice(0, MAX_FIELD_LENGTH) : value;

    if (isTruncated) {
      toast.error('Field limit reached', {
        description: `Maximum ${MAX_FIELD_LENGTH.toLocaleString()} characters. Content was truncated to prevent QR encoding failure.`,
        duration: 4000,
        id: 'field-truncation-warning', // Prevents duplicate toasts on rapid typing
      });
    }

    set((state) => ({
      rows: state.rows.map((r) =>
        r.id === id
          ? {
              ...r,
              data: { ...r.data, [field]: safeValue },
              // Live Preview: Reset encoded content when data changes so it gets re-encoded
              encodedContent: r.status === 'done' ? '' : r.encodedContent,
              status: r.status === 'done' ? ('pending' as const) : r.status,
              error: r.status === 'done' ? undefined : r.error,
            }
          : r
      ),
    }));
  },

  updateRowStatus: (id, status, dataUrl, encodedContent, error) => set((state) => ({
    rows: state.rows.map((r) =>
      r.id === id
        ? {
            ...r,
            status,
            dataUrl: dataUrl ?? r.dataUrl,
            encodedContent: encodedContent ?? r.encodedContent,
            error,
          }
        : r
    ),
  })),

  batchUpdateRowStatus: (updates) => set((state) => {
    const updateMap = new Map(updates.map(u => [u.id, u]));
    return {
      rows: state.rows.map((r) => {
        const update = updateMap.get(r.id);
        if (!update) return r;
        return {
          ...r,
          status: update.status,
          dataUrl: null, // ✅ Enterprise: ALWAYS NULL in bulk state — prevents RAM crash with 1000+ QRs
          encodedContent: update.encodedContent ?? r.encodedContent,
          error: update.error,
        };
      }),
    };
  }),

  clearRows: () => set({ rows: [], selectedRowIds: new Set<string>() }),

  duplicateRow: (id) => set((state) => {
    const sourceRow = state.rows.find((r) => r.id === id);
    if (!sourceRow || state.rows.length >= MAX_BULK_ROWS) return state;
    const newRow: BulkRow = {
      id: newId(),
      data: { ...sourceRow.data },
      encodedContent: '',
      dataUrl: null,
      status: 'pending' as const,
      _filename: sourceRow._filename,
      _typeId: sourceRow._typeId,
    };
    // Insert duplicate right after the source row
    const idx = state.rows.findIndex((r) => r.id === id);
    const newRows = [...state.rows];
    newRows.splice(idx + 1, 0, newRow);
    return { rows: newRows };
  }),

  duplicateRows: (ids) => set((state) => {
    const idSet = new Set(ids);
    const sourceRows = state.rows.filter((r) => idSet.has(r.id));
    if (sourceRows.length === 0) return state;
    const remaining = MAX_BULK_ROWS - state.rows.length;
    const toDuplicate = sourceRows.slice(0, remaining);
    if (toDuplicate.length === 0) return state;
    const newRows: BulkRow[] = toDuplicate.map((row) => ({
      id: newId(),
      data: { ...row.data },
      encodedContent: '',
      dataUrl: null,
      status: 'pending' as const,
      _filename: row._filename,
      _typeId: row._typeId,
    }));
    return { rows: [...state.rows, ...newRows] };
  }),

  importCSV: (csvText, fieldNames) => {
    // ✅ Enterprise: Strip UTF-8 BOM (\uFEFF) from Excel/Google Sheets exports
    let cleanCsvText = csvText;
    if (cleanCsvText.charCodeAt(0) === 0xFEFF) {
      cleanCsvText = cleanCsvText.slice(1);
    }
    const lines = cleanCsvText.trim().split('\n');
    const newRows: BulkRow[] = [];
    let hasTruncation = false;

    // ✅ CRITICAL FIX: Stricter header detection to prevent silent data loss
    // Old check required EXACT positional match of ALL fields — too strict.
    // If a CSV has columns in a different order, or extra columns, or numeric IDs
    // as headers (e.g., Salesforce export), the old check would fail and treat
    // the header row as data, generating a QR code of the word "FirstName".
    //
    // New algorithm: A row is a HEADER if EITHER:
    //   1. Exact positional match (original check) — highest confidence
    //   2. A significant portion (>50%) of fields match field names regardless
    //      of position — catches reordered/extra-column CSVs
    //   3. Any field looks like a header keyword (non-numeric, matches a field name)
    let startIdx = 0;
    if (lines.length > 1) {
      const firstLineFields = parseCSVLine(lines[0]).map((f) => f.trim().toLowerCase());
      const fieldNamesLower = fieldNames.map((f) => f.toLowerCase());

      // Check 1: Exact positional match (original check)
      const isExactMatch = firstLineFields.length === fieldNamesLower.length &&
          firstLineFields.every((f, i) => f === fieldNamesLower[i]);

      // Check 2: Partial match — count how many first-line fields match ANY field name
      // This catches CSVs with extra columns or different column order
      const matchCount = firstLineFields.filter(f =>
        fieldNamesLower.includes(f)
      ).length;
      const matchRatio = firstLineFields.length > 0 ? matchCount / firstLineFields.length : 0;
      const isPartialMatch = matchRatio > 0.5; // >50% of columns match field names

      // Check 3: Any non-numeric field in the first line matches a field name
      // This catches cases like "FirstName,1,URL" where only some fields are header-like
      const hasHeaderKeyword = firstLineFields.some(f =>
        f.length > 0 && !/^\d+$/.test(f) && fieldNamesLower.includes(f)
      );

      if (isExactMatch || isPartialMatch || hasHeaderKeyword) {
        startIdx = 1;
      }
    }

    const remaining = MAX_BULK_ROWS - get().rows.length;
    let skipped = 0;

    for (let i = startIdx; i < lines.length && newRows.length < remaining; i++) {
      const line = lines[i].trim();
      if (!line) continue; // skip blank lines

      // Skip rows beyond max CSV limit
      if (newRows.length >= MAX_CSV_ROWS) {
        skipped += lines.length - i;
        break;
      }

      const values = parseCSVLine(line);
      const data: Record<string, string> = {};
      fieldNames.forEach((name, idx) => {
        // Truncate each imported value (no sanitize — QR data is binary, not HTML)
        const rawVal = values[idx] ?? '';
        if (rawVal.length > MAX_FIELD_LENGTH) hasTruncation = true;
        data[name] = truncateField(rawVal, MAX_FIELD_LENGTH);
      });
      newRows.push({
        id: newId(),
        data,
        encodedContent: '',
        dataUrl: null,
        status: 'pending' as const,
      });
    }

    // Count skipped lines (lines beyond the remaining capacity or CSV row limit)
    const totalAvailable = lines.length - startIdx;
    skipped += Math.max(0, totalAvailable - newRows.length);

    // ✅ Fix: Warn user when CSV data was silently truncated
    if (hasTruncation) {
      toast.warning('Data truncated', {
        description: `Some fields exceeded ${MAX_FIELD_LENGTH.toLocaleString()} characters and were cut off.`,
        duration: 5000,
      });
    }

    set((state) => ({ rows: [...state.rows, ...newRows] }));

    // 🔴 FIX G7: Always inform user how many rows were skipped (capacity OR csv limit).
    // Previously the toast only fired when hasTruncation was true. If a user imported
    // 200 rows into a 4,900-row store, they got 100 rows silently with no feedback.
    if (skipped > 0) {
      toast.info(`Imported ${newRows.length} rows`, {
        description: `${skipped} row${skipped > 1 ? 's' : ''} skipped (capacity or CSV row limit reached).`,
        duration: 4000,
      });
    }
    // 🔴 FIX D3: Warn when importing CSV into Mixed Mode — imported rows have no
    // _typeId so they fall back to selectedTypeId, overriding per-row type intent.
    if (get().mixedMode) {
      toast.info('Mixed Mode: imported rows use the global type', {
        description: 'Assign per-row types in Mixed Mode after import.',
        duration: 5000,
      });
    }
    return { imported: newRows.length, skipped };
  },

  // ─── NEW: Feature #3 - Smart CSV column picker ─────────────────────────
  importCSVWithMapping: (csvText, columnMapping, filenameColumn) => {
    // ✅ Enterprise: Strip UTF-8 BOM (\uFEFF) from Excel/Google Sheets exports
    let cleanCsvText = csvText;
    if (cleanCsvText.charCodeAt(0) === 0xFEFF) {
      cleanCsvText = cleanCsvText.slice(1);
    }
    const lines = cleanCsvText.trim().split('\n');
    const newRows: BulkRow[] = [];
    let hasTruncation = false;

    // Parse the header to get CSV column names
    const headerFields = parseCSVLine(lines[0]);

    // Detect if first line is a header
    let startIdx = 0;
    if (lines.length > 1) {
      startIdx = 1; // Always skip first line when using column mapping
    }

    const remaining = MAX_BULK_ROWS - get().rows.length;
    let skipped = 0;

    for (let i = startIdx; i < lines.length && newRows.length < remaining; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      if (newRows.length >= MAX_CSV_ROWS) {
        skipped += lines.length - i;
        break;
      }

      const values = parseCSVLine(line);
      const data: Record<string, string> = {};

      // Map CSV columns to form fields using columnMapping
      // columnMapping: { csvColumnName: formFieldName }
      for (const [csvCol, formField] of Object.entries(columnMapping)) {
        if (!formField) continue; // Skip unmapped columns
        const colIdx = headerFields.findIndex(
          h => h.trim().toLowerCase() === csvCol.toLowerCase()
        );
        if (colIdx >= 0 && values[colIdx] !== undefined) {
          const rawVal = values[colIdx];
          if (rawVal.length > MAX_FIELD_LENGTH) hasTruncation = true;
          data[formField] = truncateField(rawVal, MAX_FIELD_LENGTH);
        }
      }

      // Extract filename from specified column (Feature #4)
      let _filename: string | undefined;
      if (filenameColumn) {
        const fnIdx = headerFields.findIndex(
          h => h.trim().toLowerCase() === filenameColumn.toLowerCase()
        );
        if (fnIdx >= 0 && values[fnIdx]) {
          _filename = values[fnIdx];
        }
      }

      newRows.push({
        id: newId(),
        data,
        encodedContent: '',
        dataUrl: null,
        status: 'pending' as const,
        _filename,
      });
    }

    const totalAvailable = lines.length - startIdx;
    skipped += Math.max(0, totalAvailable - newRows.length);

    // ✅ Fix: Warn user when CSV data was silently truncated
    if (hasTruncation) {
      toast.warning('Data truncated', {
        description: `Some fields exceeded ${MAX_FIELD_LENGTH.toLocaleString()} characters and were cut off.`,
        duration: 5000,
      });
    }

    set((state) => ({ rows: [...state.rows, ...newRows] }));

    // 🔴 FIX G7: Always inform user how many rows were skipped (capacity OR csv limit).
    if (skipped > 0) {
      toast.info(`Imported ${newRows.length} rows`, {
        description: `${skipped} row${skipped > 1 ? 's' : ''} skipped (capacity or CSV row limit reached).`,
        duration: 4000,
      });
    }
    // 🔴 FIX D3: Warn when importing CSV into Mixed Mode
    if (get().mixedMode) {
      toast.info('Mixed Mode: imported rows use the global type', {
        description: 'Assign per-row types in Mixed Mode after import.',
        duration: 5000,
      });
    }
    return { imported: newRows.length, skipped };
  },

  reorderRows: (fromIndex, toIndex) => {
    // 🔴 FIX G4: Push undo snapshot BEFORE mutating so reordering is undoable.
    // All other row mutations call _pushUndoSnapshot() first; reorder was missing it.
    get()._pushUndoSnapshot();
    set((state) => {
      const newRows = [...state.rows];
      const [moved] = newRows.splice(fromIndex, 1);
      newRows.splice(toIndex, 0, moved);
      return { rows: newRows };
    });
  },

  retryFailedRows: () => {
    const state = get();
    const errorRows = state.rows.filter((r) => r.status === 'error');
    const nonErrorRows = state.rows.filter((r) => r.status !== 'error');

    // Guard: If ALL rows are in error state, this is likely a systemic issue
    if (errorRows.length > 0 && nonErrorRows.length === 0) {
      return false as const;
    }

    set((state) => ({
      rows: state.rows.map((r) =>
        r.status === 'error' ? { ...r, status: 'pending' as const, error: undefined, dataUrl: null, encodedContent: '' } : r
      ),
      // 🔴 FIX G3: Reset the cancel flag so retry actually runs.
      // If the user cancelled generation then clicked Retry, the retry loop
      // would immediately hit the cancel check and stop with no rows processed.
      generationCancelled: false,
    }));
    return true as const;
  },

  // Selected rows for bulk actions
  toggleRowSelection: (id) => set((state) => {
    const newSet = new Set(state.selectedRowIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    return { selectedRowIds: newSet };
  }),

  selectAllRows: () => set((state) => ({
    selectedRowIds: new Set(state.rows.map((r) => r.id)),
  })),

  deselectAllRows: () => set({ selectedRowIds: new Set<string>() }),

  removeSelectedRows: () => set((state) => {
    const idSet = state.selectedRowIds;
    return {
      rows: state.rows.filter((r) => !idSet.has(r.id)),
      selectedRowIds: new Set<string>(),
    };
  }),

  setSearchQuery: (query) => set({ searchQuery: query }),
  setDownloadFormat: (format) => set({ downloadFormat: format }),
  // ✅ FIX: downloadSize does NOT affect encoding — only export dimensions.
  // Resetting rows to 'pending' on size change blanks the preview for no reason.
  // The download ZIP always uses the current downloadSize at export time.
  setDownloadSize: (size) => set({ downloadSize: Math.max(0, size) }),
  // ✅ FIX: ECC/Color changes don't need to reset row status either.
  // The preview hook (usePreviewImages) watches ecc/fg/bg in its dependency array
  // and regenerates images automatically. The download ZIP uses current settings.
  // Resetting to 'pending' destroys the preview without any benefit.
  setErrorCorrectionLevel: (level) => set({ errorCorrectionLevel: level }),
  setFilename: (name) => set({ filename: name }),
  setIncludeDate: (include) => set({ includeDate: include }),
  setFilenameTemplate: (template) => set({ filenameTemplate: template }),
  // ✅ FIX: Color changes are visual-only — they don't affect encoded content.
  // The preview regenerates automatically via usePreviewImages dependency tracking.
  setForegroundColor: (color) => set({ foregroundColor: color }),
  setBackgroundColor: (color) => set({ backgroundColor: color }),
  setPdfLayout: (layout) => set({ pdfLayout: layout }),
  setPdfGridSize: (size) => set({ pdfGridSize: size }),
  setQrMargin: (margin) => set({ qrMargin: Math.max(0, Math.min(5, margin)) }),
  setIncludeLabel: (val) => set({ includeLabel: val }),
  setLabelSource: (source) => set({ labelSource: source }),
  setIsGenerating: (generating) => set({ isGenerating: generating }),
  setGeneratedCount: (count) => set({ generatedCount: count }),
  setGenerationProgress: (progress) => set({ generationProgress: Math.min(100, Math.max(0, progress)) }),
  setGenerationCancelled: (cancelled) => set({ generationCancelled: cancelled }),
  cancelGeneration: () => {
    // 🔴 FIX U9: Reset document.title on cancel so the tab doesn't stay as
    // "(45%) QR Generation..." if the user cancels mid-generation and navigates away.
    if (typeof document !== 'undefined') {
      document.title = 'QREndless';
    }
    set((state) => ({
      generationCancelled: true,
      isGenerating: false,
      isPaused: false,
      // 🔴 FIX L4: Reset any rows stuck in 'generating' status back to 'pending'.
      // If cancel fires between batchUpdateRowStatus() calls, some rows stay
      // status='generating' forever, blocking retry and confusing the UI.
      rows: state.rows.map(r =>
        r.status === 'generating' ? { ...r, status: 'pending' as const } : r
      ),
    }));
  },

  togglePause: () => set((state) => ({ isPaused: !state.isPaused })),

  // ─── NEW: Feature #4 - Filename from CSV column ─────────────────────────
  setFilenameColumn: (col) => set({ filenameColumn: col }),

  // ─── NEW: Feature #5 - Mixed QR types in one batch ─────────────────────
  setMixedMode: (enabled) => set({ mixedMode: enabled }),
  setRowType: (rowId, typeId) => set((state) => ({
    rowTypes: { ...state.rowTypes, [rowId]: typeId },
  })),

  // ─── NEW: Feature #13 - Sequential numbering ───────────────────────────
  setSequentialConfig: (config) => set((state) => ({
    sequentialConfig: { ...state.sequentialConfig, ...config },
  })),

  applySequentialNumbering: () => {
    const state = get();
    const { prefix, start, step, field } = state.sequentialConfig;
    if (!field) return;
    // 🔴 FIX G5: Push undo snapshot before mutating row data.
    get()._pushUndoSnapshot();

    const padLength = Math.max(3, String(start + state.rows.length * step).length);

    set((state) => ({
      rows: state.rows.map((row, idx) => {
        const num = start + idx * step;
        const paddedNum = String(num).padStart(padLength, '0');
        return {
          ...row,
          data: {
            ...row.data,
            [field]: `${prefix}${paddedNum}`,
          },
        };
      }),
    }));
  },

  // ─── NEW: Feature #18 - Column merge ────────────────────────────────────
  setColumnMerge: (config) => set((state) => ({
    columnMerge: { ...state.columnMerge, ...config },
  })),

  applyColumnMerge: () => {
    const state = get();
    const { fields, separator, targetField } = state.columnMerge;
    if (fields.length < 2 || !targetField) return;
    // 🔴 FIX G5: Push undo snapshot before mutating row data.
    get()._pushUndoSnapshot();

    set((state) => ({
      rows: state.rows.map((row) => {
        const mergedValue = fields
          .map(f => row.data[f] || '')
          .filter(v => v.trim())
          .join(separator);
        return {
          ...row,
          data: {
            ...row.data,
            [targetField]: mergedValue,
          },
        };
      }),
    }));
  },

  // ─── Live Preview: Encode rows with all required fields filled ─────────
  // ✅ Enterprise Mixed Mode: Uses row._typeId for per-row type encoding,
  // falling back to the global selectedTypeId when _typeId is not set.
  liveEncodeRows: () => {
    const state = get();
    if (!state.selectedTypeId) return;
    const globalType = getTypeById(state.selectedTypeId);
    if (!globalType) return;

    // ─── CRITICAL FIX 1: Hard cap at 50 rows BEFORE the loop ────────────
    // Without this, Power Pasting 2000 URLs causes liveEncodeRows to loop
    // through ALL 2000 rows on the main thread — 3-5 second browser freeze.
    // The 50-row cap is absolute: rows beyond index 50 get "Queued" badge.
    const MAX_LIVE_ENCODE = 50;
    const rowsSlice = state.rows.slice(0, MAX_LIVE_ENCODE);

    let changed = false;

    const updatedRows = state.rows.map((row, index) => {
      // Rows beyond the 50-row cap: skip encoding entirely
      if (index >= MAX_LIVE_ENCODE) return row;

      // Skip rows already correctly encoded (status === 'done' with encodedContent)
      if (row.status === 'done' && row.encodedContent) return row;
      // Skip rows currently generating
      if (row.status === 'generating') return row;

      // ✅ Mixed Mode: Use the row's specific type if it exists, otherwise global type
      const rowType = row._typeId ? getTypeById(row._typeId) : globalType;
      if (!rowType) {
        // No valid type for this row — mark as error
        if (row.status !== 'error') {
          changed = true;
          return { ...row, status: 'error' as const, error: 'No type selected' };
        }
        return row;
      }

      // Check if all required fields are filled (using the row's specific type)
      const requiredFields = rowType.formFields.filter(f => f.required);
      const hasAllRequired = requiredFields.every(f => row.data[f.name]?.trim());
      if (!hasAllRequired) {
        // If row was previously encoded but now missing data, reset to pending
        if (row.encodedContent) {
          changed = true;
          return { ...row, encodedContent: '', status: 'pending' as const, error: undefined };
        }
        return row;
      }

      // Encode data using the correct row type and mark as done for live preview
      try {
        const encodedContent = rowType.encodeData(row.data);
        if (encodedContent.trim()) {
          changed = true;
          return { ...row, encodedContent, status: 'done' as const, dataUrl: null, error: undefined };
        }
      } catch (err) {
        // Encoding failed — leave as pending
        logger.warn('bulk-store', 'Failed to encode row data', err);
      }
      return row;
    });

    if (changed) {
      set({ rows: updatedRows });
    }
  },

  resetAll: () => {
    rowCounter = 0;
    set({ ...initialBulkState, selectedRowIds: new Set<string>(), undoStack: [], redoStack: [] });
  },

  goBack: () => {
    const { step, selectedCategoryId } = get();
    if (step === 'download') {
      // ✅ Fix: PRESERVE rows when going back from download step.
      // Users who spend 5 minutes formatting 500 rows should not
      // lose everything when clicking "Back" to fix a typo.
      set({
        step: 'bulk-data',
        isGenerating: false,
        generatedCount: 0,
        generationProgress: 0,
        generationCancelled: false,
        isPaused: false,
      });
    } else if (step === 'bulk-data') {
      // Go back to category grid so user can pick a fresh category/type
      set({
        step: 'choose-type',
        selectedCategoryId: null,
        selectedTypeId: null,
        rows: [],
        searchQuery: '',
        selectedRowIds: new Set<string>(),
        undoStack: [],
        redoStack: [],
      });
    } else if (step === 'choose-type' && selectedCategoryId) {
      set({ selectedCategoryId: null });
    }
  },

}));

// ─── Dev/Testing: Expose store on window for console injection ──────────
// Kept for debugging — stripped in production by tree-shaking
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  (window as unknown as Record<string, unknown>).__BULK_STORE__ = useBulkStore;
}

// ─── Auto-Save (draft persistence) ──────────────────────────────────────────
// One-line auto-save. Restore on app load happens in BulkQREndlessApp via
// restoreAutoSave(). The 4 MB size guard silently skips if `rows` (with per-
// row base64 dataUrls) is too large — acceptable, the user can re-generate.
createAutoSave(useBulkStore, 'qrendless-autosave-bulk', {
  exclude: ['isGenerating', 'isPaused'],
});
