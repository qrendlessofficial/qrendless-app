/**
 * QRForge PRO — QR Password Protect Store
 * 
 * Zustand store managing all state for the QR Password Protect tool.
 * Handles single/bulk encryption, decryption, password generation,
 * QR preview, and download operations.
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';

// ─── Types ─────────────────────────────────────────────────────────────────────

export type ProtectTab = 'encrypt' | 'decrypt' | 'password' | 'bulk';

export type ExportFormat = 'png' | 'svg' | 'pdf' | 'jpg' | 'webp' | 'eps';

export interface QRCustomization {
  size: number;           // pixel size (256-4096)
  errorCorrection: 'L' | 'M' | 'Q' | 'H';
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

// ─── Store ─────────────────────────────────────────────────────────────────────

export const useProtectStore = create<ProtectState>((set) => ({
  // Active tab
  activeTab: 'encrypt',
  setActiveTab: (tab) => set({ activeTab: tab }),

  // Encrypt mode
  plaintext: '',
  setPlaintext: (text) => set({ plaintext: text, encryptError: null }),
  encryptPassword: '',
  setEncryptPassword: (pw) => set({ encryptPassword: pw, encryptError: null }),
  encryptedPayload: null,
  setEncryptedPayload: (payload) => set({ encryptedPayload: payload }),
  isEncrypting: false,
  setIsEncrypting: (v) => set({ isEncrypting: v }),
  encryptError: null,
  setEncryptError: (err) => set({ encryptError: err }),

  // QR customization
  qrCustomization: defaultQRCustomization,
  setQRCustomization: (opts) =>
    set((s) => ({ qrCustomization: { ...s.qrCustomization, ...opts } })),

  // QR preview
  previewDataUrl: null,
  setPreviewDataUrl: (url) => set({ previewDataUrl: url }),
  isGeneratingPreview: false,
  setIsGeneratingPreview: (v) => set({ isGeneratingPreview: v }),

  // Decrypt mode
  decryptInput: '',
  setDecryptInput: (input) => set({ decryptInput: input, decryptError: null }),
  decryptPassword: '',
  setDecryptPassword: (pw) => set({ decryptPassword: pw, decryptError: null }),
  decryptedText: null,
  setDecryptedText: (text) => set({ decryptedText: text }),
  isDecrypting: false,
  setIsDecrypting: (v) => set({ isDecrypting: v }),
  decryptError: null,
  setDecryptError: (err) => set({ decryptError: err }),

  // Password generator
  generatedPassword: '',
  setGeneratedPassword: (pw) => set({ generatedPassword: pw }),
  pwLength: 16,
  setPwLength: (len) => set({ pwLength: len }),
  pwCharsets: { lowercase: true, uppercase: true, numbers: true, symbols: true },
  setPwCharsets: (cs) => set({ pwCharsets: cs }),

  // Bulk mode
  bulkItems: [],
  setBulkItems: (items) => set({ bulkItems: items }),
  addBulkItem: (item) => set((s) => ({ bulkItems: [...s.bulkItems, item] })),
  removeBulkItem: (id) => set((s) => ({ bulkItems: s.bulkItems.filter((i) => i.id !== id) })),
  updateBulkItem: (id, updates) =>
    set((s) => ({
      bulkItems: s.bulkItems.map((i) => (i.id === id ? { ...i, ...updates } : i)),
    })),
  bulkPassword: '',
  setBulkPassword: (pw) => set({ bulkPassword: pw }),
  useSamePassword: true,
  setUseSamePassword: (v) => set({ useSamePassword: v }),
  isBulkProcessing: false,
  setIsBulkProcessing: (v) => set({ isBulkProcessing: v }),
  bulkProgress: 0,
  setBulkProgress: (n) => set({ bulkProgress: n }),

  // Download
  downloadFormat: 'png',
  setDownloadFormat: (f) => set({ downloadFormat: f }),
  isDownloading: false,
  setIsDownloading: (v) => set({ isDownloading: v }),

  // History
  encryptHistory: [],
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
  resetAll: () =>
    set({
      activeTab: 'encrypt',
      plaintext: '',
      encryptPassword: '',
      encryptedPayload: null,
      isEncrypting: false,
      encryptError: null,
      previewDataUrl: null,
      isGeneratingPreview: false,
      qrCustomization: defaultQRCustomization,
      decryptInput: '',
      decryptPassword: '',
      decryptedText: null,
      isDecrypting: false,
      decryptError: null,
      generatedPassword: '',
      pwLength: 16,
      pwCharsets: { lowercase: true, uppercase: true, numbers: true, symbols: true },
      bulkItems: [],
      bulkPassword: '',
      useSamePassword: true,
      isBulkProcessing: false,
      bulkProgress: 0,
      downloadFormat: 'png',
      isDownloading: false,
    }),
}));

// ─── Auto-Save (draft persistence) ──────────────────────────────────────────
// One-line auto-save. Restore on app load happens in QRProtectApp via
// restoreAutoSave(). Transient operation flags are excluded.
createAutoSave(useProtectStore, 'qrforge-autosave-protect', {
  exclude: ['isEncrypting', 'isDecrypting', 'isDownloading', 'isGeneratingPreview', 'isBulkProcessing'],
});
