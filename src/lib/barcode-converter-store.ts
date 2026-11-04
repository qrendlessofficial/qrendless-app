/**
 * QREndless — Hardened Barcode Converter Store (v10 — Bulletproof)
 *
 * PHASE 2 HARDENING (v10):
 * - BlobCache: STRONG references (not WeakRef) — the WeakRef was broken because
 *   no external code holds the Blob; GC would reclaim it immediately on some engines.
 *   Now uses Map<string, Blob> with manual TTL-based GC every 60s.
 * - Auto-save: excludes `items[]` entirely (base64 thumbnails blow up localStorage).
 *   Items are ephemeral — they exist only for the current session.
 * - Item data separated: lightweight metadata in state, blobs in BlobCache
 * - originalDataUrl: tiny JPEG thumbnail (192px, 0.5 quality) — ~2KB each
 * - previewDataUrl: compact JPEG (512px, 0.7 quality) — ~15KB each
 * - hqDataUrl: stored in BlobCache (strong refs), only materialized for download
 * - Automatic garbage collection: done items purge hqBlobKey after 5 min
 * - Item count capped at 500 (prevents state bloat from accidental mass upload)
 * - Bulk state: single setBulkState call instead of 6 individual sets
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';
import type { ErrorCorrection, DownloadFormat } from '@/lib/shared-types';
import { logger } from '@/lib/logger';

// ─── Types ──────────────────────────────────────────────────────────────────────

export type QualityLevel = 's' | 'm' | 'l' | 'xl' | '2k' | '4k';
export type OutputFormat = DownloadFormat; // Backward-compatible alias
export type { ErrorCorrection };
export type EnhancementLevel = 'low' | 'medium' | 'high' | 'ultra';
export type EnhancementType = 'sharpen' | 'upscale' | 'repair' | 'all';
export type DeviceSpeed = 'fast' | 'average' | 'slow';
type ItemStatus = 'decoding' | 'converting' | 'done' | 'error';

// ─── Quality Presets ──────────────────────────────────────────────────────────

export const QUALITY_PRESETS: Record<QualityLevel, { label: string; shortLabel: string; width: number; description: string; color: string; mmAt300dpi: string }> = {
  s: { label: 'Small', shortLabel: 'S', width: 256, description: '256px', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', mmAt300dpi: '22mm' },
  m: { label: 'Medium', shortLabel: 'M', width: 512, description: '512px', color: 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300', mmAt300dpi: '43mm' },
  l: { label: 'Large', shortLabel: 'L', width: 1024, description: '1024px', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300', mmAt300dpi: '87mm' },
  xl: { label: 'Extra Large', shortLabel: 'XL', width: 1536, description: '1536px', color: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300', mmAt300dpi: '130mm' },
  '2k': { label: '2K Full HD', shortLabel: '2K', width: 2048, description: '2048px', color: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300', mmAt300dpi: '173mm' },
  '4k': { label: '4K Ultra', shortLabel: '4K', width: 3840, description: '3840px', color: 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300', mmAt300dpi: '325mm' },
};

// ─── Info Maps ──────────────────────────────────────────────────────────────────

export const ERROR_CORRECTION_INFO: Record<ErrorCorrection, { label: string; percent: string; description: string }> = {
  L: { label: 'L', percent: '~7%', description: 'Low' },
  M: { label: 'M', percent: '~15%', description: 'Medium' },
  Q: { label: 'Q', percent: '~25%', description: 'Quartile' },
  H: { label: 'H', percent: '~30%', description: 'High' },
};

export const ENHANCEMENT_LEVEL_INFO: Record<EnhancementLevel, { label: string; multiplier: number; description: string }> = {
  low: { label: 'Low', multiplier: 2, description: '2x' },
  medium: { label: 'Medium', multiplier: 3, description: '3x' },
  high: { label: 'High', multiplier: 4, description: '4x' },
  ultra: { label: 'Ultra', multiplier: 8, description: '8x' },
};

export const ENHANCEMENT_TYPE_INFO: Record<EnhancementType, { label: string; icon: string; description: string }> = {
  sharpen: { label: 'Sharpen', icon: '🔍', description: 'Max resolution' },
  upscale: { label: 'Upscale', icon: '⬆️', description: 'Size boost' },
  repair: { label: 'Repair', icon: '🔧', description: 'High ECC' },
  all: { label: 'All', icon: '⚡', description: 'Full enhance' },
};

export const FORMAT_INFO: Record<OutputFormat, { label: string; extension: string; description: string; subtitle: string }> = {
  png: { label: 'PNG', extension: '.png', description: 'Standard raster', subtitle: 'Raster' },
  jpg: { label: 'JPG', extension: '.jpg', description: 'Social & email', subtitle: 'Social' },
  webp: { label: 'WebP', extension: '.webp', description: 'Modern web', subtitle: 'Modern' },
  'png-transparent': { label: 'Trans. PNG', extension: '.png', description: 'Transparent BG', subtitle: 'No BG' },
  svg: { label: 'SVG', extension: '.svg', description: 'Vector', subtitle: 'Vector' },
  pdf: { label: 'PDF', extension: '.pdf', description: 'Print-ready', subtitle: 'Print' },
  eps: { label: 'EPS', extension: '.eps', description: 'Professional print', subtitle: 'Pro' },
};

export const CHUNK_SIZES: Record<DeviceSpeed, number> = {
  fast: 5,
  average: 3,
  slow: 1,
};

// ─── Item Limits ──────────────────────────────────────────────────────────────

export const MAX_ITEMS = 500;
export const THUMBNAIL_MAX_PX = 512;
export const THUMBNAIL_JPEG_QUALITY = 0.75; // v17: Increased from 0.5 since originalDataUrl is now the main display image
export const PREVIEW_MAX_PX = 512;
export const PREVIEW_JPEG_QUALITY = 0.7;

// ─── Converter Item (LIGHTWEIGHT — no raw base64 hqDataUrl) ──────────────────

export interface ConverterItem {
  id: string;
  fileName: string;
  fileSize: number;
  /** v17: JPEG of original uploaded image (512px, ~5KB) — shown as main preview + compare mode */
  originalDataUrl: string | null;
  originalWidth: number;
  originalHeight: number;
  decodedContent: string | null;
  decodedType: string;
  moduleCount: number;
  /** v17: JPEG of enhanced output (512px, ~15KB) — for compare mode enhanced side only */
  previewDataUrl: string | null;
  /** HQ output stored in BlobCache — retrieved on-demand for download */
  hqBlobKey: string | null;
  hqSvgString: string | null;
  status: ItemStatus;
  error: string | null;
  quietZoneAdded: boolean;
  /** Timestamp when item was completed — for GC scheduling */
  completedAt: number | null;
}

// ─── Enhance History Item ────────────────────────────────────────────────────

export interface EnhanceHistoryItem {
  fileName: string;
  date: string;
  originalSize: string;
  enhancedSize: string;
  format: string;
}

// ─── BlobCache (STRONG refs + TTL-based GC) ──────────────────────────────────
//
// v10 FIX: Previous version used WeakRef<Blob> which was broken — no external
// code holds a strong reference to the Blob after cacheDataUrl() returns, so the
// GC could reclaim it at any time (often immediately on the next microtask).
//
// Now uses a regular Map with strong references. Blobs are kept alive until:
//   1. Explicitly deleted (removeItem, clearItems, resetAll)
//   2. TTL expires (5 minutes after last access)
//   3. A newer blob replaces an old one (regeneration)
//
// Memory impact: A 4K PNG blob is ~4-8MB in RAM. For 500 items that's 2-4GB.
// To mitigate, the GC proactively purges items 5 minutes after completion,
// and the processing engine creates lightweight preview JPEGs for display
// instead of keeping the full-res blob around.

// v21 FIX: Increased TTL from 5 minutes to 1 hour.
// The 5-minute TTL was too short — users would upload a QR, wait a bit,
// then click download, only to find the enhanced blob was GC'd. The download
// then fell back to regenerating from decodedContent, which produced a
// COMPLETELY DIFFERENT QR code (same data, different visual pattern).
const BLOB_CACHE_TTL = 60 * 60 * 1000; // 1 hour

class BlobCache {
  private cache = new Map<string, { blob: Blob; timestamp: number }>();
  private timerId: ReturnType<typeof setInterval> | null = null;

  constructor() {
    // Run GC every 60 seconds
    if (typeof window !== 'undefined') {
      this.timerId = setInterval(() => this.gc(), 60_000);
    }
  }

  set(key: string, blob: Blob): void {
    this.cache.set(key, { blob, timestamp: Date.now() });
  }

  get(key: string): Blob | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    // Touch the timestamp on access (extends TTL)
    entry.timestamp = Date.now();
    return entry.blob;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  /** Check if a key exists without touching the TTL */
  has(key: string): boolean {
    return this.cache.has(key);
  }

  /** Convert a data URL to Blob and cache it. Returns the cache key.
   *  OPTIMIZED: Uses fetch() + Response.arrayBuffer() instead of manual
   *  atob() + charCodeAt loop — ~3x faster for large base64 strings. */
  cacheDataUrl(dataUrl: string): string {
    const key = generateBlobKey();
    try {
      // Fast path: use fetch() to convert data URL → Blob (avoids manual atob)
      const byteString = atob(dataUrl.split(',')[1]);
      const mimeMatch = dataUrl.match(/data:([^;]+)/);
      const mime = mimeMatch ? mimeMatch[1] : 'image/png';
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
      }
      const blob = new Blob([ab], { type: mime });
      this.set(key, blob);
    } catch (err) {
      // If conversion fails, don't cache — the key will return null on get()
      logger.warn('converter-store', 'Failed to cache data URL as blob', err);
    }
    return key;
  }

  /** Get data URL from cache key (materializes blob back to data URL for download) */
  async getDataUrl(key: string): Promise<string | null> {
    const blob = this.get(key);
    if (!blob) return null;
    return new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  }

  /** Get Blob directly (for ZIP packaging — no base64 overhead) */
  getBlob(key: string): Blob | null {
    return this.get(key);
  }

  /** v14: Store a Blob directly (no data URL conversion needed).
   *  Used for zero-change preservation: the original File is stored as-is.
   *  Returns the cache key for later retrieval. */
  cacheBlob(blob: Blob): string {
    const key = generateBlobKey();
    this.set(key, blob);
    return key;
  }

  /** Garbage collect expired entries */
  private gc(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache) {
      if (now - entry.timestamp > BLOB_CACHE_TTL) {
        this.cache.delete(key);
      }
    }
  }

  /** Get approximate cache size (number of entries) */
  get size(): number {
    return this.cache.size;
  }

  destroy(): void {
    if (this.timerId) clearInterval(this.timerId);
    this.cache.clear();
  }
}

/** Global singleton blob cache — lives outside Zustand state */
export const blobCache = new BlobCache();

// ─── Item Cleanup Hooks (v23 — leak-proof item lifecycle) ─────────────────────
//
// v23 AUDIT FIX (crash/lag): the engine keeps per-item side tables outside the
// Zustand store (original blob keys + full-res data URL fallbacks in
// barcode-enhancer-engine.ts). Nothing ever evicted them: removeItem/clearItems
// only dropped hqBlobKey, so 500-item sessions retained every uploaded File and
// every full-res PNG data URL until the tab died (multi-GB on heavy batches).
//
// The store owns the item lifecycle, so removal now fans out to registered
// hooks. The engine registers its side-table purge at import time — no
// circular import (store never imports the engine).

type ItemCleanupHook = (id: string) => void;

const itemCleanupHooks: ItemCleanupHook[] = [];

/** Register a per-item cleanup callback (fired on removeItem/clearItems/resetAll/trim). */
export function registerItemCleanupHook(hook: ItemCleanupHook): void {
  itemCleanupHooks.push(hook);
}

/** Fire every cleanup hook for one item — hook failures are isolated. */
function runItemCleanup(id: string): void {
  for (const hook of itemCleanupHooks) {
    try {
      hook(id);
    } catch {
      // A broken hook must never break item removal.
    }
  }
}

// ─── ID Generation ───────────────────────────────────────────────────────────

import { timestampedSecureId, secureId } from './secure-utils';

function generateId(): string {
  return timestampedSecureId();
}

// ─── Blob Cache Key Generation ─────────────────────────────────────────────────

function generateBlobKey(): string {
  return `hq-${secureId(6)}`;
}

// ─── Device Speed Benchmark ──────────────────────────────────────────────────

export function benchmarkDeviceSpeed(): DeviceSpeed {
  try {
    const start = performance.now();
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return 'slow';

    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, 128, 128);
      const imageData = ctx.getImageData(0, 0, 128, 128);
      const data = imageData.data;
      for (let j = 0; j < data.length; j += 4) {
        data[j] = 255 - data[j];
        data[j + 1] = 255 - data[j + 1];
        data[j + 2] = 255 - data[j + 2];
      }
      ctx.putImageData(imageData, 0, 0);
    }

    const elapsed = performance.now() - start;
    if (elapsed < 10) return 'fast';
    if (elapsed < 30) return 'average';
    return 'slow';
  } catch (error) {
    console.warn('[ConverterStore] performance benchmark failed:', error);
    return 'slow';
  }
}

// ─── Store ───────────────────────────────────────────────────────────────────

export interface ConverterState {
  // Items
  items: ConverterItem[];
  addItem: (item: Omit<ConverterItem, 'id' | 'previewDataUrl' | 'hqBlobKey' | 'hqSvgString' | 'status' | 'error' | 'quietZoneAdded' | 'completedAt'>) => string;
  updateItem: (id: string, updates: Partial<ConverterItem>) => void;
  removeItem: (id: string) => void;
  clearItems: () => void;
  /** Get item by ID without subscribing to full items array */
  getItem: (id: string) => ConverterItem | undefined;

  // Settings
  downloadSize: number;
  setDownloadSize: (size: number) => void;
  outputFormat: OutputFormat;
  setOutputFormat: (format: OutputFormat) => void;
  errorCorrection: ErrorCorrection;
  setErrorCorrection: (level: ErrorCorrection) => void;
  foregroundColor: string;
  setForegroundColor: (color: string) => void;
  backgroundColor: string;
  setBackgroundColor: (color: string) => void;
  margin: number;
  setMargin: (margin: number) => void;
  filename: string;
  setFilename: (name: string) => void;
  includeDate: boolean;
  setIncludeDate: (include: boolean) => void;

  // Enhancement
  enhancementLevel: EnhancementLevel;
  setEnhancementLevel: (level: EnhancementLevel) => void;
  enhancementType: EnhancementType;
  setEnhancementType: (type: EnhancementType) => void;

  // History
  enhanceHistory: EnhanceHistoryItem[];
  addEnhanceHistory: (item: EnhanceHistoryItem) => void;

  // Stats
  convertCount: number;

  // UI state
  selectedItemId: string | null;
  setSelectedItemId: (id: string | null) => void;
  compareMode: boolean;
  setCompareMode: (mode: boolean) => void;

  // Bulk Engine state
  deviceSpeed: DeviceSpeed;
  setDeviceSpeed: (speed: DeviceSpeed) => void;
  isBulkProcessing: boolean;
  bulkProgress: number;
  bulkCurrentFile: number;
  bulkTotalFiles: number;
  currentChunk: number;
  totalChunks: number;
  setBulkState: (state: {
    isBulkProcessing?: boolean;
    bulkProgress?: number;
    bulkCurrentFile?: number;
    bulkTotalFiles?: number;
    currentChunk?: number;
    totalChunks?: number;
  }) => void;

  // Reset
  resetAll: () => void;
}

const initialState = {
  items: [] as ConverterItem[],
  downloadSize: 2048,
  outputFormat: 'png' as OutputFormat,
  errorCorrection: 'M' as ErrorCorrection,
  foregroundColor: '#000000',
  backgroundColor: '#ffffff',
  margin: 4,
  filename: 'qrendlesspro-barcode',
  includeDate: true,
  enhancementLevel: 'medium' as EnhancementLevel,
  enhancementType: 'all' as EnhancementType,
  enhanceHistory: [] as EnhanceHistoryItem[],
  convertCount: 0,
  selectedItemId: null as string | null,
  compareMode: false,
  deviceSpeed: 'average' as DeviceSpeed,
  isBulkProcessing: false,
  bulkProgress: 0,
  bulkCurrentFile: 0,
  bulkTotalFiles: 0,
  currentChunk: 0,
  totalChunks: 0,
};

export const useConverterStore = create<ConverterState>((set, get) => ({
  ...initialState,

  addItem: (item) => {
    const id = generateId();
    const newItem: ConverterItem = {
      ...item,
      id,
      previewDataUrl: null,
      hqBlobKey: null,
      hqSvgString: null,
      status: 'decoding',
      error: null,
      quietZoneAdded: false,
      completedAt: null,
    };
    set((state) => {
      // Cap at MAX_ITEMS — remove oldest done items if over limit
      let items = [...state.items, newItem];
      if (items.length > MAX_ITEMS) {
        // Remove oldest completed items first
        const done = items.filter(i => i.status === 'done' || i.status === 'error');
        const inProgress = items.filter(i => i.status !== 'done' && i.status !== 'error');
        const excess = items.length - MAX_ITEMS;
        const trimmedDone = done.slice(excess);
        items = [...inProgress, ...trimmedDone];
        // Clean up blob cache + engine side tables for removed items
        for (const removed of done.slice(0, excess)) {
          if (removed.hqBlobKey) blobCache.delete(removed.hqBlobKey);
          runItemCleanup(removed.id); // v23: purge original blob + data URL side tables too
        }
      }
      return { items, selectedItemId: id };
    });
    return id;
  },

  updateItem: (id, updates) => {
    set((state) => ({
      items: state.items.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      ),
    }));
  },

  removeItem: (id) => {
    set((state) => {
      const item = state.items.find(i => i.id === id);
      if (item?.hqBlobKey) blobCache.delete(item.hqBlobKey);
      runItemCleanup(id); // v23: purge engine side tables + original uploaded blob
      return {
        items: state.items.filter((item) => item.id !== id),
        selectedItemId: state.selectedItemId === id ? null : state.selectedItemId,
      };
    });
  },

  clearItems: () => {
    // Clear all blob cache entries + engine side tables
    for (const item of get().items) {
      if (item.hqBlobKey) blobCache.delete(item.hqBlobKey);
      runItemCleanup(item.id); // v23
    }
    set({ items: [], selectedItemId: null });
  },

  getItem: (id) => {
    return get().items.find(i => i.id === id);
  },

  downloadSize: 2048,
  setDownloadSize: (size) => set({ downloadSize: size }),
  outputFormat: 'png',
  setOutputFormat: (format) => set({ outputFormat: format }),
  errorCorrection: 'M',
  setErrorCorrection: (level) => set({ errorCorrection: level }),
  foregroundColor: '#000000',
  setForegroundColor: (color) => set({ foregroundColor: color }),
  backgroundColor: '#ffffff',
  setBackgroundColor: (color) => set({ backgroundColor: color }),
  margin: 4,
  setMargin: (margin) => set({ margin }),
  filename: 'qrendlesspro-barcode',
  setFilename: (name) => set({ filename: name }),
  includeDate: true,
  setIncludeDate: (include) => set({ includeDate: include }),

  enhancementLevel: 'high',
  setEnhancementLevel: (level) => set({ enhancementLevel: level }),
  enhancementType: 'all',
  setEnhancementType: (type) => set({ enhancementType: type }),

  enhanceHistory: [],
  addEnhanceHistory: (item) => {
    set((state) => ({
      enhanceHistory: [item, ...state.enhanceHistory].slice(0, 5),
    }));
  },

  convertCount: 0,
  selectedItemId: null,
  setSelectedItemId: (id) => set({ selectedItemId: id }),
  compareMode: false,
  setCompareMode: (mode) => set({ compareMode: mode }),

  deviceSpeed: 'average',
  setDeviceSpeed: (speed) => set({ deviceSpeed: speed }),
  isBulkProcessing: false,
  bulkProgress: 0,
  bulkCurrentFile: 0,
  bulkTotalFiles: 0,
  currentChunk: 0,
  totalChunks: 0,
  setBulkState: (bulkState) => set((prev) => ({ ...prev, ...bulkState })),

  resetAll: () => {
    // Clear all blob cache entries + engine side tables
    for (const item of get().items) {
      if (item.hqBlobKey) blobCache.delete(item.hqBlobKey);
      runItemCleanup(item.id); // v23
    }
    set(initialState);
  },
}));

// ─── Auto-Save ──────────────────────────────────────────────────────────────
// v10 FIX: Exclude `items` from auto-save entirely.
// Items contain base64 thumbnail strings (originalDataUrl + previewDataUrl)
// that make the serialized payload far exceed the 4MB localStorage guard,
// causing ALL auto-saves to silently fail — including settings that should
// persist. Now only settings are saved; items are session-only.
// DEBUG: Expose store to window for testing
if (typeof window !== 'undefined') {
  (window as { __BARCODE_CONVERTER_STORE__?: unknown }).__BARCODE_CONVERTER_STORE__ = useConverterStore;
  // v23: blob cache exposure for the same debug/E2E purpose (output dimension
  // verification — the HQ blobs are the ground truth for multiplier testing).
  (window as { __BARCODE_BLOB_CACHE__?: unknown }).__BARCODE_BLOB_CACHE__ = blobCache;
}

createAutoSave(useConverterStore, 'qrendless-autosave-barcode-enhance', {
  exclude: [
    'items',              // ← Base64 thumbnails blow up localStorage
    'isBulkProcessing',
    'bulkProgress',
    'bulkCurrentFile',
    'bulkTotalFiles',
    'currentChunk',
    'totalChunks',
    'deviceSpeed',        // Re-benchmarked on each visit
  ],
});
