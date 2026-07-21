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
import { getTypeById } from '@/lib/qr-types';
import { logger } from '@/lib/logger';

// ─── Constants ──────────────────────────────────────────────────────────────
const DESIGNS_KEY = 'qrendless-my-designs';
const HISTORY_KEY = 'qrendless-history';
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
  } catch (err) {
    logger.warn('tool-collections', 'Failed to read from localStorage', err);
    return [];
  }
}

function writeArray(storageKey: string, items: StoredItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
  } catch (err) {
    // QuotaExceededError / private mode — silent fail.
    logger.warn('tool-collections', 'Failed to write to localStorage (quota/private mode)', err);
  }
}

import { timestampedSecureId } from './secure-utils';

function makeId(): string {
  return timestampedSecureId();
}

// ─── Tool display metadata (for badges) ─────────────────────────────────────
/**
 * Maps a toolKey to its display label + Tailwind badge classes. Used by the
 * My Designs / History drawers to show a colored tag on every saved item so
 * the user can instantly tell which tool a design belongs to.
 *
 * `converter` and `enhance` both map to "Enhance" (the tool was renamed but
 * old saved items may carry either key).
 */
export interface ToolBadgeMeta {
  label: string;
  badgeClass: string;
}

export const TOOL_DISPLAY_MAP: Record<string, ToolBadgeMeta> = {
  single: {
    label: 'Single QR',
    badgeClass:
      'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-900',
  },
  bulk: {
    label: 'Bulk QR',
    badgeClass:
      'bg-primary/10 text-primary dark:bg-primary/15 dark:text-foreground border-primary/20 dark:border-primary/30',
  },
  customize: {
    label: 'Customize',
    badgeClass:
      'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900',
  },
  scanner: {
    label: 'Scanner',
    badgeClass:
      'bg-teal-100 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300 border-teal-200 dark:border-teal-900',
  },
  decoder: {
    label: 'Decoder',
    badgeClass:
      'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300 border-orange-200 dark:border-orange-900',
  },
  converter: {
    label: 'Enhance',
    badgeClass:
      'bg-primary/10 text-primary dark:bg-primary/15 dark:text-foreground border-primary/20 dark:border-primary/30',
  },
  // alias — older saved items may use 'enhance' as the toolKey
  enhance: {
    label: 'Enhance',
    badgeClass:
      'bg-primary/10 text-primary dark:bg-primary/15 dark:text-foreground border-primary/20 dark:border-primary/30',
  },
  protect: {
    label: 'Protect',
    badgeClass:
      'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-900',
  },
  'decrypt-tool': {
    label: 'Decrypt',
    badgeClass:
      'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 border-sky-200 dark:border-sky-900',
  },
  passgen: {
    label: 'PassGen',
    badgeClass:
      'bg-primary/10 text-primary dark:bg-primary/15 dark:text-foreground border-primary/20 dark:border-primary/30',
  },
};

const DEFAULT_BADGE: ToolBadgeMeta = {
  label: 'Design',
  badgeClass: 'bg-muted text-muted-foreground border-border',
};

/** Return the display label + badge classes for a toolKey. Falls back to a neutral badge. */
export function getToolBadge(toolKey: string | undefined | null): ToolBadgeMeta {
  if (!toolKey) return DEFAULT_BADGE;
  return TOOL_DISPLAY_MAP[toolKey] ?? DEFAULT_BADGE;
}

// ─── Tool-aware preview generator ───────────────────────────────────────────
/**
 * Build a richer, toolKey-aware preview string from a store state object.
 *
 * - `bulk`      → "25 codes" (+ first content hint if available)
 * - `customize` → dot style · + Logo · + Frame (+ content hint)
 * - `single`    → QR type name · encoded content preview
 * - others      → falls back to generatePreview()
 *
 * Existing saved designs (which only have a `preview` string, not the state
 * needed to regenerate) are NOT affected — this only runs when saving NEW
 * designs or when the drawer re-renders an item that has `state`.
 */
export function generateToolPreview(toolKey: string, state: unknown): string {
  if (!state || typeof state !== 'object') return 'Design';
  const s = state as Record<string, unknown>;

  // ── Bulk QR: count rows + summarize ──
  if (toolKey === 'bulk') {
    const rows = Array.isArray(s.rows) ? s.rows : [];
    const count = rows.length;
    const parts: string[] = [`${count} code${count !== 1 ? 's' : ''}`];
    // Try to grab a content hint from the first valid row
    const firstRow = rows.find(
      (r) => r && typeof r === 'object' && (r as Record<string, unknown>).encodedContent
    ) as Record<string, unknown> | undefined;
    if (firstRow && typeof firstRow.encodedContent === 'string') {
      parts.push(firstRow.encodedContent.slice(0, 30));
    }
    return parts.join(' · ');
  }

  // ── Customize: dot style + logo + frame + content ──
  if (toolKey === 'customize') {
    const parts: string[] = [];
    if (typeof s.dotStyle === 'string' && s.dotStyle && s.dotStyle !== 'square') {
      parts.push(s.dotStyle);
    }
    if (s.logoEnabled === true) parts.push('+ Logo');
    if (s.frameEnabled === true) parts.push('+ Frame');
    if (typeof s.encodedContent === 'string' && s.encodedContent) {
      parts.push(s.encodedContent.slice(0, 35));
    }
    if (parts.length === 0 && typeof s.selectedTypeId === 'number') {
      const t = getTypeById(s.selectedTypeId);
      if (t) parts.push(t.name);
    }
    return parts.length > 0 ? parts.slice(0, 4).join(' · ') : 'Custom design';
  }

  // ── Single QR: type name + encoded content ──
  if (toolKey === 'single') {
    const parts: string[] = [];
    if (typeof s.selectedTypeId === 'number') {
      const t = getTypeById(s.selectedTypeId);
      if (t) parts.push(t.name);
    }
    if (typeof s.encodedContent === 'string' && s.encodedContent) {
      parts.push(s.encodedContent.slice(0, 40));
    }
    if (parts.length === 0) return generatePreview(s);
    return parts.join(' · ');
  }

  // ── All other tools: use the generic preview ──
  return generatePreview(s);
}

// ─── Generic preview generator (kept for backward compat) ───────────────────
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
  } catch (error) {
    console.warn('[ToolCollections] URL state parse failed:', error);
    return null;
  }
}
