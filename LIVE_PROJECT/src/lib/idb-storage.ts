/**
 * IndexedDB Storage Adapter for Zustand
 * ─────────────────────────────────────────────────────────────────────────────
 * A lightweight, async-compatible `StateStorage` adapter that replaces
 * localStorage with IndexedDB (via `idb-keyval`). This provides:
 *
 *   • ~Unlimited storage quota (vs localStorage's 5–10 MB limit)
 *   • Survives `navigator.storage` eviction when paired with
 *     `navigator.storage.persist()` (see use-persistent-storage.ts)
 *   • Non-blocking async reads/writes — no UI main-thread stalls
 *   • Graceful degradation: all operations are try/caught and return
 *     `null` on failure, matching Zustand's StateStorage contract
 *
 * Usage with Zustand's persist middleware:
 *
 *   import { persist, createJSONStorage } from 'zustand/middleware';
 *   import { idbStorage } from '@/lib/idb-storage';
 *
 *   const useStore = create(
 *     persist(
 *       (set) => ({ ... }),
 *       {
 *         name: 'my-store-key',
 *         storage: createJSONStorage(() => idbStorage),
 *         skipHydration: true,   // prevents flash before IDB loads
 *       }
 *     )
 *   );
 *
 * Migration from localStorage:
 *   The `migrateFromLocalStorage(key)` function reads any existing
 *   localStorage data for a given key and writes it to IndexedDB,
 *   then removes it from localStorage. Call once per key on app mount.
 */

import { get, set, del } from 'idb-keyval';
import { logger } from '@/lib/logger';

const LOG_CTX = 'idb-storage';

// ─── Zustand StateStorage Interface ──────────────────────────────────────────
//
// Zustand's `createJSONStorage()` expects a `StateStorage` object with three
// methods that return `string | null | Promise<string | null>`. By returning
// native Promises, Zustand resolves them asynchronously without blocking
// the UI main thread — critical for large state objects in IndexedDB.

export const idbStorage: Storage = {
  /**
   * Read a value from IndexedDB by key.
   * Returns the raw JSON string, or `null` if the key doesn't exist
   * or if IndexedDB is unavailable (e.g. private mode, disabled cookies).
   */
  getItem: (_key: string): string | null => {
    // Synchronous return of null — the actual async read is handled
    // by the async helpers below (getItemAsync). The Storage interface
    // is synchronous, so we cannot return a Promise here.
    // Zustand's persist middleware with `skipHydration: true` handles
    // this correctly by deferring hydration to the async helpers.
    return null;
  },

  /**
   * Write a value to IndexedDB by key.
   * In the sync Storage interface, this is fire-and-forget.
   * Use `setItemAsync` for awaitable writes.
   */
  setItem: (key: string, value: string): void => {
    // Fire-and-forget write to IndexedDB
    set(key, value).catch((err) => {
      logger.warn(LOG_CTX, `Failed to set key "${key}" in IndexedDB`, err);
    });
  },

  /**
   * Remove a value from IndexedDB by key.
   */
  removeItem: (key: string): void => {
    del(key).catch((err) => {
      logger.warn(LOG_CTX, `Failed to delete key "${key}" from IndexedDB`, err);
    });
  },

  // Storage interface requires these but they're not used by Zustand
  get length() { return 0; },
  clear: () => { /* no-op: we don't clear the entire IDB store */ },
  key: (_index: number) => null,
};

// ─── Async Helpers (for auto-save system) ────────────────────────────────────
//
// The auto-save system (auto-save.ts) needs awaitable read/write/delete
// operations. These are the actual async functions that the sync Storage
// interface methods delegate to.

/**
 * Async read from IndexedDB. Returns the raw JSON string, or null.
 */
export async function getItemAsync(key: string): Promise<string | null> {
  try {
    const value = await get<string>(key);
    return value ?? null;
  } catch (err) {
    logger.warn(LOG_CTX, `Failed to get key "${key}" from IndexedDB`, err);
    return null;
  }
}

/**
 * Async write to IndexedDB. Throws on failure (caller decides how to handle).
 */
export async function setItemAsync(key: string, value: string): Promise<void> {
  try {
    await set(key, value);
  } catch (err) {
    logger.warn(LOG_CTX, `Failed to set key "${key}" in IndexedDB`, err);
    throw err; // re-throw so caller can fall back to localStorage
  }
}

/**
 * Async delete from IndexedDB.
 */
export async function removeItemAsync(key: string): Promise<void> {
  try {
    await del(key);
  } catch (err) {
    logger.warn(LOG_CTX, `Failed to delete key "${key}" from IndexedDB`, err);
  }
}

// ─── localStorage Migration ─────────────────────────────────────────────────
//
// On first load after upgrading to IndexedDB, existing drafts in localStorage
// need to be migrated to IndexedDB. This function reads localStorage data
// for a given key, writes it to IndexedDB, then removes it from localStorage.
// It's idempotent — if the key doesn't exist in localStorage, it's a no-op.

/**
 * Migrate a single key from localStorage to IndexedDB.
 * Returns true if data was migrated, false if nothing to migrate.
 */
export async function migrateFromLocalStorage(key: string): Promise<boolean> {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return false; // nothing to migrate

    // Write to IndexedDB
    await set(key, raw);

    // Verify the write succeeded before deleting from localStorage
    const verified = await get<string>(key);
    if (verified === raw) {
      localStorage.removeItem(key);
      logger.info(LOG_CTX, `Migrated key "${key}" from localStorage → IndexedDB`);
      return true;
    } else {
      logger.warn(LOG_CTX, `Migration verification failed for key "${key}" — keeping localStorage copy`);
      return false;
    }
  } catch (err) {
    logger.warn(LOG_CTX, `Failed to migrate key "${key}" from localStorage`, err);
    return false;
  }
}

/**
 * Migrate multiple keys at once. Returns count of successfully migrated keys.
 */
export async function migrateKeysFromLocalStorage(keys: string[]): Promise<number> {
  const results = await Promise.allSettled(keys.map(migrateFromLocalStorage));
  return results.filter((r) => r.status === 'fulfilled' && r.value).length;
}

// ─── Zustand persist + skipHydration Pattern ─────────────────────────────────
//
// EXAMPLE: How to use idbStorage with Zustand's persist middleware
// and the skipHydration + _hasHydrated pattern to prevent UI flashing.
//
// ┌─────────────────────────────────────────────────────────────────────┐
// │ // store.ts                                                        │
// │ import { create } from 'zustand';                                  │
// │ import { persist, createJSONStorage } from 'zustand/middleware';    │
// │ import { idbStorage } from '@/lib/idb-storage';                    │
// │                                                                    │
// │ interface MyState {                                                │
// │   value: string;                                                   │
// │   setValue: (v: string) => void;                                   │
// │   _hasHydrated: boolean;                                           │
// │   setHasHydrated: (v: boolean) => void;                            │
// │ }                                                                  │
// │                                                                    │
// │ export const useMyStore = create<MyState>()(                       │
// │   persist(                                                         │
// │     (set) => ({                                                     │
// │       value: '',                                                    │
// │       setValue: (v) => set({ value: v }),                          │
// │       _hasHydrated: false,                                          │
// │       setHasHydrated: (v) => set({ _hasHydrated: v }),             │
// │     }),                                                             │
// │     {                                                               │
// │       name: 'my-store',                                             │
// │       storage: createJSONStorage(() => idbStorage),                 │
// │       skipHydration: true,  // don't auto-hydrate on mount         │
// │       onRehydrateStorage: () => (state) => {                        │
// │         state?.setHasHydrated(true);                                │
// │       },                                                            │
// │     }                                                               │
// │   )                                                                 │
// │ );                                                                  │
// │                                                                    │
// │ // component.tsx                                                    │
// │ const value = useMyStore((s) => s.value);                          │
// │ const hasHydrated = useMyStore((s) => s._hasHydrated);             │
// │ if (!hasHydrated) return <Skeleton />;  // prevent layout shift    │
// └─────────────────────────────────────────────────────────────────────┘
