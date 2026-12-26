/**
 * Image Dashboard Mode — session-gated state that tells an image tool page to
 * render the compact dashboard view (nav rail + small "add image" upload box)
 * instead of the full marketing landing page.
 *
 * Owner rule (v2 — context-scoped sidebar):
 *   The tools sidebar belongs to a dashboard SESSION, and a session only
 *   starts when the user actually loads an image. Direct URL access to any
 *   image tool (typed URL, bookmark, hub / SiteNav / related-tool link) must
 *   ALWAYS render the standard landing — never the sidebar, never the old
 *   carried image.
 *
 * How a mount is recognized as a session continuation (resolveDashboardArrival):
 *   1. One-shot sessionStorage marker 'imgDashNav' — set ONLY by the nav
 *      rail's tool links (ImageToolNavRail). Consumed by the first mount that
 *      reads it, so exactly one tool hop is covered.
 *   2. History-entry marker 'qrendlessImgDash' (history.state) — entries
 *      belonging to an active session are marked, so RELOAD and browser
 *      BACK/FORWARD inside the session keep the dashboard open. Entries are
 *      marked when a workspace opens (image loaded) or when a rail hop lands,
 *      and unmarked when the session ends (Back/reset, rail close without a
 *      carried image).
 *   3. Anything else → any stale 'imgDash' flag is CLEARED and the landing
 *      renders. This also self-heals flags left behind by older deployments.
 *
 * Same-to-same lifecycle as the PDF family's pdf-dashboard.ts flag, extended
 * with the session markers above (the image family uniquely auto-adopts the
 * carried image, so it needs the stricter context check).
 *
 * Reads sessionStorage/history directly. On the server, returns false.
 */

'use client';

const KEY = 'imgDash';
const NAV_KEY = 'imgDashNav';
const HISTORY_KEY = 'qrendlessImgDash';

/** Window event dispatched on every flag change so mounted shells can sync. */
export const IMAGE_DASH_EVENT = 'img-dash-change';

export function getImageDashboard(): boolean {
  if (typeof window === 'undefined') return false;
  return sessionStorage.getItem(KEY) === '1';
}

export function setImageDashboard(on: boolean): void {
  if (typeof window === 'undefined') return;
  if (on) sessionStorage.setItem(KEY, '1');
  else sessionStorage.removeItem(KEY);
  // Notify mounted shells (ImageToolShell listens and re-syncs dash mode).
  try {
    window.dispatchEvent(new Event(IMAGE_DASH_EVENT));
  } catch {
    /* very old browsers — flag still applies on next navigation */
  }
}

/**
 * One-shot marker: the very next image-tool page mount continues the
 * dashboard session. Set ONLY by ImageToolNavRail tool links — never by
 * SiteNav, hub cards, related-tool grids or anything else.
 */
export function markDashboardNav(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(NAV_KEY, '1');
  } catch {
    /* private mode — the plain flag still covers the hop */
  }
}

/**
 * Mark the CURRENT history entry as a dashboard-session entry, so a reload
 * or browser back/forward to it keeps the session open. The spread preserves
 * Next.js App Router's own history state (its internal route tree).
 */
export function markDashboardEntry(): void {
  if (typeof window === 'undefined') return;
  try {
    const st = window.history.state as Record<string, unknown> | null;
    if (st && typeof st === 'object' && st[HISTORY_KEY] === 1) return;
    window.history.replaceState({ ...(st ?? {}), [HISTORY_KEY]: 1 }, '');
  } catch {
    /* history writes can throw in exotic sandboxes — soft-nav sessions still work */
  }
}

/** Unmark the CURRENT history entry — the dashboard session ended (reset / rail close). */
export function unmarkDashboardEntry(): void {
  if (typeof window === 'undefined') return;
  try {
    const st = window.history.state as Record<string, unknown> | null;
    if (st && typeof st === 'object' && st[HISTORY_KEY] === 1) {
      window.history.replaceState({ ...st, [HISTORY_KEY]: 0 }, '');
    }
  } catch {
    /* ignore */
  }
}

/** Exit dashboard mode: unmark the history entry AND clear the flag. */
export function exitDashboardMode(): void {
  unmarkDashboardEntry();
  setImageDashboard(false);
}

/**
 * Resolve whether THIS page mount legitimately continues a dashboard session.
 * Mounted shells call it from their dashboard-sync layout effect and
 * useAdoptImageHandoff calls it as its adoption gate — repeat calls within
 * one mount return the same verdict and all side effects are idempotent.
 * NEVER call it from event listeners: the first path consumes the one-shot
 * rail marker and must run at mount time only.
 */
export function resolveDashboardArrival(): boolean {
  if (typeof window === 'undefined') return false;
  // 1) Arrived via a dashboard sidebar click (one-shot marker).
  let viaRail = false;
  try {
    viaRail = sessionStorage.getItem(NAV_KEY) === '1';
    if (viaRail) sessionStorage.removeItem(NAV_KEY);
  } catch {
    viaRail = false;
  }
  if (viaRail) {
    if (!getImageDashboard()) setImageDashboard(true);
    markDashboardEntry();
    return true;
  }
  // 2) Session history entry (reload / back-forward inside the session).
  try {
    const st = window.history.state as Record<string, unknown> | null;
    if (st && typeof st === 'object' && st[HISTORY_KEY] === 1) {
      if (!getImageDashboard()) setImageDashboard(true);
      return true;
    }
  } catch {
    /* fall through */
  }
  // 3) No legitimate session → drop any stale flag so the landing renders
  //    (direct URL access never shows the sidebar or the old image).
  if (getImageDashboard()) setImageDashboard(false);
  return false;
}

// ── Rail-arrival stamp (in-memory, lives exactly as long as this JS bundle) ──
// The nav rail stamps this the instant the user clicks a tool link. The
// TARGET page checks it on mount to recognize "this mount is the landing of
// a same-document dashboard hop" — the one case where the carried image can
// be previewed instantly from the handoff blob: URL (the blob is guaranteed
// alive because the SPA document never unloaded). Hard reloads, direct URL
// access and back/forward starts all get a fresh module, so the stamp is
// naturally 0 there — they can never take the instant carry-over path.
// The wide window absorbs RSC payload fetch latency on unprefetched hops;
// the target still double-checks the session flag + one-shot marker before
// showing anything, so a stale stamp alone can never fake a dashboard.
const RAIL_ARRIVAL_WINDOW_MS = 4000;
let railArrivalAt = 0;

/** Stamp "a dashboard rail hop just started" — called ONLY by ImageToolNavRail links. */
export function markRailArrival(): void {
  if (typeof window === 'undefined') return;
  railArrivalAt = Date.now();
}

/** True while a mount may plausibly be the landing of a rail hop (non-consuming). */
export function peekRailArrival(): boolean {
  if (typeof window === 'undefined') return false;
  return railArrivalAt > 0 && Date.now() - railArrivalAt < RAIL_ARRIVAL_WINDOW_MS;
}
