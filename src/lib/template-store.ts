/**
 * QREndless - QR Template Generator Store
 * Central state management for the QR Template Generator tool.
 *
 * Flow: Choose template → Customize → Download
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';
import type { DownloadFormat, ErrorCorrection } from './shared-types';

// ─── Step Type ──────────────────────────────────────────────────────────────

export type TemplateStep = 'choose' | 'customize' | 'download';

// ─── Gradient Type ──────────────────────────────────────────────────────────

export type GradientType = 'linear' | 'radial';

// ─── State Interface ────────────────────────────────────────────────────────

export interface TemplateState {
  // Current step in the flow
  step: TemplateStep;
  setStep: (step: TemplateStep) => void;

  // Selected template ID
  selectedTemplate: string | null;
  setSelectedTemplate: (id: string | null) => void;

  // Content to encode
  inputData: string;
  setInputData: (data: string) => void;

  // Style settings
  dotStyle: string;
  setDotStyle: (style: string) => void;
  finderStyle: string;
  setFinderStyle: (style: string) => void;

  // Colors
  foregroundColor: string;
  setForegroundColor: (color: string) => void;
  backgroundColor: string;
  setBackgroundColor: (color: string) => void;

  // Gradient
  gradientEnabled: boolean;
  setGradientEnabled: (enabled: boolean) => void;
  gradientStartColor: string;
  setGradientStartColor: (color: string) => void;
  gradientEndColor: string;
  setGradientEndColor: (color: string) => void;
  gradientType: GradientType;
  setGradientType: (type: GradientType) => void;

  // QR generation result
  qrDataUrl: string | null;
  setQrDataUrl: (url: string | null) => void;
  qrSvgString: string | null;
  setQrSvgString: (svg: string | null) => void;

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
  step: 'choose' as TemplateStep,
  selectedTemplate: null as string | null,
  inputData: '',
  dotStyle: 'rounded',
  finderStyle: 'squared',
  foregroundColor: '#000000',
  backgroundColor: '#ffffff',
  gradientEnabled: false,
  gradientStartColor: '#000000',
  gradientEndColor: '#4f46e5',
  gradientType: 'linear' as GradientType,
  qrDataUrl: null as string | null,
  qrSvgString: null as string | null,
  downloadFormat: 'png' as DownloadFormat,
  downloadSize: 1536,
  errorCorrectionLevel: 'M' as ErrorCorrection,
  filename: 'qrendlesspro-template-qr',
};

// ─── Store ──────────────────────────────────────────────────────────────────

export const useTemplateStore = create<TemplateState>((set) => ({
  ...initialState,

  setStep: (step) => set({ step }),
  setSelectedTemplate: (id) => set({ selectedTemplate: id }),
  setInputData: (data) => set({ inputData: data }),
  setDotStyle: (style) => set({ dotStyle: style }),
  setFinderStyle: (style) => set({ finderStyle: style }),
  setForegroundColor: (color) => set({ foregroundColor: color }),
  setBackgroundColor: (color) => set({ backgroundColor: color }),
  setGradientEnabled: (enabled) => set({ gradientEnabled: enabled }),
  setGradientStartColor: (color) => set({ gradientStartColor: color }),
  setGradientEndColor: (color) => set({ gradientEndColor: color }),
  setGradientType: (type) => set({ gradientType: type }),
  setQrDataUrl: (url) => set({ qrDataUrl: url }),
  setQrSvgString: (svg) => set({ qrSvgString: svg }),
  setDownloadFormat: (format) => set({ downloadFormat: format }),
  setDownloadSize: (size) => set({ downloadSize: Math.max(0, size) }),
  setErrorCorrectionLevel: (level) => set({ errorCorrectionLevel: level }),
  setFilename: (name) => set({ filename: name }),

  resetAll: () => set(initialState),
}));

// ─── Auto-Save (draft persistence) ──────────────────────────────────────────
createAutoSave(useTemplateStore, 'qrendless-autosave-template', {
  exclude: ['qrDataUrl', 'qrSvgString'],
});
