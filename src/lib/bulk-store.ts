/**
 * QRForge PRO - Bulk QR Store
 * Central state management for the Bulk QR creation tool
 *
 * Security: crypto.randomUUID for IDs, input sanitization, file size limits
 * Performance: Batch operations, throttled updates, memory management
 */

import { create } from 'zustand';
import { getTypeById } from '@/lib/qr-types';

export type BulkStep = 'choose-type' | 'bulk-data' | 'download';

export const MAX_BULK_ROWS = 500;
export const MAX_CSV_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const MAX_FIELD_LENGTH = 4000; // Per field value
export const MAX_CSV_ROWS = 10000; // Max rows in a CSV before truncation

export interface BulkRow {
  id: string;
  data: Record<string, string>;
  encodedContent: string;
  dataUrl: string | null;
  status: 'pending' | 'generating' | 'done' | 'error';
  error?: string;
}

/**
 * Sanitize a string value to prevent XSS when rendering.
 * Removes <script> tags and dangerous attributes.
 */
export function sanitizeInput(value: string): string {
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/on\w+\s*=\s*[^\s>]*/gi, '')
    .trim();
}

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
  removeRow: (id: string) => void;
  removeRows: (ids: string[]) => void;
  updateRowData: (id: string, field: string, value: string) => void;
  updateRowStatus: (id: string, status: BulkRow['status'], dataUrl?: string, encodedContent?: string, error?: string) => void;
  batchUpdateRowStatus: (updates: Array<{ id: string; status: BulkRow['status']; dataUrl?: string; encodedContent?: string; error?: string }>) => void;
  clearRows: () => void;
  duplicateRow: (id: string) => void;
  duplicateRows: (ids: string[]) => void;
  importCSV: (csvText: string, fieldNames: string[]) => { imported: number; skipped: number };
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
  downloadSize: 512,
  errorCorrectionLevel: 'M' as const,
  filename: 'qrforge-bulk',
  includeDate: false,
  foregroundColor: '#000000',
  backgroundColor: '#ffffff',
  pdfLayout: 'single' as const,
  pdfGridSize: 3 as const,
  isGenerating: false,
  generatedCount: 0,
  generationProgress: 0,
  generationCancelled: false,
  selectedRowIds: new Set<string>(),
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

  addRow: () => set((state) => {
    if (state.rows.length >= MAX_BULK_ROWS) return state;
    return {
      rows: [...state.rows, { id: newId(), data: {}, encodedContent: '', dataUrl: null, status: 'pending' as const }],
    };
  }),

  addRowWithDefaults: (defaultData) => set((state) => {
    if (state.rows.length >= MAX_BULK_ROWS) return state;
    // Sanitize default values
    const sanitizedData: Record<string, string> = {};
    for (const [key, val] of Object.entries(defaultData)) {
      sanitizedData[key] = truncateField(sanitizeInput(val));
    }
    return {
      rows: [...state.rows, { id: newId(), data: sanitizedData, encodedContent: '', dataUrl: null, status: 'pending' as const }],
    };
  }),

  addMultipleRows: (defaultData, count) => set((state) => {
    const remaining = MAX_BULK_ROWS - state.rows.length;
    const actualCount = Math.min(count, remaining);
    if (actualCount <= 0) return state;
    // Sanitize default values
    const sanitizedData: Record<string, string> = {};
    for (const [key, val] of Object.entries(defaultData)) {
      sanitizedData[key] = truncateField(sanitizeInput(val));
    }
    const newRows: BulkRow[] = Array.from({ length: actualCount }, () => ({
      id: newId(),
      data: { ...sanitizedData },
      encodedContent: '',
      dataUrl: null,
      status: 'pending' as const,
    }));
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

  updateRowData: (id, field, value) => set((state) => ({
    rows: state.rows.map((r) =>
      r.id === id ? { ...r, data: { ...r.data, [field]: truncateField(value, MAX_FIELD_LENGTH) } } : r
    ),
  })),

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
          dataUrl: update.dataUrl ?? r.dataUrl,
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
    }));
    return { rows: [...state.rows, ...newRows] };
  }),

  importCSV: (csvText, fieldNames) => {
    const lines = csvText.trim().split('\n');
    const newRows: BulkRow[] = [];

    // Detect if first line is a header by checking if it matches field names
    let startIdx = 0;
    if (lines.length > 1) {
      const firstLineFields = parseCSVLine(lines[0]).map((f) => f.trim().toLowerCase());
      const fieldNamesLower = fieldNames.map((f) => f.toLowerCase());
      // If the first line looks like a header (matches field names), skip it
      if (firstLineFields.length === fieldNamesLower.length &&
          firstLineFields.every((f, i) => f === fieldNamesLower[i])) {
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
        // Sanitize and truncate each imported value
        data[name] = truncateField(sanitizeInput(values[idx] ?? ''), MAX_FIELD_LENGTH);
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

    set((state) => ({ rows: [...state.rows, ...newRows] }));
    return { imported: newRows.length, skipped };
  },

  reorderRows: (fromIndex, toIndex) => set((state) => {
    const newRows = [...state.rows];
    const [moved] = newRows.splice(fromIndex, 1);
    newRows.splice(toIndex, 0, moved);
    return { rows: newRows };
  }),

  retryFailedRows: () => {
    const state = get();
    const errorRows = state.rows.filter((r) => r.status === 'error');
    const nonErrorRows = state.rows.filter((r) => r.status !== 'error');

    // Guard: If ALL rows are in error state, this is likely a systemic issue
    // (e.g., invalid QR type, data too large). Don't allow retry to prevent
    // infinite retry loops. The caller should show a toast instead.
    if (errorRows.length > 0 && nonErrorRows.length === 0) {
      return false as const;
    }

    set((state) => ({
      rows: state.rows.map((r) =>
        r.status === 'error' ? { ...r, status: 'pending' as const, error: undefined, dataUrl: null, encodedContent: '' } : r
      ),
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
  setDownloadSize: (size) => set({ downloadSize: size }),
  setErrorCorrectionLevel: (level) => set({ errorCorrectionLevel: level }),
  setFilename: (name) => set({ filename: name }),
  setIncludeDate: (include) => set({ includeDate: include }),
  setForegroundColor: (color) => set({ foregroundColor: color }),
  setBackgroundColor: (color) => set({ backgroundColor: color }),
  setPdfLayout: (layout) => set({ pdfLayout: layout }),
  setPdfGridSize: (size) => set({ pdfGridSize: size }),
  setIsGenerating: (generating) => set({ isGenerating: generating }),
  setGeneratedCount: (count) => set({ generatedCount: count }),
  setGenerationProgress: (progress) => set({ generationProgress: Math.min(100, Math.max(0, progress)) }),
  setGenerationCancelled: (cancelled) => set({ generationCancelled: cancelled }),
  cancelGeneration: () => set({ generationCancelled: true, isGenerating: false }),

  resetAll: () => {
    rowCounter = 0;
    set({ ...initialBulkState, selectedRowIds: new Set<string>() });
  },

  goBack: () => {
    const { step, selectedCategoryId } = get();
    if (step === 'download') {
      // In bulk mode, once on download step, going back means starting over
      // (no edit mode in bulk - the flow is strictly linear)
      set({
        step: 'choose-type',
        selectedCategoryId: null,
        selectedTypeId: null,
        rows: [],
        searchQuery: '',
        selectedRowIds: new Set<string>(),
        isGenerating: false,
        generatedCount: 0,
        generationProgress: 0,
        generationCancelled: false,
      });
    } else if (step === 'bulk-data') {
      // Go back to category grid so user can pick a fresh category/type
      // Reset selectedCategoryId so the category grid is shown, not the old type list
      set({
        step: 'choose-type',
        selectedCategoryId: null,
        selectedTypeId: null,
        rows: [],
        searchQuery: '',
        selectedRowIds: new Set<string>(),
      });
    } else if (step === 'choose-type' && selectedCategoryId) {
      set({ selectedCategoryId: null });
    }
  },
}));
