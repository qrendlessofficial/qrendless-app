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
// A minimal structural type representing any Zustand store that holds design
// fields + `setXxx` setters + a `set()` merge method. Both `useQRStore` (QR
// Generator) and `useCustomizeStore` (Customize tool) satisfy this, so the same
// serialize/apply functions work for every tool — and any future tool that
// stores its settings in a Zustand store with matching field names gets JSON
// save/load automatically with zero extra configuration.
export interface DesignStoreLike {
  [key: string]: unknown;
}

// ─── Store API Type ──────────────────────────────────────────────────────────
// The Zustand store hook object (e.g. `useQRStore`). Has `getState()` to read
// the current state (which includes setter functions) and `setState()` to merge
// partial state updates. Used by `applyDesignState` so the fallback path can
// use `setState()` (which always exists on Zustand stores) instead of `set()`
// (which is a closure variable NOT exposed on the state object).
export interface DesignStoreApi {
  getState: () => DesignStoreLike;
  setState: (partial: Record<string, unknown>) => void;
}

// ─── Schema Versioning ──────────────────────────────────────────────────────
// Bump when the serialized shape changes in a backwards-incompatible way.
// On load, a mismatch shows a toast warning but still attempts the restore.
export const DESIGN_SCHEMA_VERSION = 1;

// ─── Numeric Clamp Ranges ───────────────────────────────────────────────────
// Per Item 1.4. Applied to EVERY numeric value in a loaded JSON before it
// reaches the store. This is defense-in-depth: the store setters also clamp,
// but JSON load uses `set()` directly in a few places, so we clamp here too.
// Values outside the range are clamped to the nearest bound (not rejected —
// the file may have been saved by a future version with different ranges).
export const NUMERIC_CLAMP_RANGES: Record<string, [number, number]> = {
  dotSizeRatio: [0.1, 1.0],
  dotGapSize: [0, 0.5],
  dotCornerRadius: [0, 1.0],
  finderScale: [0.5, 1.5],
  logoSize: [5, 50],
  logoPadding: [0, 20],
  logoOpacity: [0, 1.0],
  logoBorderWidth: [0, 20],
  logoTextSize: [0.5, 1.5],
  logoTextGradientAngle: [0, 360],
  logoTextOutlineWidth: [0, 8],
  logoTextShadowBlur: [0, 20],
  logoTextShadowOffsetX: [-10, 10],
  logoTextShadowOffsetY: [-10, 10],
  logoTextGlowSize: [0, 30],
  logoTextLetterSpacing: [-3, 12],
  bgPatternOpacity: [0, 1.0],
  bgPatternScale: [0.1, 5.0],
  framePadding: [0, 100],
  frameBorderWidth: [0, 20],
  frameCornerRadius: [0, 100],
  frameTextSize: [0.3, 1.5],
  frameTextArc: [80, 360],
  frameTextLetterSpacing: [-2, 10],
  shadowBlur: [0, 100],
  shadowOffsetX: [-50, 50],
  shadowOffsetY: [-50, 50],
  glowIntensity: [0, 100],
  glowSpread: [0, 50],
  embossDepth: [0, 10],
  noiseIntensity: [0, 0.5],
  exportScale: [1, 8],
  exportDPI: [72, 600],
  qrMargin: [0, 5],
  downloadSize: [64, 4096],
  finderGradientAngle: [0, 360],
  fgGradientAngle: [0, 360],
  singleDotPatternRatio: [0, 1],
};

/** Clamp a single numeric value into its known range. Unknown keys pass through. */
export function clampLoadedNumber(key: string, value: unknown): unknown {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    const range = NUMERIC_CLAMP_RANGES[key];
    return range ? range[0] : value;
  }
  const range = NUMERIC_CLAMP_RANGES[key];
  if (!range) return value;
  return Math.min(Math.max(value, range[0]), range[1]);
}

// ─── Serializable Field Catalog ─────────────────────────────────────────────
// Every field we persist in a design JSON. Excludes runtime-only fields
// (qrDataUrl, qrSvgString, qrGenerated, qrModuleCount, etc.) and navigation
// state (step, selectedCategoryId) — a design file is about the LOOK, not
// where the user was in the wizard.
//
// `logoDataUrl` IS included so the design renders identically after load.
// (Per Item 1.1, if it's missing while logoEnabled is true, we warn.)
export const DESIGN_FIELDS = [
  // Content & QR basics
  'encodedContent',
  'selectedTypeId',
  'formData',
  'downloadFormat',
  'downloadSize',
  'errorCorrectionLevel',
  'filename',
  'includeDate',
  'qrMargin',
  'foregroundColor',
  'backgroundColor',

  // Dot styling
  'dotStyle', 'dotSizeRatio', 'dotGapSize', 'dotCornerRadius',
  'dotColorEnabled', 'dotColor',
  'dotArrangementEnabled', 'dotArrangement', 'dotArrangementStyle1', 'dotArrangementStyle2',
  'singleDotPatternEnabled', 'singleDotPattern', 'singleDotPatternRatio',

  // Finder styling
  'finderStyle', 'finderInnerStyle', 'finderScale',
  'finderColorEnabled', 'finderColor',
  'innerEyeColorEnabled', 'innerEyeColor',
  'finderGradientEnabled', 'finderGradientType',
  'finderGradientStartColor', 'finderGradientEndColor',
  'finderGradientAngle', 'finderGradientMidColor',

  // Foreground gradient
  'fgGradientEnabled', 'fgGradientType',
  'fgGradientStartColor', 'fgGradientEndColor',
  'fgGradientAngle', 'fgGradientMidColor',

  // Background gradient
  'bgGradientEnabled', 'bgGradientType',
  'bgGradientStartColor', 'bgGradientEndColor',

  // Background pattern
  'bgPattern', 'bgPatternColor', 'bgPatternOpacity', 'bgPatternScale',

  // Logo
  'logoEnabled', 'logoDataUrl', 'logoSize', 'logoPadding', 'logoBgColor',
  'logoRounded', 'logoBgShape', 'logoBorderEnabled', 'logoBorderColor',
  'logoBorderWidth', 'logoOpacity', 'logoShadowEnabled',
  // Logo — Text Logo mode (the generated SVG is also saved as logoDataUrl so
  // the design renders identically after load; these fields let the user keep
  // editing the text after restoring).
  'logoMode', 'logoText', 'logoTextFont', 'logoTextColor',
  'logoTextBold', 'logoTextItalic', 'logoTextSize',
  // Premium text-logo fields (custom font, gradient, outline, shadow, glow, spacing)
  'logoCustomFontFamily', 'logoCustomFontSrc', 'logoCustomFontLabel',
  'logoTextGradientEnabled', 'logoTextGradientType', 'logoTextGradientStops',
  'logoTextGradientAngle',
  'logoTextOutlineEnabled', 'logoTextOutlineColor', 'logoTextOutlineWidth',
  'logoTextShadowEnabled', 'logoTextShadowColor', 'logoTextShadowBlur',
  'logoTextShadowOffsetX', 'logoTextShadowOffsetY',
  'logoTextGlowEnabled', 'logoTextGlowColor', 'logoTextGlowSize',
  'logoTextLetterSpacing',

  // Frame
  'frameEnabled', 'frameStyle', 'frameColor', 'frameTextColor', 'frameText',
  'framePadding', 'frameBorderWidth', 'frameCornerRadius',
  'frameTextFont', 'frameTextSize', 'frameTextBold', 'frameTextItalic',
  'frameTextUppercase', 'frameTextCurve', 'frameTextArc',
  'frameTextPosition', 'frameTextLetterSpacing',

  // Effects
  'shadowEnabled', 'shadowColor', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY',
  'glowEnabled', 'glowColor', 'glowIntensity', 'glowSpread',
  'embossEnabled', 'embossDepth', 'noiseEnabled', 'noiseIntensity',

  // Export settings
  'exportScale', 'exportDPI', 'exportTransparentBg', 'exportAntiAlias',

  // Print settings (subset — only the visual ones, not computed warnings)
  'printBleedEnabled', 'printBleedSize', 'printCropMarks', 'printSafeZone',
] as const;

// ─── Serialize ──────────────────────────────────────────────────────────────
/** Build the JSON-serializable design object from the current store state. */
export function serializeDesignState(
  store: DesignStoreLike
): Record<string, unknown> {
  const out: Record<string, unknown> = {
    schemaVersion: DESIGN_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    app: 'QREndless',
  };
  for (const key of DESIGN_FIELDS) {
    // The store has both state fields and setter functions; we only copy
    // state fields (functions are skipped by design — they can't be JSON-serialized
    // anyway, but this guard makes the intent explicit).
    const v = (store as unknown as Record<string, unknown>)[key];
    if (typeof v === 'function') continue;
    out[key] = v;
  }
  return out;
}

// ─── Deserialize & Apply ────────────────────────────────────────────────────
export interface LoadResult {
  /** True if at least one field was applied. */
  applied: boolean;
  /** Logo was enabled in the file but logoDataUrl was missing/empty. */
  logoMissing: boolean;
  /** schemaVersion was missing or different from current. */
  versionMismatch: boolean;
  /** The schemaVersion found in the file (null if missing). */
  fileVersion: number | null;
  /** Count of numeric values that were clamped into range. */
  clampedCount: number;
  /** Non-fatal warnings to surface to the caller (for toast display). */
  warnings: string[];
  /** The filename of the loaded file, for success messages. */
  filename?: string;
}

/**
 * Apply a parsed JSON object to a tool's store.
 *
 * - Clamps every numeric value through NUMERIC_CLAMP_RANGES first.
 * - Uses individual setters where they exist (so the store's own clamping +
 *   undo tracking still fire). Falls back to `storeApi.setState()` for fields
 *   without a dedicated setter — this is the key fix: the old fallback used
 *   `store.set()` which is a Zustand closure variable NOT exposed on the state
 *   object, causing fields like `selectedTypeId` to be silently dropped.
 * - Detects the logo-missing case (Item 1.1) and version mismatch (Item 1.2)
 *   and reports them back so the caller can show toasts.
 *
 * Does NOT throw on bad data — it skips unknown fields and clamps out-of-range
 * numbers. The caller's try/catch is for JSON.parse failures only.
 */
export function applyDesignState(
  storeApi: DesignStoreApi,
  raw: unknown,
  filename?: string
): LoadResult {
  const result: LoadResult = {
    applied: false,
    logoMissing: false,
    versionMismatch: false,
    fileVersion: null,
    clampedCount: 0,
    warnings: [],
    filename,
  };

  if (!raw || typeof raw !== 'object') {
    result.warnings.push('Invalid design file: not a JSON object.');
    return result;
  }
  const data = raw as Record<string, unknown>;

  // ── Version check (Item 1.2) ──
  if (typeof data.schemaVersion === 'number') {
    result.fileVersion = data.schemaVersion;
    if (data.schemaVersion !== DESIGN_SCHEMA_VERSION) {
      result.versionMismatch = true;
    }
  } else {
    result.fileVersion = null;
    result.versionMismatch = true;
  }

  // ── Logo-missing check (Item 1.1) ──
  // We check the RAW (pre-clamp) data because logoEnabled is boolean and
  // logoDataUrl is a string — clamping doesn't affect them.
  // Text-mode logos don't need a stored logoDataUrl: the panel regenerates it
  // from logoText + font fields on mount, so we don't warn for those.
  const logoEnabled = data.logoEnabled === true;
  const logoDataUrl = data.logoDataUrl;
  const logoMode = data.logoMode;
  if (logoEnabled && logoMode !== 'text' && (typeof logoDataUrl !== 'string' || logoDataUrl.length === 0)) {
    result.logoMissing = true;
  }

  // ── Apply each known field ──
  let appliedCount = 0;
  for (const key of DESIGN_FIELDS) {
    if (!(key in data)) continue;
    let value = data[key];

    // Clamp numerics (Item 1.4)
    if (typeof value === 'number') {
      const clamped = clampLoadedNumber(key, value);
      if (clamped !== value) result.clampedCount++;
      value = clamped;
    }

    // Try a dedicated setter first: setXxx → storeState.setXxx(value)
    // The store exposes setters for almost every field; using them keeps the
    // store's own clamping + any side effects (e.g. undo snapshot capture)
    // active. We build the setter name camelCase: "dotStyle" → "setDotStyle".
    const setterName = `set${key.charAt(0).toUpperCase()}${key.slice(1)}`;
    const storeState = storeApi.getState();
    const setter = (storeState as unknown as Record<string, unknown>)[setterName];
    if (typeof setter === 'function') {
      try {
        (setter as (v: unknown) => void)(value);
        appliedCount++;
        continue;
      } catch (err) {
        // Setter rejected the value (e.g. a malformed enum). Fall through to
        // direct setState() as a last resort.
        logger.warn('design-file', `Setter rejected value for key "${key}"`, err);
      }
    }

    // Fallback: direct setState() merge. Used for fields without a dedicated
    // setter (e.g. `selectedTypeId` in the QR store). Uses the store API's
    // `setState()` which always exists on Zustand stores — NOT the state's
    // `set()` which is a closure variable and is NOT exposed on the state.
    try {
      storeApi.setState({ [key]: value });
      appliedCount++;
    } catch (err) {
      // Skip silently — a single bad field shouldn't abort the whole load.
      logger.warn('design-file', `Failed to apply field "${key}" via setState`, err);
    }
  }

  result.applied = appliedCount > 0;

  if (result.clampedCount > 0) {
    result.warnings.push(
      `${result.clampedCount} value${result.clampedCount === 1 ? '' : 's'} were out of range and have been adjusted.`
    );
  }

  return result;
}

// ─── File Trigger Helpers ───────────────────────────────────────────────────
/** Trigger a browser download of a JSON design file. */
export function downloadDesignJson(design: Record<string, unknown>, filename: string): void {
  const json = JSON.stringify(design, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.json') ? filename : `${filename}.json`;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  requestAnimationFrame(() => {
    setTimeout(() => {
      try { document.body.removeChild(a); } catch { /* already removed */ }
      URL.revokeObjectURL(url);
    }, 100);
  });
}

/** Read a user-picked File as text and parse as JSON. Rejects on parse error. */
export function readDesignFile(file: File): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        resolve(JSON.parse(text));
      } catch (e) {
        reject(new Error('This file is not valid JSON. Please pick a QREndless design file (.json).'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the file. Please try again.'));
    reader.readAsText(file);
  });
}
