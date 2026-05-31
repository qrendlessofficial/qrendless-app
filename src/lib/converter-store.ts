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
 */

import { create } from 'zustand';

// ─── Quality Presets ──────────────────────────────────────────────────────────

export type QualityLevel = 's' | 'm' | 'l' | 'xl' | '4k';

export const QUALITY_PRESETS: Record<QualityLevel, { label: string; shortLabel: string; width: number; description: string; color: string; mmAt300dpi: string }> = {
  s: { label: 'Small', shortLabel: 'S', width: 256, description: '256px', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', mmAt300dpi: '22mm' },
  m: { label: 'Medium', shortLabel: 'M', width: 512, description: '512px', color: 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300', mmAt300dpi: '43mm' },
  l: { label: 'Large', shortLabel: 'L', width: 1024, description: '1024px', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300', mmAt300dpi: '87mm' },
  xl: { label: 'Extra Large', shortLabel: 'XL', width: 2048, description: '2048px', color: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300', mmAt300dpi: '173mm' },
  '4k': { label: '4K Ultra', shortLabel: '4K', width: 4096, description: '4096px', color: 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300', mmAt300dpi: '347mm' },
};

export type OutputFormat = 'png' | 'jpg' | 'webp' | 'png-transparent' | 'svg' | 'pdf' | 'eps';
export type ErrorCorrection = 'L' | 'M' | 'Q' | 'H';
export type EnhancementLevel = 'low' | 'medium' | 'high' | 'ultra';
export type EnhancementType = 'sharpen' | 'upscale' | 'repair' | 'all';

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
  hqDataUrl: string | null; // High-quality PNG output
  hqSvgString: string | null; // High-quality SVG output
  status: 'decoding' | 'converting' | 'done' | 'error';
  error: string | null;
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

// ─── Store ───────────────────────────────────────────────────────────────────

interface ConverterState {
  // Items
  items: ConverterItem[];
  addItem: (item: Omit<ConverterItem, 'id' | 'hqDataUrl' | 'hqSvgString' | 'status' | 'error'>) => string;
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

  // Reset
  resetAll: () => void;
}

const initialState = {
  items: [] as ConverterItem[],
  qualityLevel: 'xl' as QualityLevel,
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
};

export const useConverterStore = create<ConverterState>((set, get) => ({
  ...initialState,

  addItem: (item) => {
    const id = generateId();
    const newItem: ConverterItem = {
      ...item,
      id,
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

  qualityLevel: 'xl',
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

  resetAll: () => set(initialState),
}));
