'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useResolveScrollEl } from './scroll-container-context';

// ─── Reference-counted scroll lock ───────────────────────────────────────────
// Prevents the inner scroll container from scrolling while an overlay is open.
// Uses reference counting so that nested overlays (e.g. a dialog inside a drawer)
// don't accidentally unlock when the inner one closes.
//
// This targets the REAL scroll container (.overflow-y-auto div), NOT window/body,
// which is critical because the app's root has overflow:hidden.

const lockSet = new Set<string>(); // active lock IDs
let savedOverflow = '';
let savedOverscroll = '';

function applyLock(el: HTMLElement) {
  if (lockSet.size === 1) {
    // First lock — save and override
    savedOverflow = el.style.overflow;
    savedOverscroll = el.style.overscrollBehavior;
    el.style.overflow = 'hidden';
    el.style.overscrollBehavior = 'contain';
  }
}

function releaseLock(el: HTMLElement) {
  if (lockSet.size === 0) {
    // Last lock released — restore
    el.style.overflow = savedOverflow;
    el.style.overscrollBehavior = savedOverscroll;
  }
}

let lockCounter = 0;

/**
 * Hook that returns lock/unlock functions for the scroll container.
 *
 * Usage:
 *   const { lock, unlock } = useScrollLock();
 *   useEffect(() => {
 *     if (isOpen) lock();
 *     return () => unlock();
 *   }, [isOpen, lock, unlock]);
 *
 * Or use the convenience wrapper:
 *   useScrollLockOn(isOpen);
 */
export function useScrollLock() {
  const resolveEl = useResolveScrollEl();
  const lockIdRef = useRef<string | null>(null);

  const lock = useCallback(() => {
    if (lockIdRef.current) return; // already locked by this instance
    const el = resolveEl();
    if (!el) return;
    const id = `scroll-lock-${++lockCounter}`;
    lockIdRef.current = id;
    lockSet.add(id);
    applyLock(el);
  }, [resolveEl]);

  const unlock = useCallback(() => {
    const id = lockIdRef.current;
    if (!id) return;
    const el = resolveEl();
    lockSet.delete(id);
    lockIdRef.current = null;
    if (el) releaseLock(el);
  }, [resolveEl]);

  // Cleanup on unmount — if still locked, release
  useEffect(() => {
    return () => {
      const id = lockIdRef.current;
      if (!id) return;
      const el = resolveEl();
      lockSet.delete(id);
      lockIdRef.current = null;
      if (el) releaseLock(el);
    };
  }, [resolveEl]);

  return { lock, unlock };
}

/**
 * Convenience hook: locks scroll when `active` is true, unlocks on cleanup or
 * when `active` becomes false. Reference-counted — safe for nested overlays.
 */
export function useScrollLockOn(active: boolean) {
  const { lock, unlock } = useScrollLock();

  useEffect(() => {
    if (active) {
      lock();
    }
    return () => {
      if (active) unlock();
    };
  }, [active, lock, unlock]);
}
