'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useResolveScrollEl } from './scroll-container-context';

// ─── Reference-counted scroll lock ───────────────────────────────────────────
// Prevents the inner scroll container from scrolling while an overlay is open.
// Uses reference counting so that nested overlays (e.g. a dialog inside a drawer)
// don't accidentally unlock when the inner one closes.
//
// TWO layers (both always applied together on first lock):
//  1. The REAL scroll container (.overflow-y-auto div) gets overflow:hidden —
//     critical because the app's root shells scroll a nested div, not the body.
//  2. html + body get overflow:hidden as belt & braces — iOS Safari partially
//     ignores container-only locks (rubber-band chaining), and body-scrolled
//     pages (blog / utility pages) have no nested container at all, so without
//     layer 2 an overlay there could not freeze anything.
//
// Longhand (overflowX/overflowY) save/restore for html/body: restoring the
// shorthand would WIPE unrelated inline longhands set elsewhere (e.g.
// ContentPageShell's body.style.overflowY = 'hidden' on mount).

const lockSet = new Set<string>(); // active lock IDs
let savedOverflow = '';
let savedOverscroll = '';
let savedHtmlOverflowX = '';
let savedHtmlOverflowY = '';
let savedBodyOverflowX = '';
let savedBodyOverflowY = '';

function applyLock(el: HTMLElement | null) {
  if (lockSet.size === 1) {
    if (el) {
      // First lock — save and override the nested scroll container
      savedOverflow = el.style.overflow;
      savedOverscroll = el.style.overscrollBehavior;
      el.style.overflow = 'hidden';
      el.style.overscrollBehavior = 'contain';
    }
    // And freeze html/body (saved as longhands, restored as longhands)
    const html = document.documentElement;
    const body = document.body;
    savedHtmlOverflowX = html.style.overflowX;
    savedHtmlOverflowY = html.style.overflowY;
    savedBodyOverflowX = body.style.overflowX;
    savedBodyOverflowY = body.style.overflowY;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
  }
}

function releaseLock(el: HTMLElement | null) {
  if (lockSet.size === 0) {
    // Last lock released — restore everything
    if (el) {
      el.style.overflow = savedOverflow;
      el.style.overscrollBehavior = savedOverscroll;
    }
    const html = document.documentElement;
    const body = document.body;
    html.style.overflowX = savedHtmlOverflowX;
    html.style.overflowY = savedHtmlOverflowY;
    body.style.overflowX = savedBodyOverflowX;
    body.style.overflowY = savedBodyOverflowY;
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
    const id = `scroll-lock-${++lockCounter}`;
    lockIdRef.current = id;
    lockSet.add(id);
    applyLock(el); // el may be null — html/body layer still applies
  }, [resolveEl]);

  const unlock = useCallback(() => {
    const id = lockIdRef.current;
    if (!id) return;
    const el = resolveEl();
    lockSet.delete(id);
    lockIdRef.current = null;
    releaseLock(el);
  }, [resolveEl]);

  // Cleanup on unmount — if still locked, release
  useEffect(() => {
    return () => {
      const id = lockIdRef.current;
      if (!id) return;
      const el = resolveEl();
      lockSet.delete(id);
      lockIdRef.current = null;
      releaseLock(el);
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
