/**
 * QREndless - QR Restyle Store
 * Central state management for the QR Restyle tool.
 *
 * Flow: Upload styled QR → Analyze (extract colors/data) → Restyle (new content, same style) → Download
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';
import type { QRContentType } from './barcode-types';
import type { DownloadFormat, ErrorCorrection } from './shared-types';

// ─── Step Type ──────────────────────────────────────────────────────────────

export type RestyleStep = 'upload' | 'analyze' | 'restyle' | 'download';

// ─── Extracted Colors ───────────────────────────────────────────────────────

export interface ExtractedColors {
  foreground: string;
  background: string;
  finderColors?: string[];
}

// ─── State Interface ────────────────────────────────────────────────────────

export interface RestyleState {
  // Current step in the flow
  step: RestyleStep;
  setStep: (step: RestyleStep) => void;

  // Uploaded image (data URL)
  uploadedImage: string | null;
  setUploadedImage: (image: string | null) => void;

  // Extracted colors from the uploaded QR
  extractedColors: ExtractedColors | null;
  setExtractedColors: (colors: ExtractedColors | null) => void;

  // Decoded content from the uploaded QR
  extractedData: string | null;
  setExtractedData: (data: string | null) => void;

  // Content type of extracted data
  extractedType: QRContentType | null;
  setExtractedType: (type: QRContentType | null) => void;

  // New content to encode
  newData: string;
  setNewData: (data: string) => void;

  // Selected QR type for new content
  newType: string;
  setNewType: (type: string) => void;

  // QR generation result
  qrDataUrl: string | null;
  setQrDataUrl: (url: string | null) => void;
  qrSvgString: string | null;
  setQrSvgString: (svg: string | null) => void;

  // Colors for restyled QR
  foregroundColor: string;
  setForegroundColor: (color: string) => void;
  backgroundColor: string;
  setBackgroundColor: (color: string) => void;

  // Download settings
  downloadFormat: DownloadFormat;
  setDownloadFormat: (format: DownloadFormat) => void;
  downloadSize: number;
  setDownloadSize: (size: number) => void;
  errorCorrectionLevel: ErrorCorrection;
  setErrorCorrectionLevel: (level: ErrorCorrection) => void;
  filename: string;
  setFilename: (name: string) => void;

  // Reset
  resetAll: () => void;
}

// ─── Initial State ──────────────────────────────────────────────────────────

const initialState = {
  step: 'upload' as RestyleStep,
  uploadedImage: null as string | null,
  extractedColors: null as ExtractedColors | null,
  extractedData: null as string | null,
  extractedType: null as QRContentType | null,
  newData: '',
  newType: 'text',
  qrDataUrl: null as string | null,
  qrSvgString: null as string | null,
  foregroundColor: '#000000',
  backgroundColor: '#ffffff',
  downloadFormat: 'png' as DownloadFormat,
  downloadSize: 1536,
  errorCorrectionLevel: 'M' as ErrorCorrection,
  filename: 'qrendlesspro-restyle-qr',
};

// ─── Store ──────────────────────────────────────────────────────────────────

export const useRestyleStore = create<RestyleState>((set) => ({
  ...initialState,

  setStep: (step) => set({ step }),
  setUploadedImage: (image) => set({ uploadedImage: image }),
  setExtractedColors: (colors) => set({ extractedColors: colors }),
  setExtractedData: (data) => set({ extractedData: data }),
  setExtractedType: (type) => set({ extractedType: type }),
  setNewData: (data) => set({ newData: data }),
  setNewType: (type) => set({ newType: type }),
  setQrDataUrl: (url) => set({ qrDataUrl: url }),
  setQrSvgString: (svg) => set({ qrSvgString: svg }),
  setForegroundColor: (color) => set({ foregroundColor: color }),
  setBackgroundColor: (color) => set({ backgroundColor: color }),
  setDownloadFormat: (format) => set({ downloadFormat: format }),
  setDownloadSize: (size) => set({ downloadSize: Math.max(0, size) }),
  setErrorCorrectionLevel: (level) => set({ errorCorrectionLevel: level }),
  setFilename: (name) => set({ filename: name }),

  resetAll: () => set(initialState),
}));

// ─── Auto-Save (draft persistence) ──────────────────────────────────────────
createAutoSave(useRestyleStore, 'qrendless-autosave-restyle', {
  exclude: ['uploadedImage', 'qrDataUrl', 'qrSvgString'],
});
