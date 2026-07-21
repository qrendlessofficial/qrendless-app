/**
 * QREndless — QR Password Protect Store
 * 
 * Zustand store managing all state for the QR Password Protect tool.
 * Handles single/bulk encryption, decryption, password generation,
 * QR preview, and download operations.
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';
import type { DownloadFormat, ErrorCorrection } from '@/lib/shared-types';

// ─── Types ─────────────────────────────────────────────────────────────────────

export type ProtectTab = 'encrypt' | 'bulk';

export type ExportFormat = DownloadFormat; // Backward-compatible alias
export type { DownloadFormat };

export interface QRCustomization {
  size: number;           // pixel size (256-4096)
  errorCorrection: ErrorCorrection;
  fgColor: string;        // foreground hex
  bgColor: string;        // background hex or 'transparent'
  margin: number;         // quiet zone modules
}

export interface BulkItem {
  id: string;
  data: string;           // plaintext to encrypt
  password: string;       // encryption password
  label: string;          // display label/filename
  status: 'pending' | 'encrypting' | 'done' | 'error';
  encryptedPayload?: string;
  error?: string;
}

export interface ProtectState {
  // Active tab
  activeTab: ProtectTab;
  setActiveTab: (tab: ProtectTab) => void;

  // Encrypt mode
  plaintext: string;
  setPlaintext: (text: string) => void;
  encryptPassword: string;
  setEncryptPassword: (pw: string) => void;
  encryptedPayload: string | null;
  setEncryptedPayload: (payload: string | null) => void;
  isEncrypting: boolean;
  setIsEncrypting: (v: boolean) => void;
  encryptError: string | null;
  setEncryptError: (err: string | null) => void;
  /** True when user has decoded a QR from image upload (triggers setup layout) */
  decodedFromUpload: boolean;
  setDecodedFromUpload: (v: boolean) => void;
  /** Blob URL preview of the uploaded QR image */
  uploadedPreviewUrl: string | null;
  setUploadedPreviewUrl: (url: string | null) => void;
  /** Filename of the uploaded QR image */
  uploadedFileName: string | null;
  setUploadedFileName: (name: string | null) => void;
  /** True when user has decoded bulk QRs from upload (triggers bulk setup layout) */
  bulkSetupFromUpload: boolean;
  setBulkSetupFromUpload: (v: boolean) => void;

  // QR customization
  qrCustomization: QRCustomization;
  setQRCustomization: (opts: Partial<QRCustomization>) => void;

  // QR preview
  previewDataUrl: string | null;
  setPreviewDataUrl: (url: string | null) => void;
  isGeneratingPreview: boolean;
  setIsGeneratingPreview: (v: boolean) => void;

  // Decrypt mode
  decryptInput: string;
  setDecryptInput: (input: string) => void;
  decryptPassword: string;
  setDecryptPassword: (pw: string) => void;
  decryptedText: string | null;
  setDecryptedText: (text: string | null) => void;
  isDecrypting: boolean;
  setIsDecrypting: (v: boolean) => void;
  decryptError: string | null;
  setDecryptError: (err: string | null) => void;

  // Password generator
  generatedPassword: string;
  setGeneratedPassword: (pw: string) => void;
  pwLength: number;
  setPwLength: (len: number) => void;
  pwCharsets: Record<string, boolean>;
  setPwCharsets: (cs: Record<string, boolean>) => void;

  // Bulk mode
  bulkItems: BulkItem[];
  setBulkItems: (items: BulkItem[]) => void;
  addBulkItem: (item: BulkItem) => void;
  removeBulkItem: (id: string) => void;
  updateBulkItem: (id: string, updates: Partial<BulkItem>) => void;
  bulkPassword: string;
  setBulkPassword: (pw: string) => void;
  useSamePassword: boolean;
  setUseSamePassword: (v: boolean) => void;
  isBulkProcessing: boolean;
  setIsBulkProcessing: (v: boolean) => void;
  bulkProgress: number;
  setBulkProgress: (n: number) => void;

  // Download
  downloadFormat: ExportFormat;
  setDownloadFormat: (f: ExportFormat) => void;
  isDownloading: boolean;
  setIsDownloading: (v: boolean) => void;

  // History
  encryptHistory: EncryptHistoryEntry[];
  addEncryptHistory: (entry: EncryptHistoryEntry) => void;
  clearHistory: () => void;

  // Reset
  resetEncrypt: () => void;
  resetDecrypt: () => void;
  resetBulk: () => void;
  resetAll: () => void;
}

export interface EncryptHistoryEntry {
  id: string;
  timestamp: number;
  dataLength: number;
  hasPassword: boolean;
  format: ExportFormat;
}

// ─── Defaults ──────────────────────────────────────────────────────────────────

const defaultQRCustomization: QRCustomization = {
  size: 1024,
  errorCorrection: 'M',
  fgColor: '#000000',
  bgColor: '#ffffff',
  margin: 4,
};

// ─── Initial State ───────────────────────────────────────────────────────────

const initialProtectState = {
  activeTab: 'encrypt' as ProtectTab,
  plaintext: '',
  encryptPassword: '',
  encryptedPayload: null as string | null,
  isEncrypting: false,
  encryptError: null as string | null,
  decodedFromUpload: false,
  uploadedPreviewUrl: null as string | null,
  uploadedFileName: null as string | null,
  bulkSetupFromUpload: false,
  previewDataUrl: null as string | null,
  isGeneratingPreview: false,
  qrCustomization: defaultQRCustomization,
  decryptInput: '',
  decryptPassword: '',
  decryptedText: null as string | null,
  isDecrypting: false,
  decryptError: null as string | null,
  generatedPassword: '',
  pwLength: 16,
  pwCharsets: { lowercase: true, uppercase: true, numbers: true, symbols: true } as Record<string, boolean>,
  bulkItems: [] as BulkItem[],
  bulkPassword: '',
  useSamePassword: true,
  isBulkProcessing: false,
  bulkProgress: 0,
  downloadFormat: 'png' as ExportFormat,
  isDownloading: false,
  encryptHistory: [] as EncryptHistoryEntry[],
};

// ─── Store ─────────────────────────────────────────────────────────────────────

export const useProtectStore = create<ProtectState>((set) => ({
  ...initialProtectState,

  // Active tab
  setActiveTab: (tab) => set({ activeTab: tab }),

  // Encrypt mode
  setPlaintext: (text) => set({ plaintext: text, encryptError: null }),
  setEncryptPassword: (pw) => set({ encryptPassword: pw, encryptError: null }),
  setEncryptedPayload: (payload) => set({ encryptedPayload: payload }),
  setIsEncrypting: (v) => set({ isEncrypting: v }),
  setEncryptError: (err) => set({ encryptError: err }),
  setDecodedFromUpload: (v) => set({ decodedFromUpload: v }),
  setUploadedPreviewUrl: (url) => set({ uploadedPreviewUrl: url }),
  setUploadedFileName: (name) => set({ uploadedFileName: name }),
  setBulkSetupFromUpload: (v) => set({ bulkSetupFromUpload: v }),

  // QR customization
  setQRCustomization: (opts) =>
    set((s) => ({ qrCustomization: { ...s.qrCustomization, ...opts } })),

  // QR preview
  setPreviewDataUrl: (url) => set({ previewDataUrl: url }),
  setIsGeneratingPreview: (v) => set({ isGeneratingPreview: v }),

  // Decrypt mode
  setDecryptInput: (input) => set({ decryptInput: input, decryptError: null }),
  setDecryptPassword: (pw) => set({ decryptPassword: pw, decryptError: null }),
  setDecryptedText: (text) => set({ decryptedText: text }),
  setIsDecrypting: (v) => set({ isDecrypting: v }),
  setDecryptError: (err) => set({ decryptError: err }),

  // Password generator
  setGeneratedPassword: (pw) => set({ generatedPassword: pw }),
  setPwLength: (len) => set({ pwLength: len }),
  setPwCharsets: (cs) => set({ pwCharsets: cs }),

  // Bulk mode
  setBulkItems: (items) => set({ bulkItems: items }),
  addBulkItem: (item) => set((s) => ({ bulkItems: [...s.bulkItems, item] })),
  removeBulkItem: (id) => set((s) => ({ bulkItems: s.bulkItems.filter((i) => i.id !== id) })),
  updateBulkItem: (id, updates) =>
    set((s) => ({
      bulkItems: s.bulkItems.map((i) => (i.id === id ? { ...i, ...updates } : i)),
    })),
  setBulkPassword: (pw) => set({ bulkPassword: pw }),
  setUseSamePassword: (v) => set({ useSamePassword: v }),
  setIsBulkProcessing: (v) => set({ isBulkProcessing: v }),
  setBulkProgress: (n) => set({ bulkProgress: n }),

  // Download
  setDownloadFormat: (f) => set({ downloadFormat: f }),
  setIsDownloading: (v) => set({ isDownloading: v }),

  // History
  addEncryptHistory: (entry) =>
    set((s) => ({ encryptHistory: [entry, ...s.encryptHistory].slice(0, 50) })),
  clearHistory: () => set({ encryptHistory: [] }),

  // Reset
  resetEncrypt: () =>
    set({
      plaintext: '',
      encryptPassword: '',
      encryptedPayload: null,
      isEncrypting: false,
      encryptError: null,
      previewDataUrl: null,
      decodedFromUpload: false,
      uploadedPreviewUrl: null,
      uploadedFileName: null,
      bulkSetupFromUpload: false,
    }),
  resetDecrypt: () =>
    set({
      decryptInput: '',
      decryptPassword: '',
      decryptedText: null,
      isDecrypting: false,
      decryptError: null,
    }),
  resetBulk: () =>
    set({
      bulkItems: [],
      bulkPassword: '',
      isBulkProcessing: false,
      bulkProgress: 0,
    }),
  resetAll: () => set(initialProtectState),
}));

// ─── Auto-Save (draft persistence) ──────────────────────────────────────────
// One-line auto-save. Restore on app load happens in QRProtectApp via
// restoreAutoSave(). Transient operation flags and security-sensitive fields
// (encryptPassword, previewDataUrl) are excluded from localStorage.
createAutoSave(useProtectStore, 'qrendless-autosave-protect', {
  exclude: ['isEncrypting', 'isDecrypting', 'isDownloading', 'isGeneratingPreview', 'isBulkProcessing', 'encryptPassword', 'previewDataUrl', 'uploadedPreviewUrl', 'bulkSetupFromUpload'],
});
