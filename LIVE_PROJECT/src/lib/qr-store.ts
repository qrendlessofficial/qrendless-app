/**
 * QREndless - Single QR Store
 * Central state management for the Single QR creation tool
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';
import { getTypeById } from '@/lib/qr-types';
import type { AppStep, ErrorCorrection as ErrorCorrectionType, DownloadFormat } from '@/lib/shared-types';

// Re-export for backward compatibility — other files may import AppStep from this store
export type { AppStep };

interface QRState {
  // Current step in the flow
  step: AppStep;
  setStep: (step: AppStep) => void;

  // Selected category
  selectedCategoryId: number | null;
  setSelectedCategory: (id: number | null) => void;

  // Selected QR type
  selectedTypeId: number | null;
  setSelectedType: (id: number | null) => void;

  // Form data
  formData: Record<string, string>;
  setFormData: (data: Record<string, string>) => void;
  resetFormData: () => void;
  updateFormField: (name: string, value: string) => void;

  // QR generation result
  qrDataUrl: string | null;
  qrSvgString: string | null;
  qrGenerated: boolean;
  qrGenerating: boolean;
  qrGenerationTime: number | null;
  qrVersion: number | null;
  qrModuleCount: number | null;
  qrDataLength: number | null;
  setQRGenerating: (generating: boolean) => void;
  setQRResult: (result: {
    dataUrl: string;
    svgString: string;
    generated: boolean;
    generationTime: number;
    version: number;
    moduleCount: number;
    dataLength: number;
  }) => void;
  clearQRResult: () => void;

  // Download settings
  downloadFormat: DownloadFormat;
  setDownloadFormat: (format: DownloadFormat) => void;
  downloadSize: number;
  setDownloadSize: (size: number) => void;
  errorCorrectionLevel: ErrorCorrectionType;
  setErrorCorrectionLevel: (level: ErrorCorrectionType) => void;
  filename: string;
  setFilename: (name: string) => void;
  includeDate: boolean;
  setIncludeDate: (include: boolean) => void;

  // Category grid view (creation hub)
  showCategoryGrid: boolean;
  setShowCategoryGrid: (show: boolean) => void;

  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // Encoded QR content string
  encodedContent: string;
  setEncodedContent: (content: string) => void;

  // QR Colors
  foregroundColor: string;
  setForegroundColor: (color: string) => void;
  backgroundColor: string;
  setBackgroundColor: (color: string) => void;

  // Size editor mode (shared between DownloadPanel & QRPreview)
  showSizeEditor: boolean;
  setShowSizeEditor: (show: boolean) => void;

  // Logo overlay
  logoDataUrl: string | null;
  setLogoDataUrl: (url: string | null) => void;
  logoSize: number; // percentage of QR (10-35)
  setLogoSize: (size: number) => void;
  logoPadding: number; // white section padding as % of logo size (5-50)
  setLogoPadding: (padding: number) => void;
  logoBgColor: string; // background color behind logo (default white)
  setLogoBgColor: (color: string) => void;

  // Reset
  resetAll: () => void;
  goBack: () => void;
}

const initialState = {
  step: 'choose-type' as AppStep,
  selectedCategoryId: null as number | null,
  selectedTypeId: null as number | null,
  formData: {} as Record<string, string>,
  qrDataUrl: null as string | null,
  qrSvgString: null as string | null,
  qrGenerated: false,
  qrGenerating: false,
  qrGenerationTime: null as number | null,
  qrVersion: null as number | null,
  qrModuleCount: null as number | null,
  qrDataLength: null as number | null,
  downloadFormat: 'png' as const,
  downloadSize: 1536, // Default XL size — best clarity for QR scanning
  errorCorrectionLevel: 'M' as const,
  filename: 'qrendlesspro-qr-code',
  includeDate: false,
  searchQuery: '',
  showCategoryGrid: true,
  encodedContent: '',
  foregroundColor: '#000000',
  backgroundColor: '#ffffff',
  showSizeEditor: false,
  logoDataUrl: null as string | null,
  logoSize: 20,
  logoPadding: 15,
  logoBgColor: '#ffffff',
};

export const useQRStore = create<QRState>((set, get) => ({
  ...initialState,

  setStep: (step) => set({ step }),

  setSelectedCategory: (id) => set({
    selectedCategoryId: id,
    selectedTypeId: null,
    showCategoryGrid: false,
  }),

  setSelectedType: (id) => {
    const typeData = id ? getTypeById(id) : null;
    set({
      selectedTypeId: id,
      selectedCategoryId: typeData ? typeData.categoryId : null,
      formData: {},
      qrGenerated: false,
      qrDataUrl: null,
      qrSvgString: null,
      encodedContent: '',
      showCategoryGrid: false,
    });
  },

  setFormData: (data) => set((state) => ({ formData: { ...state.formData, ...data } })),
  resetFormData: () => set({ formData: {} }),
  updateFormField: (name, value) => set((state) => ({
    formData: { ...state.formData, [name]: value },
 })),

  setQRGenerating: (generating) => set({ qrGenerating: generating }),

  setQRResult: (result) => set({
    qrDataUrl: result.dataUrl,
    qrSvgString: result.svgString,
    qrGenerated: result.generated,
    qrGenerating: false,
    qrGenerationTime: result.generationTime,
    qrVersion: result.version,
    qrModuleCount: result.moduleCount,
    qrDataLength: result.dataLength,
  }),

  clearQRResult: () => set({
    qrDataUrl: null,
    qrSvgString: null,
    qrGenerated: false,
    qrGenerating: false,
    qrGenerationTime: null,
    qrVersion: null,
    qrModuleCount: null,
    qrDataLength: null,
    // NOTE: We intentionally do NOT clear encodedContent or formData here.
    // Clearing encodedContent causes DynamicForm to re-render and the preview
    // to flicker/disappear erratically. Only visual outputs are cleared.
  }),

  setDownloadFormat: (format) => set({ downloadFormat: format }),
  setDownloadSize: (size) => set({ downloadSize: Math.max(0, size) }),
  setErrorCorrectionLevel: (level) => set({ errorCorrectionLevel: level }),
  setFilename: (name) => set({ filename: name }),
  setIncludeDate: (include) => set({ includeDate: include }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setShowCategoryGrid: (show) => set({ showCategoryGrid: show }),
  setEncodedContent: (content) => set({ encodedContent: content }),
  setForegroundColor: (color) => set({ foregroundColor: color }),
  setBackgroundColor: (color) => set({ backgroundColor: color }),
  setShowSizeEditor: (show) => set({ showSizeEditor: show }),
  setLogoDataUrl: (url) => set({ logoDataUrl: url }),
  setLogoSize: (size) => set({ logoSize: size }),
  setLogoPadding: (padding) => set({ logoPadding: padding }),
  setLogoBgColor: (color) => set({ logoBgColor: color }),

  resetAll: () => set({ ...initialState, showCategoryGrid: false }),

  goBack: () => {
    const { step, selectedTypeId, selectedCategoryId } = get();
    if (step === 'download') {
      set({ step: 'enter-data' });
    } else if (step === 'enter-data') {
      set({ step: 'choose-type', selectedTypeId: null, formData: {}, qrGenerated: false, qrDataUrl: null, qrSvgString: null, encodedContent: '', searchQuery: '' });
    } else if (step === 'choose-type' && selectedCategoryId) {
      set({ selectedCategoryId: null });
    } else if (step === 'choose-type') {
      // If showCategoryGrid is already false and no category selected,
      // set it to true so the grid becomes visible (better UX than doing nothing)
      const { showCategoryGrid } = get();
      if (!showCategoryGrid) {
        set({ showCategoryGrid: true });
      }
    }
  },
}));

// ─── Auto-Save (draft persistence) ──────────────────────────────────────────
// One-line auto-save: subscribes to the store, debounces 500ms, saves the
// serializable state to localStorage. Silent fail on quota/size. Restore on
// app load happens in QREndlessApp via restoreAutoSave(). Future tools get the
// same by adding this ONE line after their store definition.
createAutoSave(useQRStore, 'qrendless-autosave-qr', {
  exclude: ['qrGenerating', 'qrDataUrl', 'qrSvgString'],
});
