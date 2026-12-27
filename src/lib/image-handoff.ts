/**
 * Image Handoff — carries the user's loaded image between image tools.
 *
 * Owner requirement: switching tools via the image dashboard sidebar must NOT
 * close the workspace. The main preview (the loaded image) stays — only the
 * settings section swaps to the newly selected tool. This store makes the
 * image follow the user:
 *
 *   1. Every image tool publishes the file it accepted into this store
 *      (`setImageHandoff`) right after its own validation passes.
 *   2. When the user hops to another image tool through the dashboard rail
 *      (one-shot imgDashNav marker set by ImageToolNavRail), the target tool
 *      adopts the carried file on mount (`useAdoptImageHandoff`) by feeding it
 *      through its own normal load path — identical validation, identical
 *      state shape, zero engine changes.
 *
 * Transport: sessionStorage + a blob: object URL.
 *   • sessionStorage is shared by every route bundle — dev Turbopack and
 *     production alike may duplicate the module per page, so a module-level
 *     singleton alone is NOT a reliable transport (adopting tool would read
 *     an empty copy). sessionStorage is global to the tab.
 *   • The payload keeps a blob: URL of the file (created here, owned by this
 *     module) instead of a base64 data URL: write is fully synchronous (no
 *     race between "publish" and "adopt"), and the JSON stays tiny (well
 *     under the ~5 MB sessionStorage quota regardless of image size).
 *   • blob: URLs remain fetchable across client-side navigation (the SPA
 *     document never unloads during Next.js route changes). A hard refresh
 *     kills the blob — and the dashboard flow naturally starts clean then.
 *   • Adoption re-validates the reconstructed File through the target tool's
 *     own load path, so a corrupt/expired handoff can never bypass checks.
 *
 * Adoption is session-gated via resolveDashboardArrival(): direct visits,
 * hub/SiteNav/related links and crawlers never adopt anything — and any
 * stale dashboard flag is cleared so the landing renders (SSR untouched).
 */

'use client';

import { useEffect, useRef } from 'react';
import { resolveDashboardArrival } from '@/lib/image-dashboard';

const KEY = 'imgHandoff';

/** Handoff expires after 15 minutes of idle hopping between tools. */
const HANDOFF_TTL_MS = 15 * 60 * 1000;

type HandoffPayload = {
  /** blob: object URL owned by this module. */
  u: string;
  /** File name. */
  n: string;
  /** MIME type. */
  t: string;
  /** Byte size (integrity check on adopt). */
  s: number;
  /** Date.now() when published. */
  at: number;
};

let ownedUrl: string | null = null;

/** Publish the accepted file so the next image tool can adopt it. */
export function setImageHandoff(file: File): void {
  if (typeof window === 'undefined') return;
  // Drop the previous handoff blob (replace flow) — never leak URLs.
  releaseUrl();
  const url = URL.createObjectURL(file);
  const payload: HandoffPayload = {
    u: url,
    n: file.name || 'image',
    t: file.type || 'image/png',
    s: file.size,
    at: Date.now(),
  };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(payload));
    ownedUrl = url;
  } catch {
    // Private mode / quota — revoke immediately, no handoff this session.
    URL.revokeObjectURL(url);
  }
}

/** Drop the carried image (user reset/backed out of the flow). */
export function clearImageHandoff(): void {
  releaseUrl();
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

function releaseUrl(): void {
  if (ownedUrl) {
    try {
      URL.revokeObjectURL(ownedUrl);
    } catch {
      /* ignore */
    }
    ownedUrl = null;
  }
}

/**
 * The carried file, if fresh and fetchable. Resolves null when absent,
 * expired, or the blob URL is dead (e.g. after a hard refresh).
 */
export async function getImageHandoff(): Promise<File | null> {
  if (typeof window === 'undefined') return null;
  let payload: HandoffPayload | null = null;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    payload = JSON.parse(raw) as HandoffPayload;
  } catch {
    return null;
  }
  if (!payload || !payload.u) return null;
  if (Date.now() - payload.at > HANDOFF_TTL_MS) {
    clearImageHandoff();
    return null;
  }
  // Reconstruct the File from the blob URL (fetch resolves instantly for
  // blob: URLs — no network). A dead blob (hard refresh) or size mismatch
  // clears the handoff and yields null; the target tool's own validation
  // still runs on whatever we return, so nothing skips its checks.
  try {
    const res = await fetch(payload.u);
    if (!res.ok) {
      clearImageHandoff();
      return null;
    }
    const blob = await res.blob();
    if (blob.size !== payload.s) {
      clearImageHandoff();
      return null;
    }
    return new File([blob], payload.n, { type: payload.t });
  } catch {
    clearImageHandoff();
    return null;
  }
}

/**
 * Whether a fresh handoff payload exists — WITHOUT fetching the blob.
 * Cheap sessionStorage read used by the nav rail to decide whether closing
 * the sidebar may exit dashboard mode (no image carried → exit; image
 * carried → the dashboard session continues and every tool hop adopts it).
 */
export function hasImageHandoff(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return false;
    const payload = JSON.parse(raw) as HandoffPayload;
    return !!payload?.u && Date.now() - payload.at <= HANDOFF_TTL_MS;
  } catch {
    return false;
  }
}

export type HandoffPreview = {
  /** blob: object URL owned by this module (alive while this SPA document lives). */
  u: string;
  /** File name. */
  n: string;
  /** MIME type. */
  t: string;
  /** Byte size. */
  s: number;
};

/**
 * The carried image payload for INSTANT preview — a synchronous sessionStorage
 * read, no blob fetch. Used by the carry-over frame during a dashboard rail
 * hop: there the blob: URL is guaranteed fetchable (same SPA document), so
 * the preview can render the image the moment the target page mounts — before
 * the async adoption finishes — and the workspace never visibly closes while
 * switching tools. Returns null when absent or expired; callers then fall
 * back to the normal dashboard upload box. Adoption itself still goes through
 * getImageHandoff() (full fetch + integrity + TTL), so this cheap read can
 * never bypass any validation.
 */
export function getImageHandoffSync(): HandoffPreview | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const payload = JSON.parse(raw) as HandoffPayload;
    if (!payload?.u || Date.now() - payload.at > HANDOFF_TTL_MS) return null;
    return { u: payload.u, n: payload.n, t: payload.t, s: payload.s };
  } catch {
    return null;
  }
}

/**
 * Adopt the carried image on mount — dashboard session only.
 * Mount-only and one-shot:
 *   • The session gate (resolveDashboardArrival) passes ONLY for a rail hop
 *     (one-shot imgDashNav marker) or a reload / back-forward on a session
 *     history entry. Direct visits / hub links / crawlers never adopt, and
 *     any stale imgDash flag is cleared so the landing renders.
 *   • The tool already loaded its own image: adoption is a no-op (the tool
 *     publishes a new handoff itself on upload).
 * The latest `load` is kept in a ref so callers may pass inline callbacks.
 */
export function useAdoptImageHandoff(load: (file: File) => void): void {
  const loadRef = useRef(load);
  const adoptedRef = useRef(false);
  // Keep the latest load callback (lint-safe: ref writes happen in effects,
  // and this updater effect is declared BEFORE the adopt effect so the very
  // first mount already has the real callback in place).
  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    if (adoptedRef.current) return;
    adoptedRef.current = true;
    // Session gate: continue ONLY when this mount legitimately belongs to a
    // dashboard session (rail hop, reload / back-forward on a session entry).
    // Direct access → stale flag cleared → landing, nothing adopted.
    if (!resolveDashboardArrival()) return;
    void (async () => {
      const file = await getImageHandoff();
      if (!file) return;
      loadRef.current(file);
    })();
  }, []);
}
