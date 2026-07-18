/**
 * QREndless - QR Renamer Store (v1 - Zero-Failure Engineering)
 * State management for the QR Code Renamer tool
 *
 * Features:
 * - Import QR code (upload image or paste content)
 * - Auto-detect QR type
 * - Edit/modify content with type-specific forms
 * - Generate new QR code with updated content
 * - Download in multiple formats
 * - Unlimited renames, fully browser-based
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';
import { type QRContentType, detectQRType } from './barcode-types';

export type RenamerStep = 'import' | 'edit' | 'download';

export interface RenamerEntry {
  id: string;
  label: string;
  originalContent: string;
  editedContent: string;
  type: QRContentType;
  timestamp: number;
  qrDataUrl: string | null;
  qrSvgString: string | null;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ─── Content Parsers (for form fields) ───────────────────────────────────────

export interface WiFiFields {
  ssid: string;
  password: string;
  encryption: 'WPA' | 'WEP' | 'nopass';
  hidden: boolean;
}

export interface EmailFields {
  to: string;
  subject: string;
  body: string;
}

export interface SMSFields {
  phone: string;
  message: string;
}

export function parseWiFiContent(content: string): WiFiFields {
  const ssid = content.match(/S:([^;]*)/)?.[1] || '';
  const password = content.match(/P:([^;]*)/)?.[1] || '';
  const enc = content.match(/T:([^;]*)/)?.[1] || 'WPA';
  const hidden = content.match(/H:([^;]*)/)?.[1] === 'true';
  return {
    ssid,
    password,
    encryption: (enc === 'WEP' || enc === 'nopass') ? enc : 'WPA',
    hidden,
  };
}

export function buildWiFiContent(fields: WiFiFields): string {
  return `WIFI:T:${fields.encryption};S:${fields.ssid};P:${fields.password};H:${fields.hidden};;`;
}

export function parseEmailContent(content: string): EmailFields {
  const clean = content.replace(/^mailto:/i, '');
  const [to, params] = clean.split('?');
  const subject = params?.match(/subject=([^&]*)/)?.[1]
    ? decodeURIComponent(params.match(/subject=([^&]*)/)?.[1] || '')
    : '';
  const body = params?.match(/body=([^&]*)/)?.[1]
    ? decodeURIComponent(params.match(/body=([^&]*)/)?.[1] || '')
    : '';
  return { to: to || '', subject, body };
}

export function buildEmailContent(fields: EmailFields): string {
  let result = `mailto:${fields.to}`;
  const params: string[] = [];
  if (fields.subject) params.push(`subject=${encodeURIComponent(fields.subject)}`);
  if (fields.body) params.push(`body=${encodeURIComponent(fields.body)}`);
  if (params.length) result += '?' + params.join('&');
  return result;
}

export function parseSMSContent(content: string): SMSFields {
  const clean = content.replace(/^smsto:/i, '');
  const [phone, message] = clean.split(',');
  return { phone: phone || '', message: message || '' };
}

export function buildSMSContent(fields: SMSFields): string {
  return `smsto:${fields.phone},${fields.message}`;
}

// ─── Store Interface ─────────────────────────────────────────────────────────

interface RenamerState {
  // Step
  step: RenamerStep;
  setStep: (step: RenamerStep) => void;

  // Imported content
  importedContent: string;
  setImportedContent: (content: string) => void;
  importMethod: 'upload' | 'paste' | null;
  setImportMethod: (method: 'upload' | 'paste' | null) => void;

  // Detected type
  detectedType: QRContentType;
  setDetectedType: (type: QRContentType) => void;

  // Custom label (the "rename" part)
  customLabel: string;
  setCustomLabel: (label: string) => void;

  // Edited content
  editedContent: string;
  setEditedContent: (content: string) => void;

  // QR generation result
  qrDataUrl: string | null;
  qrSvgString: string | null;
  qrGenerated: boolean;
  qrGenerating: boolean;
  setQRGenerating: (generating: boolean) => void;
  setQRResult: (result: { dataUrl: string; svgString: string }) => void;
  clearQRResult: () => void;

  // Download settings
  downloadFormat: 'png' | 'svg' | 'pdf';
  setDownloadFormat: (format: 'png' | 'svg' | 'pdf') => void;
  downloadSize: number;
  setDownloadSize: (size: number) => void;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  setErrorCorrectionLevel: (level: 'L' | 'M' | 'Q' | 'H') => void;
  foregroundColor: string;
  setForegroundColor: (color: string) => void;
  backgroundColor: string;
  setBackgroundColor: (color: string) => void;
  filename: string;
  setFilename: (name: string) => void;

  // History
  history: RenamerEntry[];
  addToHistory: (entry: Omit<RenamerEntry, 'id' | 'timestamp'>) => void;
  removeFromHistory: (id: string) => void;
  clearHistory: () => void;

  // Rename count
  renameCount: number;

  // Error
  error: string | null;
  setError: (error: string | null) => void;

  // Reset
  resetAll: () => void;
}

const MAX_HISTORY = 50;

const initialState = {
  step: 'import' as RenamerStep,
  importedContent: '',
  importMethod: null as 'upload' | 'paste' | null,
  detectedType: 'text' as QRContentType,
  customLabel: '',
  editedContent: '',
  qrDataUrl: null as string | null,
  qrSvgString: null as string | null,
  qrGenerated: false,
  qrGenerating: false,
  downloadFormat: 'png' as const,
  downloadSize: 512,
  errorCorrectionLevel: 'M' as const,
  foregroundColor: '#000000',
  backgroundColor: '#ffffff',
  filename: 'renamed-qr-code',
  history: [] as RenamerEntry[],
  renameCount: 0,
  error: null as string | null,
};

export const useRenamerStore = create<RenamerState>((set, get) => ({
  ...initialState,

  setStep: (step) => set({ step }),
  setImportedContent: (content) => set({
    importedContent: content,
    editedContent: content,
    detectedType: detectQRType(content),
  }),
  setImportMethod: (method) => set({ importMethod: method }),
  setDetectedType: (type) => set({ detectedType: type }),
  setCustomLabel: (label) => set({ customLabel: label }),
  setEditedContent: (content) => set({
    editedContent: content,
    detectedType: detectQRType(content),
    qrGenerated: false,
    qrDataUrl: null,
    qrSvgString: null,
  }),

  setQRGenerating: (generating) => set({ qrGenerating: generating }),
  setQRResult: (result) => set({
    qrDataUrl: result.dataUrl,
    qrSvgString: result.svgString,
    qrGenerated: true,
    qrGenerating: false,
  }),
  clearQRResult: () => set({
    qrDataUrl: null,
    qrSvgString: null,
    qrGenerated: false,
    qrGenerating: false,
  }),

  setDownloadFormat: (format) => set({ downloadFormat: format }),
  setDownloadSize: (size) => set({ downloadSize: size }),
  setErrorCorrectionLevel: (level) => set({ errorCorrectionLevel: level }),
  setForegroundColor: (color) => set({ foregroundColor: color, qrGenerated: false }),
  setBackgroundColor: (color) => set({ backgroundColor: color, qrGenerated: false }),
  setFilename: (name) => set({ filename: name }),

  addToHistory: (entry) => {
    const full: RenamerEntry = {
      ...entry,
      id: generateId(),
      timestamp: Date.now(),
    };
    set((state) => ({
      history: [full, ...state.history].slice(0, MAX_HISTORY),
      renameCount: state.renameCount + 1,
    }));
  },
  removeFromHistory: (id) => set((state) => ({
    history: state.history.filter((h) => h.id !== id),
  })),
  clearHistory: () => set({ history: [] }),

  setError: (error) => set({ error }),

  resetAll: () => set(initialState),
}));

// Re-export from shared module for backward compatibility
export type { QRContentType } from './barcode-types';
export { detectQRType } from './barcode-types';

// ─── Auto-Save (draft persistence) ──────────────────────────────────────────
// One-line auto-save: subscribes to the store, debounces 500ms, saves the
// serializable state to localStorage. Restore on app load happens in the Renamer component
// via restoreAutoSave(). Previously missing — user work was lost on refresh.
createAutoSave(useRenamerStore, 'qrendless-autosave-renamer', {
  exclude: ['qrGenerating', 'isImporting', 'isGenerating'],
});
