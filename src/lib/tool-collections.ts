/**
 * Tool Collections — My Designs, History & Share Links
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure-logic localStorage array managers for the 5 advanced persistence
 * features. Zero React, zero server — safe to call from any client code.
 *
 *   addDesign / getDesigns / deleteDesign  → "My Designs" drawer (max 30)
 *   addHistory / getHistory / clearHistory  → "History" drawer (max 50)
 *   generateShareLink / parseShareLink      → Share via URL (?d=compressed)
 *
 * Share links use lz-string compression (LZString.compressToEncodedURIComponent)
 * so a full design state fits in a URL. Hard limit of 8000 chars (safe for all
 * browsers); throws if exceeded.
 *
 * All functions are SSR-safe (no-op / empty return on the server).
 */

import LZString from 'lz-string';

// ─── Constants ──────────────────────────────────────────────────────────────
const DESIGNS_KEY = 'qrforge-my-designs';
const HISTORY_KEY = 'qrforge-history';
const MAX_DESIGNS = 30;
const MAX_HISTORY = 50;
const MAX_SHARE_LENGTH = 8000; // safe URL length across all browsers

// ─── Types ──────────────────────────────────────────────────────────────────
export interface StoredItem {
  id: string;
  toolKey: string;
  state: Record<string, unknown>;
  preview: string;
  timestamp: number;
}

// ─── Internal helpers ───────────────────────────────────────────────────────
function readArray(storageKey: string): StoredItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const json = localStorage.getItem(storageKey);
    if (!json) return [];
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? (parsed as StoredItem[]) : [];
  } catch {
    return [];
  }
}

function writeArray(storageKey: string, items: StoredItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {
    // QuotaExceededError / private mode — silent fail.
  }
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// ─── Preview generator ──────────────────────────────────────────────────────
/**
 * Build a short human-readable preview string from a store state object.
 * Extracts the most meaningful field (encoded content, URL, WiFi SSID, etc.)
 * plus visual hints (dot style, logo, frame).
 */
export function generatePreview(state: unknown): string {
  if (!state || typeof state !== 'object') return 'Design';
  const s = state as Record<string, unknown>;
  const parts: string[] = [];

  // Content-based preview (try the most common fields)
  if (typeof s.encodedContent === 'string' && s.encodedContent) {
    parts.push(s.encodedContent.slice(0, 50));
  } else if (s.formData && typeof s.formData === 'object') {
    const fd = s.formData as Record<string, unknown>;
    if (typeof fd.url === 'string' && fd.url) parts.push(fd.url.slice(0, 50));
    else if (typeof fd.ssid === 'string' && fd.ssid) parts.push(`WiFi: ${fd.ssid}`);
    else if (typeof fd.text === 'string' && fd.text) parts.push(fd.text.slice(0, 50));
    else if (typeof fd.name === 'string' && fd.name) parts.push(`vCard: ${fd.name}`);
    else if (typeof fd.address === 'string' && fd.address) parts.push(fd.address.slice(0, 42));
    else if (typeof fd.upiId === 'string' && fd.upiId) parts.push(`UPI: ${fd.upiId}`);
  }
  if (typeof s.selectedTypeId === 'string' && s.selectedTypeId && parts.length === 0) {
    parts.push(s.selectedTypeId);
  }

  // Visual hints (max 2)
  if (typeof s.dotStyle === 'string' && s.dotStyle && s.dotStyle !== 'square') {
    parts.push(s.dotStyle);
  }
  if (s.logoEnabled === true) parts.push('+ Logo');
  if (s.frameEnabled === true) parts.push('+ Frame');

  return parts.length > 0 ? parts.slice(0, 4).join(' · ') : 'Design';
}

// ─── My Designs (max 30) ────────────────────────────────────────────────────
/** Save the current store state to the "My Designs" collection. Returns the new item. */
export function addDesign(
  toolKey: string,
  state: unknown,
  preview: string
): StoredItem | null {
  const items = readArray(DESIGNS_KEY);
  const item: StoredItem = {
    id: makeId(),
    toolKey,
    state: (state && typeof state === 'object' ? state : {}) as Record<string, unknown>,
    preview,
    timestamp: Date.now(),
  };
  items.unshift(item); // newest first
  if (items.length > MAX_DESIGNS) items.length = MAX_DESIGNS;
  writeArray(DESIGNS_KEY, items);
  return item;
}

/** Return all saved designs (newest first). */
export function getDesigns(): StoredItem[] {
  return readArray(DESIGNS_KEY);
}

/** Delete a single design by id. */
export function deleteDesign(id: string): void {
  const items = readArray(DESIGNS_KEY).filter((i) => i.id !== id);
  writeArray(DESIGNS_KEY, items);
}

// ─── History (max 50) ───────────────────────────────────────────────────────
/** Push a state snapshot to the history collection. Returns the new item. */
export function addHistory(
  toolKey: string,
  state: unknown,
  preview: string
): StoredItem | null {
  const items = readArray(HISTORY_KEY);
  const item: StoredItem = {
    id: makeId(),
    toolKey,
    state: (state && typeof state === 'object' ? state : {}) as Record<string, unknown>,
    preview,
    timestamp: Date.now(),
  };
  items.unshift(item); // newest first
  if (items.length > MAX_HISTORY) items.length = MAX_HISTORY;
  writeArray(HISTORY_KEY, items);
  return item;
}

/** Return all history items (newest first). */
export function getHistory(): StoredItem[] {
  return readArray(HISTORY_KEY);
}

/** Wipe all history. */
export function clearHistory(): void {
  writeArray(HISTORY_KEY, []);
}

// ─── Share Link (lz-string compressed URL) ──────────────────────────────────
/**
 * Compress a state object into a shareable URL with `?d=<compressed>`.
 * Throws if the compressed string exceeds 8000 chars (too long for a URL).
 */
export function generateShareLink(state: unknown): string {
  const json = JSON.stringify(state);
  const compressed = LZString.compressToEncodedURIComponent(json);
  if (compressed.length > MAX_SHARE_LENGTH) {
    throw new Error(
      `Share link too long (${compressed.length} chars, max ${MAX_SHARE_LENGTH}). Try removing the logo image or simplifying your design.`
    );
  }
  const base =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';
  return `${base}?d=${compressed}`;
}

/**
 * Check the current URL for a `?d=` param, decompress it, and return the state.
 * Cleans the URL bar (removes the param via replaceState) so the user doesn't
 * re-trigger the load on refresh. Returns null if no param or parse failure.
 */
export function parseShareLink(): Record<string, unknown> | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const d = params.get('d');
    if (!d) return null;
    const json = LZString.decompressFromEncodedURIComponent(d);
    if (!json) return null;
    const state = JSON.parse(json);
    if (!state || typeof state !== 'object') return null;
    // Clean the URL bar so refresh doesn't re-apply the share link.
    const url = new URL(window.location.href);
    url.searchParams.delete('d');
    window.history.replaceState({}, '', url.toString());
    return state as Record<string, unknown>;
  } catch {
    return null;
  }
}
