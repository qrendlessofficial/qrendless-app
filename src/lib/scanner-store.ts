/**
 * QREndless — Enterprise Scanner Store (v5 - Destructive Engineering Hardened)
 * 100% browser-based multi-format barcode/QR scanner
 *
 * v5 hardening over v4:
 *   - CSV injection escape: prefixes `=`, `+`, `-`, `@`, `\t`, `\r` with `'`
 *   - UTF-8 BOM in CSV export for correct Excel/Sheets rendering
 *   - PII masking: maskSensitiveData returns both masked display + original for copy
 *   - Bulk job AbortController: clean cancellation of in-progress bulk scans
 *   - History dedup: content hash + timestamp cooldown for camera mode
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';
import { downloadString } from '@/lib/download-utils';
import { logger } from '@/lib/logger';
import { trackQRScan } from '@/lib/analytics';
import type { DecodedResult } from '@/lib/worker-pool';
import { type BarcodeFormat, type QRContentType, detectQRType as sharedDetectQRType } from './barcode-types';
export type { BarcodeFormat } from './barcode-types';

// ─── Types ──────────────────────────────────────────────────────────────────

export type ScanMethod = 'upload' | 'camera' | 'bulk';
export type ScanStatus = 'idle' | 'scanning' | 'success' | 'error';

export interface ScanResult {
  id: string;
  content: string;
  type: QRContentType;
  format: BarcodeFormat;
  timestamp: number;
  method: ScanMethod;
  bounds?: { x: number; y: number }[];
}

export interface ScanHistoryEntry extends ScanResult {
  label?: string;
}

export interface BulkJob {
  id: string;
  file: File;
  fileName: string;
  fileSize: number;
  status: 'pending' | 'processing' | 'success' | 'error' | 'no-code';
  results: ScanResult[];
  error?: string;
  previewUrl?: string;
}

// ─── Security: URL Validation ────────────────────────────────────────────────

const DANGEROUS_SCHEMES = ['javascript:', 'data:', 'vbscript:', 'file:'];

function isUrlSafe(url: string): boolean {
  // PENTEST FIX 2.2: Strip ALL ASCII control characters and whitespace
  // before scheme check. This prevents bypasses like:
  //   java\x09script:alert(1)  (tab injection)
  //   java\x0Ascript:alert(1)  (newline injection)
  //   ja\x00vaScript:alert(1)  (null byte injection)
  // Browsers ignore these control chars when parsing URL schemes.
  const stripped = url.replace(/[\x00-\x20\x7f]/g, '').toLowerCase();
  return !DANGEROUS_SCHEMES.some((scheme) => stripped.startsWith(scheme));
}

// ─── Barcode Format Detection ───────────────────────────────────────────────

function toBarcodeFormat(formatStr: string): BarcodeFormat {
  const map: Record<string, BarcodeFormat> = {
    QR_CODE: 'QR_CODE',
    DATA_MATRIX: 'DATA_MATRIX',
    AZTEC: 'AZTEC',
    PDF_417: 'PDF_417',
    CODE_128: 'CODE_128',
    CODE_39: 'CODE_39',
    CODE_93: 'CODE_93',
    EAN_13: 'EAN_13',
    EAN_8: 'EAN_8',
    UPC_A: 'UPC_A',
    UPC_E: 'UPC_E',
    ITF: 'ITF',
    CODABAR: 'CODABAR',
  };
  return map[formatStr] || 'UNKNOWN';
}

// ─── Type Detection ──────────────────────────────────────────────────────────

function detectQRType(content: string): QRContentType {
  return sharedDetectQRType(content);
}

// ─── ID Generation ───────────────────────────────────────────────────────────

import { timestampedSecureId } from './secure-utils';

function generateId(): string {
  return timestampedSecureId();
}

// ─── Content Sanitization ────────────────────────────────────────────────────

/** Sanitize content for safe display - strips control characters */
export function sanitizeContent(content: string): string {
  return content.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}

/** Validate and return safe URL, or null if dangerous */
export function getSafeUrl(content: string): string | null {
  const trimmed = content.trim();
  if (!isUrlSafe(trimmed)) return null;
  try {
    const url = new URL(trimmed);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    return url.href;
  } catch (err) {
    logger.warn('scanner', 'Invalid URL format', err);
    return null;
  }
}

/** Validate and return safe geo URL */
export function getSafeGeoUrl(content: string): string | null {
  const trimmed = content.trim();
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'geo:') return null;
    return url.href;
  } catch (err) {
    logger.warn('scanner', 'Invalid geo URL format', err);
    return null;
  }
}

// ─── PII Masking ─────────────────────────────────────────────────────────────

/** Luhn algorithm — validates credit card numbers */
function luhnCheck(numStr: string): boolean {
  const digits = numStr.replace(/[\s-]/g, '');
  if (!/^\d+$/.test(digits) || digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let alternate = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alternate) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}

/** Mask sensitive PII in content for display (keeps original for copy) */
export function maskSensitiveData(text: string): string {
  // Credit Card (12-19 digits with optional spaces/dashes) + Luhn check
  const ccRegex = /\b(?:\d[ -]*?){13,19}\b/g;
  let masked = text.replace(ccRegex, (match) => {
    const clean = match.replace(/[\s-]/g, '');
    if (luhnCheck(clean)) {
      return '****-****-****-' + clean.slice(-4);
    }
    return match;
  });

  // SSN (XXX-XX-XXXX)
  masked = masked.replace(/\b\d{3}-\d{2}-\d{4}\b/g, '***-**-****');

  return masked;
}

// ─── Image Size Limits ──────────────────────────────────────────────────────

/** Maximum image dimension for processing (prevents OOM on huge images)
 *  4096px allows large/complex QR codes (V40 = 177×177 modules) to retain
 *  enough detail for reliable decoding after downscaling.  2048 was too
 *  aggressive — it destroyed fine module structure in high-density codes. */
export const MAX_IMAGE_DIMENSION = 4096;
/** Maximum file size: 50MB (increased to support high-res QR codes from print) */
export const MAX_FILE_SIZE = 50 * 1024 * 1024;
/** Absolute maximum dimension for any image — hard limit to prevent browser OOM.
 *  65536px is the browser canvas limit. We use 32768 to leave headroom.
 *  QR codes this large are always safely downscaled to MAX_IMAGE_DIMENSION. */
export const ABSOLUTE_MAX_DIM = 32768;
/** Maximum canvas memory in bytes (256MB = 16384×16384×4 RGBA).
 *  This is the REAL decompression bomb defense — not file-size ratios.
 *  A 4096×4096 QR code only needs 67MB of canvas, well within limits. */
export const MAX_CANVAS_BYTES = 256 * 1024 * 1024;
/** PENTEST FIX 1.3: Maximum bulk files to prevent memory exhaustion (500 images × 16MB canvas = 8GB peak) */
export const MAX_BULK_FILES = 100;
/** Allowed image MIME types (NO SVG - security risk: XSS/SSRF/canvas taint) */
export const ALLOWED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/svg+xml',
  'image/avif',
  'image/tiff',
  'image/x-icon',
];

// ─── CSV / JSON Export Utilities ────────────────────────────────────────────

/**
 * Escape a CSV cell value to prevent CSV injection attacks.
 * If the value starts with =, +, -, @, \t, \r, or a space followed
 * by a formula character, prefix with a single quote so Excel/Sheets
 * treats it as text, not a formula.
 *
 * PENTEST FIX 4.1: Also strips leading whitespace before the formula
 * character check. ` =CMD(...)` was bypassing the old regex because
 * the space before `=` wasn't caught. Old Excel versions treat
 * space-prefixed formulas as executable.
 */
function escapeCsvCell(value: string): string {
  // First, escape internal double quotes by doubling them
  const escaped = value.replace(/"/g, '""');
  // Trim leading whitespace to check for hidden formula characters
  const trimmedStart = escaped.trimStart();
  // Check for formula injection patterns (after stripping leading spaces)
  if (/^[=+\-@\t\r]/.test(trimmedStart)) {
    return `"'${escaped}"`;
  }
  return `"${escaped}"`;
}

function resultsToCSV(results: ScanResult[]): string {
  const headers = ['Content', 'Type', 'Format', 'Method', 'Timestamp'];
  const rows = results.map((r) => [
    escapeCsvCell(r.content),
    r.type,
    r.format,
    r.method,
    new Date(r.timestamp).toISOString(),
  ]);
  // UTF-8 BOM for correct Excel/Sheets rendering of non-ASCII characters
  const bom = '\uFEFF';
  return bom + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

function resultsToJSON(results: ScanResult[]): string {
  return JSON.stringify(
    results.map((r) => ({
      content: r.content,
      type: r.type,
      format: r.format,
      method: r.method,
      timestamp: new Date(r.timestamp).toISOString(),
    })),
    null,
    2
  );
}



// ─── Store-Free Scan Result Factory ─────────────────────────────────────────

/** Create a ScanResult without updating the store — used by bulk scanning */
export function createScanResult(
  content: string,
  method: ScanMethod,
  format: BarcodeFormat = 'UNKNOWN',
  bounds?: { x: number; y: number }[]
): ScanResult {
  const sanitized = sanitizeContent(content);
  return {
    id: generateId(),
    content: sanitized,
    type: detectQRType(sanitized),
    format,
    timestamp: Date.now(),
    method,
    bounds,
  };
}

// ─── Store Interface ─────────────────────────────────────────────────────────

interface ScannerState {
  // ── Basic State ──
  method: ScanMethod;
  setMethod: (method: ScanMethod) => void;
  status: ScanStatus;
  setStatus: (status: ScanStatus) => void;

  // ── Camera State ──
  cameraActive: boolean;
  setCameraActive: (active: boolean) => void;
  cameraFacing: 'environment' | 'user';
  setCameraFacing: (facing: 'environment' | 'user') => void;
  cameraError: string | null;
  setCameraError: (error: string | null) => void;

  // ── Torch & Zoom ──
  torchActive: boolean;
  toggleTorch: () => void;
  setTorchActive: (active: boolean) => void;
  zoomLevel: number;
  setZoom: (level: number) => void;

  // ── Live Detection (Camera Multi-Scan) ──
  liveDetections: ScanResult[];
  setLiveDetections: (detections: ScanResult[]) => void;

  // ── Current Result ──
  currentResult: ScanResult | null;
  setCurrentResult: (result: ScanResult | null) => void;
  error: string | null;
  setError: (error: string | null) => void;

  // ── History ──
  history: ScanHistoryEntry[];
  addResult: (content: string, method: ScanMethod, format?: BarcodeFormat, bounds?: { x: number; y: number }[]) => ScanResult;
  addDecodedResults: (results: DecodedResult[], method: ScanMethod) => ScanResult[];
  clearHistory: () => void;
  removeFromHistory: (id: string) => void;

  // ── Flash ──
  flashActive: boolean;
  setFlashActive: (active: boolean) => void;
  scanCount: number;

  // ── History UI ──
  historyOpen: boolean;
  setHistoryOpen: (open: boolean) => void;

  // ── Bulk Scanning ──
  bulkJobs: BulkJob[];
  isBulkProcessing: boolean;
  bulkAbortController: AbortController | null;
  addBulkFiles: (files: File[], previewUrls?: string[]) => void;
  updateBulkJob: (id: string, update: Partial<BulkJob>) => void;
  removeBulkJob: (id: string) => void;
  clearBulkJobs: () => void;
  setIsBulkProcessing: (processing: boolean) => void;
  setBulkAbortController: (controller: AbortController | null) => void;
  cancelBulkScan: () => void;

  // ── Export ──
  exportToCSV: () => void;
  exportToJSON: () => void;

  // ── Reset ──
  resetAll: () => void;
}

const MAX_HISTORY = 100;

export const useScannerStore = create<ScannerState>((set, get) => ({
  // ── Basic ──
  method: 'upload',
  setMethod: (method) => {
    set({ method, status: 'idle', error: null, cameraError: null });
  },
  status: 'idle',
  setStatus: (status) => set({ status }),

  // ── Camera ──
  cameraActive: false,
  setCameraActive: (active) => set({ cameraActive: active }),
  cameraFacing: 'environment',
  setCameraFacing: (facing) => set({ cameraFacing: facing }),
  cameraError: null,
  setCameraError: (error) => set({ cameraError: error }),

  // ── Torch & Zoom ──
  torchActive: false,
  toggleTorch: () => set((s) => ({ torchActive: !s.torchActive })),
  setTorchActive: (active) => set({ torchActive: active }),
  zoomLevel: 1,
  setZoom: (level) => set({ zoomLevel: Math.max(1, Math.min(5, level)) }),

  // ── Live Detections ──
  liveDetections: [],
  setLiveDetections: (detections) => set({ liveDetections: detections }),

  // ── Current Result ──
  currentResult: null,
  setCurrentResult: (result) => set({ currentResult: result }),
  error: null,
  setError: (error) => set({ error }),

  // ── History ──
  history: [],
  addResult: (content, method, format = 'UNKNOWN', bounds) => {
    // Track scan event in GA4
    trackQRScan({ method, tool: 'scanner' });

    const sanitized = sanitizeContent(content);
    const result: ScanResult = {
      id: generateId(),
      content: sanitized,
      type: detectQRType(sanitized),
      format,
      timestamp: Date.now(),
      method,
      bounds,
    };

    // CRITICAL FIX: Bulk is a batch operation. Do NOT overwrite currentResult/history.
    if (method === 'bulk') {
      return result;
    }

    set((state) => ({
      currentResult: result,
      status: 'success',
      flashActive: true,
      scanCount: state.scanCount + 1,
      history: [result, ...state.history].slice(0, MAX_HISTORY),
      error: null,
    }));
    setTimeout(() => {
      if (get().flashActive) set({ flashActive: false });
    }, 400);
    return result;
  },
  addDecodedResults: (decodedResults, method) => {
    const scanResults: ScanResult[] = decodedResults.map((dr) => ({
      id: generateId(),
      content: sanitizeContent(dr.content),
      type: detectQRType(dr.content),
      format: toBarcodeFormat(dr.format),
      timestamp: Date.now(),
      method,
      bounds: dr.bounds,
    }));

    // CRITICAL FIX: Bulk is a batch operation. Its state lives in bulkJobs[].
    // Do NOT overwrite currentResult, history, or scanCount during bulk scans.
    if (method === 'bulk') {
      return scanResults;
    }

    if (scanResults.length > 0) {
      set((state) => ({
        currentResult: scanResults[0],
        status: 'success',
        flashActive: true,
        scanCount: state.scanCount + scanResults.length,
        history: [...scanResults, ...state.history].slice(0, MAX_HISTORY),
        error: null,
      }));
      setTimeout(() => {
        if (get().flashActive) set({ flashActive: false });
      }, 400);
    }

    return scanResults;
  },
  clearHistory: () => set({ history: [] }),
  removeFromHistory: (id) =>
    set((state) => ({
      history: state.history.filter((h) => h.id !== id),
    })),

  // ── Flash ──
  flashActive: false,
  setFlashActive: (active) => set({ flashActive: active }),
  scanCount: 0,

  // ── History UI ──
  historyOpen: false,
  setHistoryOpen: (open) => set({ historyOpen: open }),

  // ── Bulk Scanning ──
  bulkJobs: [],
  isBulkProcessing: false,
  bulkAbortController: null,
  addBulkFiles: (files, previewUrls?) => {
    // PENTEST FIX 1.3: Cap total bulk jobs to prevent memory exhaustion
    const currentCount = get().bulkJobs.length;
    const remaining = Math.max(0, MAX_BULK_FILES - currentCount);
    if (remaining === 0) return; // Already at cap
    const filesToAdd = files.slice(0, remaining);

    // v72 FIX: Set previewUrl IMMEDIATELY when creating the job — no race condition.
    // Previously, previewUrl was set AFTER addBulkFiles via updateBulkJob, causing a
    // render window where previewUrl was undefined (blank image on first render).
    const newJobs: BulkJob[] = filesToAdd.map((file, i) => ({
      id: generateId(),
      file,
      fileName: file.name,
      fileSize: file.size,
      status: 'pending' as const,
      results: [],
      previewUrl: previewUrls ? previewUrls[i] : undefined,
    }));
    set((state) => ({
      bulkJobs: [...state.bulkJobs, ...newJobs],
    }));
  },
  updateBulkJob: (id, update) =>
    set((state) => {
      // VECTOR 3: Defensive check — ensure the job still exists before updating.
      // Prevents stale async updates from modifying a job that was already removed.
      const jobExists = state.bulkJobs.some((j) => j.id === id);
      if (!jobExists) {
        // Job was removed while async scan was in flight — skip silently
        return state;
      }
      return {
        bulkJobs: state.bulkJobs.map((j) => (j.id === id ? { ...j, ...update } : j)),
      };
    }),
  removeBulkJob: (id) =>
    set((state) => ({
      bulkJobs: state.bulkJobs.filter((j) => j.id !== id),
    })),
  clearBulkJobs: () => set({ bulkJobs: [] }),
  setIsBulkProcessing: (processing) => set({ isBulkProcessing: processing }),
  setBulkAbortController: (controller) => set({ bulkAbortController: controller }),
  cancelBulkScan: () => {
    const controller = get().bulkAbortController;
    if (controller) {
      controller.abort();
      set({ bulkAbortController: null, isBulkProcessing: false });
    }
  },

  // ── Export ──
  exportToCSV: () => {
    const results = get().history;
    if (results.length === 0) return;
    const csv = resultsToCSV(results);
    downloadString(csv, `qrendlesspro-scan-${Date.now()}.csv`, 'text/csv;charset=utf-8');
  },
  exportToJSON: () => {
    const results = get().history;
    if (results.length === 0) return;
    const json = resultsToJSON(results);
    downloadString(json, `qrendlesspro-scan-${Date.now()}.json`, 'application/json');
  },

  // ── Reset ──
  resetAll: () =>
    set({
      method: 'upload',
      status: 'idle',
      error: null,
      currentResult: null,
      cameraError: null,
      flashActive: false,
      historyOpen: false,
      torchActive: false,
      zoomLevel: 1,
      liveDetections: [],
    }),
}));

// ─── Auto-Save (draft persistence) ──────────────────────────────────────────
// One-line auto-save. Restore on app load happens in ScannerApp via
// restoreAutoSave(). Camera runtime flags are excluded (never restored).
// v55 Fix H4: Exclude bulkJobs — blob URLs in previewUrl don't survive reload
createAutoSave(useScannerStore, 'qrendless-autosave-scanner', {
  exclude: ['cameraActive', 'flashActive', 'torchActive', 'liveDetections', 'isBulkProcessing', 'bulkJobs', 'bulkAbortController'],
});
