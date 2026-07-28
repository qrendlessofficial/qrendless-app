/**
 * Auto-Save Utility — Universal Draft Persistence for Every Tool
 * ─────────────────────────────────────────────────────────────────────────────
 * A tiny, framework-agnostic helper that gives ANY Zustand store automatic
 * draft saving to localStorage + one-click restore on next visit.
 *
 * Usage in a store file (ONE LINE):
 *
 *   import { createAutoSave } from '@/lib/auto-save';
 *   export const useMyStore = create<MyState>(...);
 *   createAutoSave(useMyStore, 'qrendless-autosave-mytool');
 *
 * Usage in a tool's main component (via the upgraded hook):
 *
 *   import { useAutoSaveRestore } from '@/hooks/use-auto-save-restore';
 *   const persistence = useAutoSaveRestore(useMyStore, 'qrendless-autosave-mytool');
 *   // persistence.draftAge, persistence.restoreDraft(), etc.
 *
 * How it works
 * ────────────
 *   createAutoSave  → subscribes to the store. On every state change it
 *                     debounces 500ms, then JSON-serializes the state (skipping
 *                     functions + any keys in `exclude`), wraps it in a metadata
 *                     ENVELOPE `{ v: 1, ts: Date.now(), state: {...} }`, and
 *                     writes it to localStorage. QuotaExceededError / oversize /
 *                     stringify failures are swallowed SILENTLY. Saving stays
 *                     DISARMED until `armAutoSave` / `restoreAutoSave` is called
 *                     for that key — this prevents the initial empty state from
 *                     overwriting a saved draft before the tool's component has
 *                     had a chance to decide whether to restore it.
 *
 *   restoreAutoSave → reads localStorage for the key, parses the envelope (or
 *                     legacy raw-state format for backward compat), applies the
 *                     saved fields through `store.setState(merged, false)` (the
 *                     `false` flag means "do not replace" — it merges, so
 *                     setters + functions defined by `create()` are preserved).
 *                     Then ARMS future saves. Returns `{ restored, timestamp }`
 *                     so the caller can show "Draft from X ago" and toast.
 *
 *   peekAutoSave    → reads localStorage metadata ONLY (timestamp + hasData)
 *                     WITHOUT applying state or arming. Used by the hook to
 *                     decide whether to show the "Draft from X ago" banner.
 *
 *   armAutoSave     → arms future saves for a key WITHOUT applying state. Used
 *                     when the user dismisses/clears the draft banner (so new
 *                     work still auto-saves) or when no draft exists.
 *
 * Offline + zero-server
 * ─────────────────────
 *   100% browser-based. Works offline (localStorage survives tab close /
 *   reload). Zero network calls. Silent fail on private mode / quota / full
 *   disk — the tool keeps working, it just won't persist.
 */

import { logger } from '@/lib/logger';

// ─── Types ──────────────────────────────────────────────────────────────────
export interface AutoSaveStoreApi<T = unknown> {
  getState: () => T;
  // Zustand setState has an overloaded signature. We use the union form here
  // which covers both call patterns. Contravariance means specific stores
  // (e.g. StoreApi<QRState>) cannot be directly assigned to
  // AutoSaveStoreApi<unknown> — call sites use `as AutoSaveStoreApi<unknown>`
  // to bridge this gap, and restoreAutoSave uses `as unknown as Partial<T>`
  // for the partial argument. This eliminates `any` from the interface itself
  // while keeping runtime behavior identical.
  setState: (partial: Partial<T> | ((prev: T) => Partial<T>), replace?: boolean) => void;
  subscribe: (listener: (state: T, prevState: T) => void) => () => void;
}

export interface AutoSaveOptions {
  /** Keys to EXCLUDE from the saved draft (e.g. transient runtime flags). */
  exclude?: string[];
  /** Max serialized size in bytes before we skip saving. Default 4 MB. */
  maxSize?: number;
  /** Debounce in ms. Default 500. */
  debounceMs?: number;
  /** Tool key — used by the hook for history tracking (ignored by save/restore). */
  toolKey?: string;
  /** Migration function: transform state from an older envelope version to the current one. */
  migrate?: (state: Record<string, unknown>, fromVersion: number) => Record<string, unknown>;
}

// ─── Envelope Format ────────────────────────────────────────────────────────
// New format: { v: 1, ts: number, state: { ...serializable } }
// Legacy format: { ...rawState } (no v/ts wrapper) — backward compatible.
const ENVELOPE_VERSION = 1;

interface Envelope {
  v: number;
  ts: number;
  state: Record<string, unknown>;
}

/**
 * Parse raw localStorage JSON into an envelope. Handles both the new envelope
 * format and the legacy raw-state format (treats legacy ts as Date.now() per
 * the backward-compat spec).
 */
function parseEnvelope(raw: unknown): Envelope | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  // New envelope format
  if (data.v === ENVELOPE_VERSION && data.state && typeof data.state === 'object') {
    const ts = typeof data.ts === 'number' && data.ts > 0 ? data.ts : Date.now();
    return { v: ENVELOPE_VERSION, ts, state: data.state as Record<string, unknown> };
  }
  // Legacy raw-state format — treat ts as now (backward compat)
  return { v: ENVELOPE_VERSION, ts: Date.now(), state: data };
}

// ─── Per-key registry: tracks whether save is "armed" yet ───────────────────
const registry = new Map<string, { armed: boolean }>();

// ─── createAutoSave ─────────────────────────────────────────────────────────
/**
 * Subscribe to a Zustand store and auto-persist its state to localStorage as a
 * metadata envelope `{ v, ts, state }`. Returns a cleanup function. Safe to
 * call during SSR (no-ops on the server). Saves are SUPPRESSED until the key
 * is armed via `armAutoSave` or `restoreAutoSave`.
 */
export function createAutoSave<T>(
  store: unknown,
  key: string,
  options?: AutoSaveOptions
): () => void {
  const safeStore = store as AutoSaveStoreApi<T>;
  if (typeof window === 'undefined') return () => {};

  if (!registry.has(key)) {
    registry.set(key, { armed: false });
  }

  const excludeSet = new Set(options?.exclude ?? []);
  const maxBytes = options?.maxSize ?? 4 * 1024 * 1024; // 4 MB
  const debounceMs = options?.debounceMs ?? 500;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const save = () => {
    timer = null;
    const entry = registry.get(key);
    if (!entry?.armed) return; // suppressed until armed

    try {
      const state = safeStore.getState() as unknown as Record<string, unknown>;
      const serializable: Record<string, unknown> = {};
      for (const k of Object.keys(state)) {
        if (excludeSet.has(k)) continue;
        const v = state[k];
        if (typeof v === 'function') continue;
        serializable[k] = v;
      }
      // Wrap in metadata envelope — ts is used for "Draft from X ago" UI.
      const envelope: Envelope = { v: ENVELOPE_VERSION, ts: Date.now(), state: serializable };
      const json = JSON.stringify(envelope);
      if (json.length > maxBytes) return; // silent skip if too big
      localStorage.setItem(key, json);
    } catch (err) {
      // QuotaExceededError, private mode, circular ref — swallowed silently.
      logger.warn('auto-save', 'Failed to save draft to localStorage', err);
    }
  };

  const unsub = safeStore.subscribe(() => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(save, debounceMs);
  });

  return () => {
    if (timer) clearTimeout(timer);
    try { unsub(); } catch (err) { /* already unsubscribed */ logger.warn('auto-save', 'Unsubscribe failed', err); }
  };
}

// ─── restoreAutoSave ────────────────────────────────────────────────────────
export interface RestoreResult {
  /** True if at least one field was applied. */
  restored: boolean;
  /** The timestamp from the envelope (null if no draft or legacy-with-no-ts). */
  timestamp: number | null;
}

/**
 * Read a saved draft from localStorage, apply it to the store (merge mode),
 * and arm future saves. Returns `{ restored, timestamp }`.
 *
 * Backward compatible: legacy raw-state JSON (no envelope wrapper) is parsed
 * with `ts = Date.now()` (per spec — legacy data has no timestamp).
 */
export function restoreAutoSave<T>(
  store: AutoSaveStoreApi<T>,
  key: string,
  options?: AutoSaveOptions
): RestoreResult {
  if (typeof window === 'undefined') return { restored: false, timestamp: null };

  const entry = registry.get(key) ?? { armed: false };
  let restored = false;
  let timestamp: number | null = null;

  try {
    const json = localStorage.getItem(key);
    if (json) {
      const parsed = JSON.parse(json);
      const envelope = parseEnvelope(parsed);
      if (envelope) {
        timestamp = envelope.ts;
        // Migrate if envelope is older than current version and a migrate fn is provided.
        const migratedState =
          envelope.v < ENVELOPE_VERSION && options?.migrate
            ? options.migrate(envelope.state, envelope.v)
            : envelope.state;
        const excludeSet = new Set(options?.exclude ?? []);
        const toApply: Record<string, unknown> = {};
        for (const k of Object.keys(migratedState)) {
          if (excludeSet.has(k)) continue;
          const v = migratedState[k];
          if (typeof v === 'function') continue;
          toApply[k] = v;
        }
        if (Object.keys(toApply).length > 0) {
          store.setState(toApply as unknown as Partial<T>, false); // false = merge
          restored = true;
        }
      }
    }
  } catch (err) {
    logger.warn('auto-save', 'Failed to restore draft from localStorage', err);
    restored = false;
    timestamp = null;
  } finally {
    // Arm future saves REGARDLESS of whether a draft was found.
    entry.armed = true;
    registry.set(key, entry);
  }

  return { restored, timestamp };
}

// ─── peekAutoSave ───────────────────────────────────────────────────────────
export interface PeekResult {
  hasData: boolean;
  timestamp: number | null;
}

/**
 * Read localStorage metadata (timestamp + hasData) WITHOUT applying state or
 * arming saves. Used by the hook to decide whether to show the "Draft from X
 * ago" banner before the user chooses to restore.
 */
export function peekAutoSave(key: string): PeekResult {
  if (typeof window === 'undefined') return { hasData: false, timestamp: null };
  try {
    const json = localStorage.getItem(key);
    if (!json) return { hasData: false, timestamp: null };
    const parsed = JSON.parse(json);
    const envelope = parseEnvelope(parsed);
    if (envelope) return { hasData: true, timestamp: envelope.ts };
    return { hasData: false, timestamp: null };
  } catch (err) {
    logger.warn('auto-save', 'Failed to peek at saved draft', err);
    return { hasData: false, timestamp: null };
  }
}

// ─── armAutoSave ────────────────────────────────────────────────────────────
/**
 * Arm future auto-saves for a key WITHOUT applying any stored state. Used when
 * the user dismisses or clears the draft banner (so new work still saves) or
 * when no draft exists on mount.
 */
export function armAutoSave(key: string): void {
  const entry = registry.get(key) ?? { armed: false };
  entry.armed = true;
  registry.set(key, entry);
}

// ─── clearAutoSave ──────────────────────────────────────────────────────────
/** Remove a saved draft from localStorage (e.g. on "Start Fresh"). */
export function clearAutoSave(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(key);
  } catch (err) {
    /* ignore */
    logger.warn('auto-save', 'Failed to clear draft from localStorage', err);
  }
}


