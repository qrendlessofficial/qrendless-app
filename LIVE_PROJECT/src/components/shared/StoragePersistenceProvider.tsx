'use client';

/**
 * StoragePersistenceInit — Client Component Wrapper
 * ─────────────────────────────────────────────────────────────────────────────
 * A thin client component that calls the `usePersistentStorage` hook.
 * This is needed because `layout.tsx` is a server component and cannot
 * call hooks directly. We mount this once in the layout body to request
 * persistent storage from the browser on every app load.
 *
 * This component renders NOTHING — it's a pure side-effect mount.
 */

import { usePersistentStorage } from '@/hooks/use-persistent-storage';

export function StoragePersistenceInit() {
  usePersistentStorage();
  return null;
}
