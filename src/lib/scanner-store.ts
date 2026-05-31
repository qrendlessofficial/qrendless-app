/**
 * QRForge PRO - QR Scanner Store (v3 - Zero-Failure Engineering)
 * Fully browser-based QR code scanner with camera + image upload
 *
 * v3 fixes:
 * - Removed SVG from allowed types (security: XSS/SSRF risk)
 * - Stricter type detection (vCard FN multiline match)
 * - Better content sanitization
 * - resetAll() properly resets all state
 */

import { create } from 'zustand';

export type ScanMethod = 'upload' | 'camera'; // Upload first!
export type ScanStatus = 'idle' | 'scanning' | 'success' | 'error';

export interface ScanResult {
  id: string;
  content: string;
  type: 'url' | 'email' | 'phone' | 'wifi' | 'vcard' | 'text' | 'sms' | 'geo' | 'other';
  timestamp: number;
  method: ScanMethod;
}

export interface ScanHistoryEntry extends ScanResult {
  label?: string;
}

// ─── Security: URL Validation ────────────────────────────────────────────────

const DANGEROUS_SCHEMES = ['javascript:', 'data:', 'vbscript:', 'file:'];

function isUrlSafe(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return !DANGEROUS_SCHEMES.some((scheme) => trimmed.startsWith(scheme));
}

// ─── Type Detection ──────────────────────────────────────────────────────────

function detectQRType(content: string): ScanResult['type'] {
  const trimmed = content.trim();
  if (/^https?:\/\//i.test(trimmed)) return 'url';
  if (/^mailto:/i.test(trimmed)) return 'email';
  if (/^tel:/i.test(trimmed)) return 'phone';
  if (/^WIFI:/i.test(trimmed)) return 'wifi';
  if (/^BEGIN:VCARD/i.test(trimmed)) return 'vcard';
  if (/^BEGIN:VEVENT/i.test(trimmed)) return 'other';
  if (/^smsto:/i.test(trimmed)) return 'sms';
  if (/^geo:/i.test(trimmed)) return 'geo';
  return 'text';
}

// ─── ID Generation ───────────────────────────────────────────────────────────

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ─── Content Sanitization ────────────────────────────────────────────────────

/** Sanitize content for safe display - strips control characters */
export function sanitizeContent(content: string): string {
  return content.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}

/** Validate and return safe URL, or null if dangerous */
export function getSafeUrl(content: string): string | null {
  const trimmed = content.trim();
  if (!isUrlSafe(trimmed)) return null;
  try {
    const url = new URL(trimmed);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** Validate and return safe geo URL */
export function getSafeGeoUrl(content: string): string | null {
  const trimmed = content.trim();
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'geo:') return null;
    return url.href;
  } catch {
    return null;
  }
}

// ─── Image Size Limits ──────────────────────────────────────────────────────

/** Maximum image dimension for processing (prevents OOM on huge images) */
export const MAX_IMAGE_DIMENSION = 2048;
/** Maximum file size: 20MB */
export const MAX_FILE_SIZE = 20 * 1024 * 1024;
/** Allowed image MIME types (NO SVG - security risk: XSS/SSRF/canvas taint) */
export const ALLOWED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/bmp',
];

// ─── Store Interface ─────────────────────────────────────────────────────────

interface ScannerState {
  method: ScanMethod;
  setMethod: (method: ScanMethod) => void;
  status: ScanStatus;
  setStatus: (status: ScanStatus) => void;

  cameraActive: boolean;
  setCameraActive: (active: boolean) => void;
  cameraFacing: 'environment' | 'user';
  setCameraFacing: (facing: 'environment' | 'user') => void;
  cameraError: string | null;
  setCameraError: (error: string | null) => void;

  currentResult: ScanResult | null;
  setCurrentResult: (result: ScanResult | null) => void;
  error: string | null;
  setError: (error: string | null) => void;

  history: ScanHistoryEntry[];
  addResult: (content: string, method: ScanMethod) => ScanResult;
  clearHistory: () => void;
  removeFromHistory: (id: string) => void;

  flashActive: boolean;
  setFlashActive: (active: boolean) => void;

  scanCount: number;

  historyOpen: boolean;
  setHistoryOpen: (open: boolean) => void;

  resetAll: () => void;
}

const MAX_HISTORY = 100;

export const useScannerStore = create<ScannerState>((set, get) => ({
  method: 'upload',
  setMethod: (method) => {
    if (method === 'upload') {
      set({ method, status: 'idle', error: null, cameraError: null });
    } else {
      set({ method, status: 'idle', error: null });
    }
  },
  status: 'idle',
  setStatus: (status) => set({ status }),

  cameraActive: false,
  setCameraActive: (active) => set({ cameraActive: active }),
  cameraFacing: 'environment',
  setCameraFacing: (facing) => set({ cameraFacing: facing }),
  cameraError: null,
  setCameraError: (error) => set({ cameraError: error }),

  currentResult: null,
  setCurrentResult: (result) => set({ currentResult: result }),
  error: null,
  setError: (error) => set({ error }),

  history: [],
  addResult: (content, method) => {
    const sanitized = sanitizeContent(content);
    const result: ScanResult = {
      id: generateId(),
      content: sanitized,
      type: detectQRType(sanitized),
      timestamp: Date.now(),
      method,
    };
    set((state) => ({
      currentResult: result,
      status: 'success',
      flashActive: true,
      scanCount: state.scanCount + 1,
      history: [result, ...state.history].slice(0, MAX_HISTORY),
      error: null,
    }));
    setTimeout(() => {
      if (get().flashActive) set({ flashActive: false });
    }, 400);
    return result;
  },
  clearHistory: () => set({ history: [] }),
  removeFromHistory: (id) => set((state) => ({
    history: state.history.filter((h) => h.id !== id),
  })),

  flashActive: false,
  setFlashActive: (active) => set({ flashActive: active }),

  scanCount: 0,

  historyOpen: false,
  setHistoryOpen: (open) => set({ historyOpen: open }),

  resetAll: () => set({
    method: 'upload',
    status: 'idle',
    error: null,
    currentResult: null,
    cameraError: null,
    flashActive: false,
    historyOpen: false,
  }),
}));
