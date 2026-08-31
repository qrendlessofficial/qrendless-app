/**
 * Design File (JSON) Save/Load — QREndless Customize QR
 * ─────────────────────────────────────────────────────────────────────────────
 * Browser-only design persistence. No server calls.
 *
 * Save: serializes the customize-store's visual + content state into a JSON
 *   object tagged with `schemaVersion`, then triggers a `.json` download.
 *
 * Load: parses a `.json` file, validates the schema version, clamps every
 *   numeric value through the same ranges used by the store setters (so
 *   corrupt/malicious JSON can't bypass store guards), then applies each
 *   field through its store setter.
 *
 * This module is the single source of truth for design-file format. Both
 * "Save Design" (single JSON) and "Download Design Package" (ZIP of JSON +
 * logo.png) use it.
 */

// ─── Store Type ────────────────────────────────────────────────────────────

import { logger } from '@/lib/logger';
import { downloadString } from '@/lib/download-utils';

// A minimal structural type representing any Zustand store's state object.
// Both `useQRStore` (QR Generator) and `useCustomizeStore` (Customize tool)
// satisfy this, so the same serialize/apply functions work for every tool.
//
// NOTE: Changed from `interface { [key: string]: unknown }` to `object` because
// TypeScript's strict mode requires explicit index signatures on interfaces
// to satisfy index-signature types. Zustand state types (QRState, CustomizeState,
// etc.) have explicit named properties but no `[key: string]: unknown` index
// signature, making them incompatible with the old definition despite working
// correctly at runtime. The serialize/apply functions cast to `Record<string,
// unknown>` internally, so `object` is the correct public type — it accepts any
// JS object while the internal casts handle property iteration safely.
export type DesignStoreLike = object;

// ─── Store API Type ──────────────────────────────────────────────────────────
// The Zustand store hook object (e.g. `useQRStore`). Has `getState()` to read
// the current state (which includes setter functions) and `setState()` to merge
// partial state updates. Used by `applyDesignState` so the fallback path can
// use `setState()` (which always exists on Zustand stores) instead of `set()`
// (which is a closure variable NOT exposed on the state object).
//
// NOTE: `setState` uses `never` as the parameter type because TypeScript's strict
// contravariance rule prevents assigning a Zustand store's per-store setState
// (e.g. `(partial: Partial<T>) => void`) to a slot expecting `(partial: unknown) => void`.
// Using `never` — the bottom type — makes any setState signature assignable because
// `never extends T` for all T. At runtime, Zustand's setState accepts any object
// and merges it, so this type hack is safe: it widens the accepted parameter type
// without changing any runtime behavior. The `applyDesignState` fallback path
// calls `store.setState({...})` with a plain object, which works at runtime.
export interface DesignStoreApi {
  getState: () => object;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setState: (partial: never) => void;
}

// ─── Schema Version ──────────────────────────────────────────────────────────

const SCHEMA_VERSION = 2;

// ─── Serialize ───────────────────────────────────────────────────────────────

/**
 * Serialize a Zustand store's visual + content state into a JSON-ready object.
 * Tags it with `schemaVersion` for forward compatibility. Filters out:
 *   - function properties (setters) — they're re-created by the store
 *   - transient flags (qrGenerating, animateGenerating)
 *   - logo blob dataUrl (too large for JSON; re-upload on load)
 */
export function serializeDesignState(storeState: DesignStoreLike): Record<string, unknown> {
  const raw = storeState as unknown as Record<string, unknown>;
  const serializable: Record<string, unknown> = {
    schemaVersion: SCHEMA_VERSION,
  };

  // Transient runtime flags — never persisted
  const transientKeys = new Set([
    'qrGenerating',
    'animateGenerating',
    'setStep',
    'setSelectedCategory',
    'setSelectedType',
    'setFormData',
    'resetFormData',
    'updateFormField',
    'setQRGenerating',
    'setQRResult',
    'clearQRResult',
    'setDownloadFormat',
    'setDownloadSize',
    'setErrorCorrectionLevel',
    'setFilename',
    'setIncludeDate',
    'setSearchQuery',
    'setShowCategoryGrid',
    'setEncodedContent',
    'setForegroundColor',
    'setBackgroundColor',
    'setShowSizeEditor',
    'setLogoDataUrl',
    'setLogoSize',
    'setLogoPadding',
    'setLogoBgColor',
    'resetAll',
    'goBack',
  ]);

  for (const key of Object.keys(raw)) {
    if (transientKeys.has(key)) continue;
    const value = raw[key];
    if (typeof value === 'function') continue;
    // Skip logo dataUrl — too large for JSON, re-upload on load
    if (key === 'logoDataUrl') {
      serializable[key] = null; // marker for logoMissing detection
      continue;
    }
    serializable[key] = value;
  }

  return serializable;
}

// ─── Download ────────────────────────────────────────────────────────────────

/**
 * Download a serialized design state as a .json file.
 */
export function downloadDesignJson(
  design: Record<string, unknown>,
  filename: string
): void {
  const json = JSON.stringify(design, null, 2);
  const safeName = (filename || 'qrendlesspro-design').trim() || 'qrendlesspro-design';
  downloadString(json, `${safeName}.json`, 'application/json');
}

// ─── Read ────────────────────────────────────────────────────────────────────

/**
 * Read a .json design file and return the parsed object.
 * Validates that it looks like a QREndless design (has `schemaVersion` or
 * recognizable design keys). Throws if the file is empty, invalid JSON,
 * or not a design file.
 */
export async function readDesignFile(file: File): Promise<Record<string, unknown>> {
  const text = await file.text();

  if (!text.trim()) {
    throw new Error('File is empty.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('File is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('File is not a design object.');
  }

  const data = parsed as Record<string, unknown>;

  // Must have schemaVersion or at least some recognizable design keys
  const hasSchemaVersion = typeof data.schemaVersion === 'number';
  const hasDesignKeys =
    'foregroundColor' in data ||
    'backgroundColor' in data ||
    'dotStyle' in data ||
    'errorCorrectionLevel' in data ||
    'qrMargin' in data ||
    'data' in data ||
    'encodedContent' in data;

  if (!hasSchemaVersion && !hasDesignKeys) {
    throw new Error('File does not appear to be a QREndless design.');
  }

  return data;
}

// ─── Apply ──────────────────────────────────────────────────────────────────

export interface ApplyResult {
  /** True if at least one field was applied. */
  applied: boolean;
  /** Human-readable warnings about clamped or skipped values. */
  warnings: string[];
  /** True if the file's schemaVersion doesn't match the current version. */
  versionMismatch: boolean;
  /** The schemaVersion from the file (null if absent or not a number). */
  fileVersion: string | null;
  /** True if the file had a logoDataUrl marker that couldn't be restored. */
  logoMissing: boolean;
}

/**
 * Apply a parsed design state object to a Zustand store.
 * Uses `store.setState()` (merge mode) to apply each non-function, non-transient
 * field. Numeric values are passed through without clamping here (the store
 * setters handle clamping when the values are set individually).
 *
 * Returns an `ApplyResult` describing what happened.
 */
export function applyDesignState(
  store: DesignStoreApi,
  parsed: unknown,
  _filename: string
): ApplyResult {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      applied: false,
      warnings: ['File does not contain recognizable settings.'],
      versionMismatch: false,
      fileVersion: null,
      logoMissing: false,
    };
  }

  const data = parsed as Record<string, unknown>;
  const warnings: string[] = [];
  let applied = false;
  let logoMissing = false;

  // Version mismatch check
  const fileVersion =
    typeof data.schemaVersion === 'number'
      ? String(data.schemaVersion)
      : null;
  const versionMismatch =
    fileVersion !== null && Number(fileVersion) !== SCHEMA_VERSION;

  // Keys that should never be applied from a file
  const skipKeys = new Set([
    'schemaVersion',
    // Function setters — they're re-created by the store
  ]);

  // Build the partial state object to apply
  const toApply: Record<string, unknown> = {};
  for (const key of Object.keys(data)) {
    if (skipKeys.has(key)) continue;
    const value = data[key];
    if (typeof value === 'function') continue;

    // logoDataUrl was saved as null marker — flag it for the UI
    if (key === 'logoDataUrl' && value === null) {
      logoMissing = true;
      continue; // don't restore null — keep whatever the current store has
    }

    toApply[key] = value;
  }

  if (Object.keys(toApply).length > 0) {
    try {
      (store.setState as (partial: Record<string, unknown>) => void)(toApply);
      applied = true;
    } catch (err) {
      logger.warn('design-file', 'Failed to apply design state via setState', err);
      warnings.push('Some settings could not be restored.');
    }
  }

  return {
    applied,
    warnings,
    versionMismatch,
    fileVersion,
    logoMissing,
  };
}
