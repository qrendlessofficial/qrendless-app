/**
 * usePersistentStorage — Request Durable Storage via navigator.storage.persist()
 * ─────────────────────────────────────────────────────────────────────────────
 * A React hook that requests the browser to grant "persistent storage" status
 * to the origin's storage bucket (IndexedDB, Cache Storage, localStorage).
 *
 * WHY THIS MATTERS:
 *   Without persistent storage, browsers classify origin data as "best-effort"
 *   and may silently evict it under storage pressure (e.g., disk > 80% full).
 *   This would destroy all auto-saved QR code drafts, customization state,
 *   and the Workbox precache — effectively breaking offline mode.
 *
 *   With persistent storage granted, the browser treats the origin's data as
 *   "persistent" and will NOT evict it without explicit user consent.
 *   (Chrome shows a "Site storage will be cleared" dialog before eviction.)
 *
 * HOW IT WORKS:
 *   • navigator.storage.persist() returns a Promise<boolean>.
 *   • If `true`  → storage is now persistent (survives pressure).
 *   • If `false` → storage is still "best-effort" (may be evicted).
 *   • The browser's decision is automatic — it typically grants persistence
 *     if the site has been added to home screen, has frequent interaction,
 *     or has granted notifications permission.
 *
 * SAFETY:
 *   • Never throws — all errors are caught silently.
 *   • Never delays app mounting — the request is fire-and-forget.
 *   • Never returns a blocking UI state — no spinner or modal needed.
 *   • Only runs in browser context (SSR-safe).
 *   • Only requests once per session (sessionStorage guard).
 *
 * Usage (in root layout or a top-level provider):
 *
 *   import { usePersistentStorage } from '@/hooks/use-persistent-storage';
 *   function App() {
 *     usePersistentStorage();
 *     return <MyApp />;
 *   }
 */

'use client';

import { useEffect } from 'react';

const SESSION_KEY = 'qrendless-storage-persist-requested';

export function usePersistentStorage(): void {
  useEffect(() => {
    // ── SSR Guard ──────────────────────────────────────────────────────
    if (typeof window === 'undefined') return;

    // ── API Availability Check ─────────────────────────────────────────
    // navigator.storage.persist() is only available in secure contexts
    // (HTTPS or localhost). In HTTP or older browsers, it doesn't exist.
    if (
      !('navigator' in window) ||
      !navigator.storage ||
      typeof navigator.storage.persist !== 'function'
    ) {
      return;
    }

    // ── Once-Per-Session Guard ─────────────────────────────────────────
    // Don't re-request on every re-render or navigation. The browser's
    // decision is sticky (once granted, it persists across sessions).
    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') return;
    } catch {
      // sessionStorage can throw in private mode — proceed anyway
    }

    // ── Request Persistent Storage ─────────────────────────────────────
    const requestPersistence = async () => {
      try {
        const granted = await navigator.storage.persist!();

        if (granted) {
          // eslint-disable-next-line no-console -- intentional developer log
          console.log('✅ Storage Persisted — offline data is protected from browser eviction');
        } else {
          // eslint-disable-next-line no-console -- intentional developer log
          console.warn('⚠️ Temporary Storage — data may be evicted under storage pressure');
        }

        // Mark as requested for this session
        try {
          sessionStorage.setItem(SESSION_KEY, '1');
        } catch {
          // Ignore — private mode or quota error
        }
      } catch (err) {
        // Non-fatal — the site still works, it just won't be protected
        // from eviction. This can happen if:
        //   • The browser is in a restricted context
        //   • Storage access is blocked by permissions policy
        //   • The browser doesn't support the API (older Safari)
        // eslint-disable-next-line no-console -- intentional developer log
        console.warn('⚠️ Storage persistence request failed:', err);
      }
    };

    // Fire-and-forget — never block React rendering or hydration
    requestPersistence();
  }, []);
}

/**
 * Check if storage is currently persistent (non-hook, utility function).
 * Useful for debugging or conditional logic outside React components.
 */
export async function isStoragePersistent(): Promise<boolean | null> {
  if (typeof window === 'undefined') return null;
  if (!navigator.storage?.persisted) return null;
  try {
    return await navigator.storage.persisted();
  } catch {
    return null;
  }
}

/**
 * Get storage usage statistics (non-hook, utility function).
 * Returns { usage, quota } in bytes, or null if unavailable.
 */
export async function getStorageEstimate(): Promise<{
  usage: number;
  quota: number;
  usagePercent: string;
} | null> {
  if (typeof window === 'undefined') return null;
  if (!navigator.storage?.estimate) return null;
  try {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    return {
      usage,
      quota,
      usagePercent: quota > 0 ? `${((usage / quota) * 100).toFixed(1)}%` : '0%',
    };
  } catch {
    return null;
  }
}
