/**
 * QREndless - QR Password Protect Store
 * Central state management for the QR Password Protect tool.
 *
 * Flow: Input data → Set password → Encrypt → Choose format → Download
 * AES-256-GCM encryption, PBKDF2 key derivation, 100% client-side.
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';
import type { ErrorCorrection } from './shared-types';

// ─── Export Format Type ─────────────────────────────────────────────────────

export type ExportFormat = 'png' | 'jpg' | 'webp' | 'png-transparent' | 'svg' | 'pdf' | 'eps';

// ─── QR Customization (nested object for generation options) ────────────────

export interface QRCustomization {
  errorCorrection: ErrorCorrection;
  size: number;
  margin: number;
  fgColor: string;
  bgColor: string;
}

// ─── Password Charset Settings ──────────────────────────────────────────────

export interface PwCharsets {
  lowercase: boolean;
  uppercase: boolean;
  numbers: boolean;
  symbols: boolean;
}

// ─── State Interface ────────────────────────────────────────────────────────

export interface ProtectState {
  // Plaintext to encrypt
  plaintext: string;
  setPlaintext: (text: string) => void;

  // Encryption password
  encryptPassword: string;
  setEncryptPassword: (pw: string) => void;

  // Generated password (populated by password generator)
  generatedPassword: string;
  setGeneratedPassword: (pw: string) => void;

  // Encrypted result (base64-encoded ciphertext)
  encryptedPayload: string | null;
  setEncryptedPayload: (payload: string | null) => void;

  // Encryption state
  isEncrypting: boolean;
  setIsEncrypting: (encrypting: boolean) => void;

  // Encryption error
  encryptError: string | null;
  setEncryptError: (error: string | null) => void;

  // QR customization (nested object)
  qrCustomization: QRCustomization;
  setQrCustomization: (customization: QRCustomization) => void;

  // Download format
  downloadFormat: ExportFormat;
  setDownloadFormat: (format: ExportFormat) => void;

  // Download state
  isDownloading: boolean;
  setIsDownloading: (downloading: boolean) => void;

  // Preview data URL (generated QR image for display)
  previewDataUrl: string | null;
  setPreviewDataUrl: (url: string | null) => void;

  // Preview generation state
  isGeneratingPreview: boolean;
  setIsGeneratingPreview: (generating: boolean) => void;

  // Password generator settings
  pwLength: number;
  setPwLength: (length: number) => void;
  pwCharsets: PwCharsets;
  setPwCharsets: (charsets: PwCharsets) => void;

  // Reset
  resetAll: () => void;
}

// ─── Initial State ──────────────────────────────────────────────────────────

const initialState = {
  plaintext: '',
  encryptPassword: '',
  generatedPassword: '',
  encryptedPayload: null as string | null,
  isEncrypting: false,
  encryptError: null as string | null,
  qrCustomization: {
    errorCorrection: 'M' as ErrorCorrection,
    size: 512,
    margin: 4,
    fgColor: '#000000',
    bgColor: '#ffffff',
  } as QRCustomization,
  downloadFormat: 'png' as ExportFormat,
  isDownloading: false,
  previewDataUrl: null as string | null,
  isGeneratingPreview: false,
  pwLength: 16,
  pwCharsets: {
    lowercase: true,
    uppercase: true,
    numbers: true,
    symbols: false,
  } as PwCharsets,
};

// ─── Store ──────────────────────────────────────────────────────────────────

export const useProtectStore = create<ProtectState>((set) => ({
  ...initialState,

  setPlaintext: (text) => set({ plaintext: text }),
  setEncryptPassword: (pw) => set({ encryptPassword: pw }),
  setGeneratedPassword: (pw) => set({ generatedPassword: pw, encryptPassword: pw }),
  setEncryptedPayload: (payload) => set({ encryptedPayload: payload }),
  setIsEncrypting: (encrypting) => set({ isEncrypting: encrypting }),
  setEncryptError: (error) => set({ encryptError: error }),
  setQrCustomization: (customization) => set({ qrCustomization: customization }),
  setDownloadFormat: (format) => set({ downloadFormat: format }),
  setIsDownloading: (downloading) => set({ isDownloading: downloading }),
  setPreviewDataUrl: (url) => set({ previewDataUrl: url }),
  setIsGeneratingPreview: (generating) => set({ isGeneratingPreview: generating }),
  setPwLength: (length) => set({ pwLength: length }),
  setPwCharsets: (charsets) => set({ pwCharsets: charsets }),

  resetAll: () => set(initialState),
}));

// ─── Auto-Save (draft persistence) ──────────────────────────────────────────
createAutoSave(useProtectStore, 'qrendless-autosave-protect', {
  exclude: [
    'encryptedPayload',
    'previewDataUrl',
    'isEncrypting',
    'isDownloading',
    'isGeneratingPreview',
    'encryptError',
  ],
});
