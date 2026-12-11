/**
 * Image Dashboard Mode — sessionStorage flag that tells the target image tool
 * to render the compact dashboard view (nav rail + small "add image" upload
 * box) instead of the full marketing landing page.
 *
 * Same-to-same behavior as the PDF family's pdf-dashboard.ts:
 *   • Set by ImageToolNavRail when a tool link is clicked, so the next image
 *     tool page keeps the dashboard open — only the tool swaps.
 *   • Cleared when the sidebar rail is closed (user left dashboard mode).
 *   • Direct visits never see it: crawlers, refreshes, and normal navigation
 *     land on the standard full page (SSR/SEO markup is untouched).
 *
 * Reads sessionStorage directly. On the server, returns false.
 */

'use client';

const KEY = 'imgDash';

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
