/**
 * Auto-Save Utility — Universal Draft Persistence for Every Tool
 * ─────────────────────────────────────────────────────────────────────────────
 * A tiny, framework-agnostic helper that gives ANY Zustand store automatic
 * draft saving via IndexedDB (primary) + localStorage (fallback) with
 * one-click restore on next visit.
 *
 * Storage Architecture (v2 — Enterprise Grade):
 * ────────────────────────────────────────────
 *   PRIMARY:   IndexedDB (via idb-keyval) — unlimited quota, survives
 *              eviction when paired with navigator.storage.persist().
 *   FALLBACK:  localStorage — 5-10 MB limit, but synchronous reads
 *              provide instant fallback if IndexedDB is unavailable.
 *   WRITE:     Dual-write on every save — both storages are kept in sync.
 *   READ:      IndexedDB first → localStorage fallback → null.
 *   MIGRATION: On first IDB read, if IDB is empty but localStorage has
 *              data, it's automatically migrated to IDB.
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
 *                     writes it to BOTH IndexedDB and localStorage.
 *                     QuotaExceededError / oversize / stringify failures are
 *                     swallowed SILENTLY. Saving stays DISARMED until
 *                     `armAutoSave` / `restoreAutoSave` is called — this
 *                     prevents the initial empty state from overwriting a
 *                     saved draft before the tool's component has had a
 *                     chance to decide whether to restore it.
 *
 *   restoreAutoSave → async. Reads IndexedDB for the key (falls back to
 *                     localStorage for migration/compat), parses the
 *                     envelope (or legacy raw-state format for backward
 *                     compat), applies the saved fields through
 *                     `store.setState(merged, false)` (the `false` flag
 *                     means "do not replace" — it merges, so setters +
 *                     functions defined by `create()` are preserved).
 *                     Then ARMS future saves. Returns
 *                     `{ restored, timestamp }` so the caller can show
 *                     "Draft from X ago" and toast.
 *
 *   peekAutoSave    → async. Reads storage metadata ONLY (timestamp +
 *                     hasData) WITHOUT applying state or arming. Used by
 *                     the hook to decide whether to show the "Draft from
 *                     X ago" banner before the user chooses to restore.
 *
 *   armAutoSave     → arms future saves for a key WITHOUT applying
 *                     state. Used when the user dismisses/clears the
 *                     draft banner (so new work still auto-saves) or
 *                     when no draft exists.
 *
 * Offline + zero-server
 * ─────────────────────
 *   100% browser-based. Works offline (IndexedDB and localStorage survive
 *   tab close / reload). Zero network calls. Silent fail on private mode /
 *   quota / full disk — the tool keeps working, it just won't persist.
 */

import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { getItemAsync, setItemAsync, removeItemAsync } from '@/lib/idb-storage';

const LOG_CTX = 'auto-save';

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

// ─── syncServerSnapshot — SSR-correct store initialization (DEPLOY FIX) ─────
/**
 * Initialize a zustand store for the CURRENT page so the server-rendered
 * static export shows the right view.
 *
 * ROOT CAUSE (2026-12-09): zustand v5's `useStore` implements React's
 * useSyncExternalStore server snapshot as `api.getInitialState()` — the
 * FROZEN initial-state object captured once at `create()` time. Any store
 * initialization performed during a render pass (AppPageShell's sync-init
 * setting mode/category/step per route) was therefore INVISIBLE to every
 * `useStore(selector)` hook on the server: the static export baked the
 * default 'home' view (PremiumHomePage + full tool catalog + PremiumFooter,
 * ~450 KB) into ALL ~1,971 pages → ~1.2 GB deployments → Cloudflare Pages
 * "Failed to publish assets". (Note: `create()` does
 * `Object.assign(useBoundStore, api)`, so patching the hook's
 * getInitialState only replaces a COPY — the internal closures keep using
 * the original vanilla api whose getInitialState returns the frozen object.)
 *
 * FIX: `Object.assign` onto the frozen initial-state object itself. It is
 * the exact object `api.getInitialState()` returns, so:
 *   - server render (Fizz getServerSnapshot) sees the patched values,
 *   - client HYDRATION (also getServerSnapshot) sees the same values →
 *     zero hydration mismatch,
 *   - post-hydration reactivity is untouched (subscribe + getState path),
 *     where the plain `setState` below applies the same values.
 *
 * Deterministic sequencing: static export renders pages sequentially in one
 * worker, so callers must reset every field they depend on (see
 * AppPageShell's sync-init) — stale values from a previously rendered page
 * would otherwise leak into the next page.
 */
export function syncServerSnapshot<T extends object>(
  store: unknown,
  patch: Partial<T>
): void {
  const s = store as {
    setState: (partial: Partial<T> | ((prev: T) => Partial<T>), replace?: boolean) => void;
    getInitialState: () => T;
  };
  try {
    // 1) Server snapshot + client hydration snapshot (frozen initial state).
    const initialState = s.getInitialState();
    if (initialState && typeof initialState === 'object') {
      Object.assign(initialState, patch);
    }
  } catch {
    /* never break a render for the snapshot patch */
  }
  // 2) Live store state — post-hydration reactivity + imperative readers.
  s.setState(patch as Partial<T> | ((prev: T) => Partial<T>));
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
 * Parse raw JSON into an envelope. Handles both the new envelope format
 * and the legacy raw-state format (treats legacy ts as Date.now() per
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

// ─── Dual-Storage Read Helper ───────────────────────────────────────────────
//
// Reads from IndexedDB first. If IDB returns null, falls back to localStorage
// (for migration from older versions that only used localStorage).
// If localStorage has data but IDB doesn't, migrates the data to IDB.

async function dualRead(key: string): Promise<string | null> {
  // Try IndexedDB first (primary storage)
  try {
    const idbData = await getItemAsync(key);
    if (idbData !== null) return idbData;
  } catch (err) {
    logger.warn(LOG_CTX, 'IndexedDB read failed, falling back to localStorage', err);
  }

  // Fallback: try localStorage (migration / compat / IDB unavailable)
  try {
    const lsData = localStorage.getItem(key);
    if (lsData !== null) {
      // Migrate: write to IndexedDB for future reads, then remove from
      // localStorage to free space. We do NOT await the migration — it
      // can complete in the background. The data is already available.
      setItemAsync(key, lsData).then(() => {
        try { localStorage.removeItem(key); } catch { /* ignore */ }
        logger.info(LOG_CTX, `Migrated "${key}" from localStorage → IndexedDB on read`);
      }).catch(() => { /* migration failed — localStorage data still works this session */ });
      return lsData;
    }
  } catch (err) {
    logger.warn(LOG_CTX, 'localStorage fallback read failed', err);
  }

  return null;
}

// ─── Dual-Storage Write Helper ──────────────────────────────────────────────
//
// Writes to BOTH IndexedDB (primary) and localStorage (fallback).
// If IndexedDB fails, localStorage still has a copy (and vice versa).
// Neither failure blocks the other.

async function dualWrite(key: string, json: string): Promise<void> {
  // Write to IndexedDB (primary)
  let idbOk = false;
  try {
    await setItemAsync(key, json);
    idbOk = true;
  } catch (err) {
    logger.warn(LOG_CTX, 'IndexedDB write failed', err);
  }

  // Write to localStorage (fallback) — always attempt, even if IDB succeeded
  // This ensures localStorage stays in sync as a safety net.
  try {
    localStorage.setItem(key, json);
  } catch (err) {
    // QuotaExceededError — if IDB succeeded, this is non-critical.
    // If IDB also failed, the save is lost (but we already logged warnings).
    if (!idbOk) {
      logger.warn(LOG_CTX, 'Both IDB and localStorage writes failed — draft may be lost', err);
    }
  }
}

// ─── Dual-Storage Delete Helper ─────────────────────────────────────────────

async function dualDelete(key: string): Promise<void> {
  // Delete from IndexedDB
  try {
    await removeItemAsync(key);
  } catch (err) {
    logger.warn(LOG_CTX, 'IndexedDB delete failed', err);
  }

  // Delete from localStorage
  try {
    localStorage.removeItem(key);
  } catch (err) {
    logger.warn(LOG_CTX, 'localStorage delete failed', err);
  }
}

// ─── Per-key registry: tracks whether save is "armed" yet ───────────────────
const registry = new Map<string, { armed: boolean }>();

// ─── H1: Sensitive-field redaction (privacy protection) ───────────────────────
//
// Auto-save writes the Zustand store state to BOTH IndexedDB AND localStorage.
// For a QR generator this means WiFi passwords, vCard phone numbers/emails,
// UPI payment IDs, scanned QR content (camera capture), and decoder-uploaded
// images (data URLs) end up on disk in PLAINTEXT, even when
// `navigator.storage.persist()` is requested (persist() only guarantees the
// browser won't evict the origin's storage — it does NOT encrypt at rest).
//
// Mitigation: never persist those sensitive fields. We replace them with a
// placeholder string and skip applying them on restore (so the in-memory
// store keeps its current — usually empty — value rather than showing
// "[not persisted for privacy]" to the user). Non-sensitive UI / visual
// settings (colors, size, dot style, frame, logo position, ECC level, etc.)
// are still saved so the user's customization survives the next visit.
const PRIVACY_PLACEHOLDER = '[not persisted for privacy]';

// Field names that are ALWAYS sensitive regardless of QR type.
// `ssid` / `password`        → WiFi QR data
// `scanHistory`              → decoded QR content from the camera
// `originalImage`            → decoder uploaded image (data URL of user's photo)
const ALWAYS_SENSITIVE_FIELDS = new Set<string>([
  'ssid',
  'password',
  'scanHistory',
  'originalImage',
]);

// QR types whose `text`/`data` payload embeds personal/financial information.
// Keys are normalized (lowercase, non-alphanumerics stripped) before lookup.
const SENSITIVE_QR_TYPES = new Set<string>([
  'wifi',
  'vcard',
  'upi',
  'email',
  'emailaddress',
  'mailto',
  'sms',
  'phone',
  'phonenumber',
  'tel',
]);

function isSensitiveQrType(type: unknown): boolean {
  if (typeof type !== 'string') return false;
  const normalized = type.toLowerCase().replace(/[^a-z0-9]/g, '');
  return SENSITIVE_QR_TYPES.has(normalized);
}

/**
 * H1: Replace sensitive data fields with a privacy placeholder before
 * serialization. The placeholder is NOT applied to the in-memory store
 * (the save path works on a clone); restore skips placeholder values so
 * the in-memory store keeps whatever it already had. Non-sensitive
 * fields (colors, sizes, dot style, frame, logo position, ECC level,
 * etc.) are preserved as before.
 *
 * NB: This is a SHALLOW pass over top-level store keys. It deliberately
 * does NOT recurse — Zustand stores in this codebase keep the sensitive
 * values directly at the top level (ssid/password on the WiFi store,
 * scanHistory on the scanner store, originalImage on the decoder store,
 * text/data on the main QR generator + customize + bulk stores). If a
 * future store nests sensitive data inside a sub-object, that sub-object
 * must be added to ALWAYS_SENSITIVE_FIELDS by name instead.
 */
function redactSensitiveFields(state: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  // The QR "type" can live under different keys depending on the store
  // (qr-store, customize-store, bulk-store, etc.). Probe a few likely ones.
  const type =
    state.type ?? state.qrType ?? state.qrDataType ?? state.selectedType ?? state.contentType;
  const payloadIsSensitive = isSensitiveQrType(type);

  for (const k of Object.keys(state)) {
    if (ALWAYS_SENSITIVE_FIELDS.has(k)) {
      out[k] = PRIVACY_PLACEHOLDER;
      continue;
    }
    if ((k === 'text' || k === 'data') && payloadIsSensitive) {
      out[k] = PRIVACY_PLACEHOLDER;
      continue;
    }
    out[k] = state[k];
  }
  return out;
}

// ─── createAutoSave ─────────────────────────────────────────────────────────
/**
 * Subscribe to a Zustand store and auto-persist its state to IndexedDB
 * (primary) + localStorage (fallback) as a metadata envelope
 * `{ v, ts, state }`. Returns a cleanup function. Safe to call during SSR
 * (no-ops on the server). Saves are SUPPRESSED until the key is armed
 * via `armAutoSave` or `restoreAutoSave`.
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

  // One-shot user notifications (audit C-1): these failure paths used to be
  // fully silent — the user closed the tab believing their work was saved.
  // Notify ONCE per page load per failure class; never spam on the debounce.
  let sizeNotified = false;
  let writeNotified = false;
  let serializeNotified = false;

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
      // H1: Replace sensitive data (WiFi passwords, vCard phone/email,
      // UPI payment IDs, scan history, decoder uploaded image data URL,
      // and the `text`/`data` payload of sensitive QR types) with a
      // privacy placeholder so it is never written to disk in plaintext.
      // Non-sensitive UI/visual settings are preserved.
      const redacted = redactSensitiveFields(serializable);
      // Wrap in metadata envelope — ts is used for "Draft from X ago" UI.
      const envelope: Envelope = { v: ENVELOPE_VERSION, ts: Date.now(), state: redacted };
      const json = JSON.stringify(envelope);
      if (json.length > maxBytes) {
        if (!sizeNotified) {
          sizeNotified = true;
          toast.warning('Draft too large to auto-save', {
            id: `autosave-size-${key}`,
            description: `Your work exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB auto-save limit, so it will not be restored on reload. Use Download / Export to keep a copy.`,
          });
        }
        return;
      }

      // Dual-write: IndexedDB (primary) + localStorage (fallback).
      // Fire-and-forget — the save is best-effort and we don't want to
      // block the debounced timer callback with awaits.
      dualWrite(key, json).catch((err) => {
        logger.warn(LOG_CTX, 'Dual-write save failed', err);
        if (!writeNotified) {
          writeNotified = true;
          toast.error('Auto-save failed', {
            id: `autosave-write-${key}`,
            description: 'Your draft could not be saved (storage unavailable or full). Download your work to avoid losing it.',
          });
        }
      });
    } catch (err) {
      // Stringify failure, circular ref — surfaced to the user once.
      logger.warn(LOG_CTX, 'Failed to serialize draft for save', err);
      if (!serializeNotified) {
        serializeNotified = true;
        toast.error('Auto-save failed', {
          id: `autosave-serialize-${key}`,
          description: 'Your draft could not be serialized. Download your work to avoid losing it.',
        });
      }
    }
  };

  const unsub = safeStore.subscribe(() => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(save, debounceMs);
  });

  return () => {
    if (timer) clearTimeout(timer);
    try { unsub(); } catch (err) { /* already unsubscribed */ logger.warn(LOG_CTX, 'Unsubscribe failed', err); }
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
 * Read a saved draft from IndexedDB (primary) / localStorage (fallback),
 * apply it to the store (merge mode), and arm future saves.
 * Returns `{ restored, timestamp }`.
 *
 * ASYNC: This function is now async because IndexedDB reads are asynchronous.
 * Callers must `await` the result.
 *
 * Backward compatible: legacy raw-state JSON (no envelope wrapper) is parsed
 * with `ts = Date.now()` (per spec — legacy data has no timestamp).
 * Also backward compatible: if IndexedDB is empty but localStorage has data
 * (from a previous version), the data is automatically migrated to IDB.
 */
export async function restoreAutoSave<T>(
  store: AutoSaveStoreApi<T>,
  key: string,
  options?: AutoSaveOptions
): Promise<RestoreResult> {
  if (typeof window === 'undefined') return { restored: false, timestamp: null };

  const entry = registry.get(key) ?? { armed: false };
  let restored = false;
  let timestamp: number | null = null;

  try {
    const json = await dualRead(key);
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
          // H1: Don't restore fields that were redacted to the privacy
          // placeholder on save. The in-memory store keeps whatever it
          // already had (typically an empty string / empty array) instead
          // of getting "[not persisted for privacy]" stamped into the UI.
          if (v === PRIVACY_PLACEHOLDER) continue;
          toApply[k] = v;
        }
        if (Object.keys(toApply).length > 0) {
          store.setState(toApply as unknown as Partial<T>, false); // false = merge
          restored = true;
        }
      }
    }
  } catch (err) {
    logger.warn(LOG_CTX, 'Failed to restore draft', err);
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
 * Read storage metadata (timestamp + hasData) WITHOUT applying state or
 * arming saves. Used by the hook to decide whether to show the "Draft from
 * X ago" banner before the user chooses to restore.
 *
 * ASYNC: This function is now async because IndexedDB reads are asynchronous.
 * Callers must `await` the result.
 */
export async function peekAutoSave(key: string): Promise<PeekResult> {
  if (typeof window === 'undefined') return { hasData: false, timestamp: null };
  try {
    const json = await dualRead(key);
    if (!json) return { hasData: false, timestamp: null };
    const parsed = JSON.parse(json);
    const envelope = parseEnvelope(parsed);
    if (envelope) return { hasData: true, timestamp: envelope.ts };
    return { hasData: false, timestamp: null };
  } catch (err) {
    logger.warn(LOG_CTX, 'Failed to peek at saved draft', err);
    return { hasData: false, timestamp: null };
  }
}

// ─── armAutoSave ────────────────────────────────────────────────────────────
/**
 * Arm future auto-saves for a key WITHOUT applying any stored state. Used when
 * the user dismisses or clears the draft banner (so new work still auto-saves)
 * or when no draft exists on mount.
 */
export function armAutoSave(key: string): void {
  const entry = registry.get(key) ?? { armed: false };
  entry.armed = true;
  registry.set(key, entry);
}

// ─── clearAutoSave ──────────────────────────────────────────────────────────
/**
 * Remove a saved draft from both IndexedDB and localStorage (e.g. on
 * "Start Fresh").
 *
 * ASYNC: This function is now async because IndexedDB deletes are asynchronous.
 * However, callers that don't need to await can fire-and-forget.
 */
export async function clearAutoSave(key: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await dualDelete(key);
  } catch (err) {
    logger.warn(LOG_CTX, 'Failed to clear draft', err);
  }
}
