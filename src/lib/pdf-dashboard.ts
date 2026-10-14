/**
 * PDF Dashboard Mode — sessionStorage flag that tells the new tool to render
 * the split-view dashboard (sidebar + upload area) directly, skipping the
 * full landing page.
 *
 * Set by PdfToolNavRail when a tool link is clicked.
 * Cleared when the sidebar is closed.
 *
 * Reads sessionStorage directly on each render. On the server, returns false.
 */

'use client';

const KEY = 'pdfDash';

export function usePdfDashboard(): boolean {
  if (typeof window === 'undefined') return false;
  return sessionStorage.getItem(KEY) === '1';
}

export function setPdfDashboard(on: boolean): void {
  if (typeof window === 'undefined') return;
  if (on) sessionStorage.setItem(KEY, '1');
  else sessionStorage.removeItem(KEY);
}
