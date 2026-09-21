/**
 * QREndlessPro — Smart QR Store
 * State management for the OmniQR Smart Engine tool
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';

export interface SmartQrState {
  /** User's raw text input */
  inputText: string;
  /** Whether the QR code has been generated */
  qrGenerated: boolean;
  /** The generated HTML card content (for preview) */
  generatedHtml: string;
  /** The data URI encoded content (for QR encoding) */
  encodedDataUri: string;
  /** Current step */
  step: 'input' | 'preview';

  // Actions
  setInputText: (text: string) => void;
  setQrGenerated: (generated: boolean) => void;
  setGeneratedHtml: (html: string) => void;
  setEncodedDataUri: (uri: string) => void;
  setStep: (step: 'input' | 'preview') => void;
  goBack: () => void;
  reset: () => void;
}

export const useSmartQrStore = create<SmartQrState>((set, get) => ({
  inputText: '',
  qrGenerated: false,
  generatedHtml: '',
  encodedDataUri: '',
  step: 'input',

  setInputText: (text) => set({ inputText: text }),
  setQrGenerated: (generated) => set({ qrGenerated: generated }),
  setGeneratedHtml: (html) => set({ generatedHtml: html }),
  setEncodedDataUri: (uri) => set({ encodedDataUri: uri }),
  setStep: (step) => set({ step }),
  goBack: () => {
    const { step } = get();
    if (step === 'preview') set({ step: 'input', qrGenerated: false });
  },
  reset: () => set({
    inputText: '',
    qrGenerated: false,
    generatedHtml: '',
    encodedDataUri: '',
    step: 'input',
  }),
}));

createAutoSave(useSmartQrStore, 'qrendless-autosave-smartqr');
