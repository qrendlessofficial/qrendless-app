'use client';

/**
 * useAutoSaveRestore — Universal Persistence Hook (v2 — Async IndexedDB)
 * ─────────────────────────────────────────────────────────────────────────────
 * Upgraded from a void toast-firing hook to a rich API that the
 * `ToolPersistenceUI` wrapper consumes. On mount it PEEKS at the saved draft
 * (doesn't auto-apply) so the user can choose Restore / Dismiss / Start Fresh.
 * Also checks for a shared design in the URL (`?d=...`) and applies it if
 * present (takes precedence over the draft).
 *
 * v2 CHANGES (IndexedDB migration):
 *   • peekAutoSave and restoreAutoSave are now async (IndexedDB reads).
 *   • The mount-effect awaits the async peek before setting draftAge.
 *   • restoreDraft now returns Promise<boolean> (callers may fire-and-forget).
 *   • clearDraft is fire-and-forget (async delete is non-blocking).
 *   • No UI changes — the hook still returns the same PersistenceApi shape.
 *
 * Usage (inside the `PersistentTool` wrapper in the router):
 *
 *   const persistence = useAutoSaveRestore(useMyStore, 'qrendless-autosave-mytool', {
 *     toolKey: 'single',
 *   });
 *   // persistence.draftAge           → "2 hours ago" | null
 *   // persistence.restoreDraft()     → Promise<boolean> (applies state + arms)
 *   // persistence.dismissDraft()     → void  (arms, hides banner)
 *   // persistence.clearDraft()       → void  (deletes storage + arms)
 *   // persistence.sharedDesignLoaded → boolean
 *   // persistence.dismissSharedDesign() → void
 *   // persistence.triggerReset()     → void  (dispatches TOOL_RESET_TRIGGER)
 *
 * Combined with `createAutoSave(useMyStore, key)` in the store file, this gives
 * any tool — existing or future — full persistence + 5 UI features in ONE line.
 * Works offline, zero server calls, silent fail on quota/private mode.
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  restoreAutoSave,
  peekAutoSave,
  armAutoSave,
  clearAutoSave,
  type AutoSaveStoreApi,
  type AutoSaveOptions,
} from '@/lib/auto-save';
import { parseShareLink, addHistory, generateToolPreview } from '@/lib/tool-collections';
import { logger } from '@/lib/logger';

export interface PersistenceApi {
  /** Human-readable age of the saved draft, or null if no draft. */
  draftAge: string | null;
  /** Apply the saved draft to the store + arm future saves. Returns Promise<boolean> —
   *  true if applied. Callers may fire-and-forget if they don't need the result. */
  restoreDraft: () => Promise<boolean>;
  /** Arm future saves + hide the draft banner (state NOT applied). */
  dismissDraft: () => void;
  /** Delete the saved draft from storage (IDB + localStorage) + arm + hide banner.
   *  Fire-and-forget — the async delete is non-blocking. */
  clearDraft: () => void;
  /** True if a shared design was loaded from the URL on mount. */
  sharedDesignLoaded: boolean;
  /** Hide the "shared design loaded" banner. */
  dismissSharedDesign: () => void;
  /** Dispatch a window event that ToolPersistenceUI listens for to show the reset modal. */
  triggerReset: () => void;
}

// ─── Relative time helper ───────────────────────────────────────────────────
function getRelativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} minute${min === 1 ? '' : 's'} ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hour${hr === 1 ? '' : 's'} ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day} day${day === 1 ? '' : 's'} ago`;
  const wk = Math.floor(day / 7);
  if (wk < 5) return `${wk} week${wk === 1 ? '' : 's'} ago`;
  const mo = Math.floor(day / 30);
  return `${mo} month${mo === 1 ? '' : 's'} ago`;
}

export function useAutoSaveRestore(
  store: AutoSaveStoreApi<unknown>,
  key: string,
  options?: AutoSaveOptions
): PersistenceApi {
  // StrictMode double-invoke guard — restore/peek runs only once.
  const didInit = useRef(false);
  const [draftAge, setDraftAge] = useState<string | null>(null);
  const [sharedDesignLoaded, setSharedDesignLoaded] = useState(false);

  // ── Stabilize the options object ──
  // `options` is typically passed as an inline literal `{ toolKey }` from the
  // caller, which creates a NEW object reference on every render. Without
  // stabilization, all useCallback hooks below ([store, key, options]) would
  // recreate their functions on every render, causing the entire `persistence`
  // object to change identity on every render. This ref keeps the options
  // reference stable so callbacks (and the persistence object) stay stable.
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;

    // v14: Skip draft restore for ALL QR tool pages (not just root)
    // Draft restore banner blocks the category grid and causes stuck/blank
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    const isToolPage = pathname.startsWith('/qr-generator/') || pathname.startsWith('/bulk-qr/') || pathname.startsWith('/qr-customize/');
    if (isToolPage) {
      return; // Skip draft restore on all tool pages
    }

    // ── 1. Check for a shared design in the URL (?d=...) ──
    // Share links take precedence over saved drafts — the user explicitly
    // opened a shared design, so we apply it and skip draft restore.
    try {
      const sharedState = parseShareLink();
      if (sharedState && typeof sharedState === 'object') {
        store.setState(sharedState as Partial<unknown>, false); // merge into store
        // eslint-disable-next-line react-hooks/set-state-in-effect -- legitimate one-time sync with URL params on mount (share-link load)
        setSharedDesignLoaded(true);
        armAutoSave(key); // arm so future changes save over the shared state
        // Record in history for future reference.
        if (optionsRef.current?.toolKey) {
          try {
            addHistory(
              optionsRef.current.toolKey,
              sharedState,
              generateToolPreview(optionsRef.current.toolKey, sharedState)
            );
          } catch (err) {
            /* history is best-effort */
            logger.warn('state-restore', 'Failed to add shared design to history', err);
          }
        }
        return; // skip draft peek — share link wins
      }
    } catch (err) {
      /* share-link parse failure — fall through to draft peek */
      logger.warn('state-restore', 'Failed to parse share link', err);
    }

    // ── 2. Peek at saved draft (read metadata, DON'T apply, DON'T arm) ──
    // The user must click "Restore" to apply. We don't arm yet so the initial
    // empty state can't overwrite the draft before the user decides.
    //
    // ASYNC: peekAutoSave now reads from IndexedDB first (async), then
    // falls back to localStorage. We await the result in this effect.
    const peekDraft = async () => {
      try {
        const peek = await peekAutoSave(key);
        if (peek.hasData && peek.timestamp) {
          setDraftAge(getRelativeTime(peek.timestamp));
          // Intentionally NOT arming — restoreDraft/dismissDraft/clearDraft arm.
        } else {
          // No draft — arm immediately so new work saves.
          armAutoSave(key);
        }
      } catch (err) {
        logger.warn('state-restore', 'Failed to peek at saved draft', err);
        armAutoSave(key); // arm on error to be safe
      }
    };

    peekDraft();
  }, []);

  // v14: Auto-dismiss draft on tool pages — NEVER show the banner
  useEffect(() => {
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    const isToolPage = pathname.startsWith('/qr-generator/') || pathname.startsWith('/bulk-qr/') || pathname.startsWith('/qr-customize/');
    if (isToolPage && draftAge) {
      // Use microtask to avoid synchronous setState in effect
      queueMicrotask(() => {
        setDraftAge(null);
        armAutoSave(key);
      });
    }
  }, [draftAge, key]);

  // ── restoreDraft: apply state + arm (async) ──
  const restoreDraft = useCallback(async (): Promise<boolean> => {
    try {
      const result = await restoreAutoSave(store, key, optionsRef.current);
      setDraftAge(null); // banner dismissed — draft is now applied
      return result.restored;
    } catch (err) {
      logger.warn('state-restore', 'Failed to restore draft', err);
      armAutoSave(key);
      setDraftAge(null);
      return false;
    }
  }, [store, key]);

  // ── dismissDraft: arm (no apply) + hide banner ──
  const dismissDraft = useCallback(() => {
    armAutoSave(key);
    setDraftAge(null);
  }, [key]);

  // ── clearDraft: delete storage (IDB + localStorage) + arm + hide banner ──
  // Fire-and-forget — the async clearAutoSave is non-blocking.
  const clearDraft = useCallback(() => {
    clearAutoSave(key).catch((err) => {
      logger.warn('state-restore', 'Failed to clear draft', err);
    });
    armAutoSave(key); // arm so future changes save as a NEW draft
    setDraftAge(null);
  }, [key]);

  // ── dismissSharedDesign: hide the blue banner ──
  const dismissSharedDesign = useCallback(() => {
    setSharedDesignLoaded(false);
  }, []);

  // ── triggerReset: dispatch event for ToolPersistenceUI ──
  const triggerReset = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('TOOL_RESET_TRIGGER'));
    }
  }, []);

  return {
    draftAge,
    restoreDraft,
    dismissDraft,
    clearDraft,
    sharedDesignLoaded,
    dismissSharedDesign,
    triggerReset,
  };
}

export default useAutoSaveRestore;
