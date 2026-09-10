/**
 * QREndless — QR Expiry Checker Store
 * ─────────────────────────────────────────────────────────────────────────────
 * Lightweight Zustand store for the QR Code Expiry Checker tool.
 *
 * Tracks the decoded result so the landing page can:
 *   - Show comprehensive SEO content in the initial empty state
 *   - Hide SEO content + give the tool full viewport height once a result
 *     is available (matches Scanner / Decoder / Enhancer landing-page pattern)
 *
 * Mirrors the shape of `decoder-store.ts` (minimal: `content` + `setContent`).
 * NOTE: `imagePreview` (a large data URL) is intentionally NOT stored here —
 * it stays as local component state to avoid bloating the auto-save draft.
 */

import { create } from 'zustand';
import type { ConfidenceTier } from './qr-type-detection';

export type ExpiryStatus = 'idle' | 'decoding' | 'checking' | 'done' | 'error';

export interface ExpiryResult {
  status: ExpiryStatus;
  decodedData: string;
  qrType: string;
  /** 3-tier confidence: definitely_static | known_dynamic | unverified_url */
  tier: ConfidenceTier;
  /** @deprecated — kept for backward compat (derived from tier) */
  isStatic: boolean;
  /** @deprecated — kept for backward compat (derived from tier) */
  isDynamic: boolean;
  urlReachable: boolean | null;
  /** What "reachable" actually means (honest labeling) */
  reachabilityNote?: string;
  expiryRisk: 'none' | 'low' | 'medium' | 'high';
  explanation: string;
  /** ISO timestamp of when the check was performed */
  checkedAt?: string;
}

export const INITIAL_EXPIRY_RESULT: ExpiryResult = {
  status: 'idle',
  decodedData: '',
  qrType: '',
  tier: 'definitely_static',
  isStatic: false,
  isDynamic: false,
  urlReachable: null,
  expiryRisk: 'none',
  explanation: '',
};

interface ExpiryState {
  /** The current decoded result — `null` while idle, an ExpiryResult otherwise. */
  result: ExpiryResult | null;
  /** Set the result; passing `null` resets to idle. */
  setResult: (result: ExpiryResult | null) => void;
  /** Convenience reset to the initial empty state. */
  reset: () => void;
}

export const useExpiryStore = create<ExpiryState>((set) => ({
  result: null,
  setResult: (result) =>
    set({ result: result && result.status !== 'idle' ? result : null }),
  reset: () => set({ result: null }),
}));
