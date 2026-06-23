/**
 * QRForge PRO - QR Quality Converter Store
 * Upload low-quality QR → decode → re-render at high quality (up to 4K)
 *
 * Features:
 * - Bulk upload support
 * - Quality levels: S(256), M(512), L(1024), XL(2048), 4K(4096)
 * - Output formats: PNG, JPG, WebP, Transparent PNG, SVG, PDF, EPS
 * - Error correction levels: L/M/Q/H
 * - Custom colors (foreground/background)
 * - Before/After comparison
 * - Batch download
 * - Enhancement levels: Low(1x), Medium(2x), High(4x), Ultra(8x)
 * - Enhancement types: Sharpen, Upscale, Repair, All
 * - Enhancement history (last 5)
 * - Chunked processing engine with device auto-detection
 * - Web Worker integration for B&W contrast + Quiet Zone
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';

// ─── Quality Presets ──────────────────────────────────────────────────────────

// 6-level size system matching Bulk QR (S/M/L/XL/2K/4K) for design consistency.
export type QualityLevel = 's' | 'm' | 'l' | 'xl' | '2k' | '4k';

export const QUALITY_PRESETS: Record<QualityLevel, { label: string; shortLabel: string; width: number; description: string; color: string; mmAt300dpi: string }> = {
  s: { label: 'Small', shortLabel: 'S', width: 256, description: '256px', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', mmAt300dpi: '22mm' },
  m: { label: 'Medium', shortLabel: 'M', width: 512, description: '512px', color: 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300', mmAt300dpi: '43mm' },
  l: { label: 'Large', shortLabel: 'L', width: 1024, description: '1024px', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300', mmAt300dpi: '87mm' },
  xl: { label: 'Extra Large', shortLabel: 'XL', width: 1536, description: '1536px', color: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300', mmAt300dpi: '130mm' },
  '2k': { label: '2K Full HD', shortLabel: '2K', width: 2048, description: '2048px', color: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300', mmAt300dpi: '173mm' },
  '4k': { label: '4K Ultra', shortLabel: '4K', width: 3840, description: '3840px', color: 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300', mmAt300dpi: '325mm' },
};

export type OutputFormat = 'png' | 'jpg' | 'webp' | 'png-transparent' | 'svg' | 'pdf' | 'eps';
export type ErrorCorrection = 'L' | 'M' | 'Q' | 'H';
export type EnhancementLevel = 'low' | 'medium' | 'high' | 'ultra';
export type EnhancementType = 'sharpen' | 'upscale' | 'repair' | 'all';
export type DeviceSpeed = 'fast' | 'average' | 'slow';

// ─── Error Correction Info ───────────────────────────────────────────────────

export const ERROR_CORRECTION_INFO: Record<ErrorCorrection, { label: string; percent: string; description: string }> = {
  L: { label: 'L', percent: '~7%', description: 'Low' },
  M: { label: 'M', percent: '~15%', description: 'Medium' },
  Q: { label: 'Q', percent: '~25%', description: 'Quartile' },
  H: { label: 'H', percent: '~30%', description: 'High' },
};

// ─── Enhancement Level Info ──────────────────────────────────────────────────

export const ENHANCEMENT_LEVEL_INFO: Record<EnhancementLevel, { label: string; multiplier: number; description: string }> = {
  low: { label: 'Low', multiplier: 1, description: '1x' },
  medium: { label: 'Medium', multiplier: 2, description: '2x' },
  high: { label: 'High', multiplier: 4, description: '4x' },
  ultra: { label: 'Ultra', multiplier: 8, description: '8x' },
};

// ─── Enhancement Type Info ───────────────────────────────────────────────────

export const ENHANCEMENT_TYPE_INFO: Record<EnhancementType, { label: string; icon: string; description: string }> = {
  sharpen: { label: 'Sharpen', icon: '🔍', description: 'Max resolution' },
  upscale: { label: 'Upscale', icon: '⬆️', description: 'Size boost' },
  repair: { label: 'Repair', icon: '🔧', description: 'High ECC' },
  all: { label: 'All', icon: '⚡', description: 'Full enhance' },
};

// ─── Format Info ─────────────────────────────────────────────────────────────

export const FORMAT_INFO: Record<OutputFormat, { label: string; extension: string; description: string; subtitle: string }> = {
  png: { label: 'PNG', extension: '.png', description: 'Standard raster', subtitle: 'Raster' },
  jpg: { label: 'JPG', extension: '.jpg', description: 'Social & email', subtitle: 'Social' },
  webp: { label: 'WebP', extension: '.webp', description: 'Modern web', subtitle: 'Modern' },
  'png-transparent': { label: 'Trans. PNG', extension: '.png', description: 'Transparent BG', subtitle: 'No BG' },
  svg: { label: 'SVG', extension: '.svg', description: 'Vector', subtitle: 'Vector' },
  pdf: { label: 'PDF', extension: '.pdf', description: 'Print-ready', subtitle: 'Print' },
  eps: { label: 'EPS', extension: '.eps', description: 'Professional print', subtitle: 'Pro' },
};

// ─── Chunk Size by Device Speed ──────────────────────────────────────────────

export const CHUNK_SIZES: Record<DeviceSpeed, number> = {
  fast: 10,
  average: 5,
  slow: 2,
};

// ─── Converter Item ──────────────────────────────────────────────────────────

export interface ConverterItem {
  id: string;
  fileName: string;
  fileSize: number;
  originalDataUrl: string; // Original uploaded image preview
  originalWidth: number;
  originalHeight: number;
  decodedContent: string | null; // Decoded QR data
  decodedType: string;
  moduleCount: number;
  previewDataUrl: string | null; // Lightweight 1024px preview for display (performance)
  hqDataUrl: string | null; // Full-res PNG output for download
  hqSvgString: string | null; // High-quality SVG output
  status: 'decoding' | 'converting' | 'done' | 'error';
  error: string | null;
  quietZoneAdded?: boolean; // Whether quiet zone was injected
}

// ─── Enhance History Item ────────────────────────────────────────────────────

export interface EnhanceHistoryItem {
  fileName: string;
  date: string;
  originalSize: string;
  enhancedSize: string;
  format: string;
}

// ─── ID Generation ───────────────────────────────────────────────────────────

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ─── Device Speed Benchmark ──────────────────────────────────────────────────

export function benchmarkDeviceSpeed(): DeviceSpeed {
  try {
    // Simple benchmark: time a small canvas operation
    const start = performance.now();
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return 'slow';

    // Fill with gradient + pixel manipulation
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, 256, 256);
      const imageData = ctx.getImageData(0, 0, 256, 256);
      const data = imageData.data;
      for (let j = 0; j < data.length; j += 4) {
        data[j] = 255 - data[j];
        data[j + 1] = 255 - data[j + 1];
        data[j + 2] = 255 - data[j + 2];
      }
      ctx.putImageData(imageData, 0, 0);
    }

    const elapsed = performance.now() - start;

    if (elapsed < 20) return 'fast';
    if (elapsed < 60) return 'average';
    return 'slow';
  } catch {
    return 'slow';
  }
}

// ─── Store ───────────────────────────────────────────────────────────────────

export interface ConverterState {
  // Items
  items: ConverterItem[];
  addItem: (item: Omit<ConverterItem, 'id' | 'previewDataUrl' | 'hqDataUrl' | 'hqSvgString' | 'status' | 'error'>) => string;
  updateItem: (id: string, updates: Partial<ConverterItem>) => void;
  removeItem: (id: string) => void;
  clearItems: () => void;

  // Settings
  qualityLevel: QualityLevel;
  setQualityLevel: (level: QualityLevel) => void;
  customSize: number;
  setCustomSize: (size: number) => void;
  useCustomSize: boolean;
  setUseCustomSize: (use: boolean) => void;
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

  // Enhance History
  enhanceHistory: EnhanceHistoryItem[];
  addEnhanceHistory: (item: EnhanceHistoryItem) => void;

  // Stats
  convertCount: number;

  // UI state
  selectedItemId: string | null;
  setSelectedItemId: (id: string | null) => void;
  compareMode: boolean;
  setCompareMode: (mode: boolean) => void;

  // Chunk Engine state
  deviceSpeed: DeviceSpeed;
  setDeviceSpeed: (speed: DeviceSpeed) => void;
  chunkSize: number;
  setChunkSize: (size: number) => void;
  isBulkProcessing: boolean;
  setBulkProcessing: (processing: boolean) => void;
  bulkProgress: number; // 0–100
  setBulkProgress: (progress: number) => void;
  bulkCurrentFile: number; // which file in the batch
  bulkTotalFiles: number; // total files in the batch
  currentChunk: number; // which chunk
  totalChunks: number; // total chunks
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
  qualityLevel: '2k' as QualityLevel,
  customSize: 2048,
  useCustomSize: false,
  outputFormat: 'png' as OutputFormat,
  errorCorrection: 'M' as ErrorCorrection,
  foregroundColor: '#000000',
  backgroundColor: '#ffffff',
  margin: 4,
  filename: 'qrforge-qr-code',
  includeDate: true,
  enhancementLevel: 'high' as EnhancementLevel,
  enhancementType: 'all' as EnhancementType,
  enhanceHistory: [] as EnhanceHistoryItem[],
  convertCount: 0,
  selectedItemId: null as string | null,
  compareMode: false,
  deviceSpeed: 'average' as DeviceSpeed,
  chunkSize: CHUNK_SIZES.average,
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
      hqDataUrl: null,
      hqSvgString: null,
      status: 'decoding',
      error: null,
    };
    set((state) => ({
      items: [...state.items, newItem],
      selectedItemId: id,
    }));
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
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
      selectedItemId: state.selectedItemId === id ? null : state.selectedItemId,
    }));
  },

  clearItems: () => set({ items: [], selectedItemId: null }),

  qualityLevel: '2k',
  setQualityLevel: (level) => set({ qualityLevel: level, useCustomSize: false }),
  customSize: 2048,
  setCustomSize: (size) => set({ customSize: size }),
  useCustomSize: false,
  setUseCustomSize: (use) => set({ useCustomSize: use }),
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
  filename: 'qrforge-qr-code',
  setFilename: (name) => set({ filename: name }),
  includeDate: true,
  setIncludeDate: (include) => set({ includeDate: include }),

  enhancementLevel: 'high',
  setEnhancementLevel: (level) => set({ enhancementLevel: level }),
  enhancementType: 'all',
  setEnhancementType: (type) => set({ enhancementType: type }),

  enhanceHistory: [],
  addEnhanceHistory: (item) => {
    set((state) => {
      const newHistory = [item, ...state.enhanceHistory].slice(0, 5);
      return { enhanceHistory: newHistory };
    });
  },

  convertCount: 0,
  selectedItemId: null,
  setSelectedItemId: (id) => set({ selectedItemId: id }),
  compareMode: false,
  setCompareMode: (mode) => set({ compareMode: mode }),

  // Chunk Engine
  deviceSpeed: 'average',
  setDeviceSpeed: (speed) => set({ deviceSpeed: speed, chunkSize: CHUNK_SIZES[speed] }),
  chunkSize: CHUNK_SIZES.average,
  setChunkSize: (size) => set({ chunkSize: size }),
  isBulkProcessing: false,
  setBulkProcessing: (processing) => set({ isBulkProcessing: processing }),
  bulkProgress: 0,
  setBulkProgress: (progress) => set({ bulkProgress: progress }),
  bulkCurrentFile: 0,
  bulkTotalFiles: 0,
  currentChunk: 0,
  totalChunks: 0,
  setBulkState: (state) => set((prev) => ({ ...prev, ...state })),

  resetAll: () => set(initialState),
}));

// ─── Auto-Save (draft persistence) ──────────────────────────────────────────
// One-line auto-save. Restore on app load happens in QualityConverterApp via
// restoreAutoSave(). The 4 MB size guard skips if items[] (with preview
// dataUrls) is too large.
createAutoSave(useConverterStore, 'qrforge-autosave-enhance', {
  exclude: ['isBulkProcessing'],
});
