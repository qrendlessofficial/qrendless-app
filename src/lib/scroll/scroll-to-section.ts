'use client';

/**
 * Smooth-scroll the app's REAL scroll container so the section with the given
 * id lands just below the fixed header — WITHOUT ever writing a hash fragment
 * into the URL bar.
 *
 * Why: hash URLs like /pdf/#categories pollute the address bar, are never
 * indexed separately by search engines (fragments are stripped at crawl time)
 * and look unprofessional. In-page "jump to" UX is preserved 1:1 — only the
 * URL stays clean (/pdf/ stays /pdf/).
 *
 * Works in BOTH shells:
 *  - Nested-scroll shells (AppPageShell / ContentPageShell): scrolls ONLY the
 *    real container ([data-scroll-root] .overflow-y-auto) — never html/body,
 *    never any ancestor. headerOffset replicates the sections' scroll-mt-14.
 *  - Body-scrolled pages (blog / utility): falls back to scrollIntoView,
 *    which respects the section's scroll-margin-top.
 */
export function scrollToSection(id: string, headerOffset = 56): void {
  if (typeof document === 'undefined') return;
  const target = document.getElementById(id);
  if (!target) return;

  const container = document.querySelector(
    '[data-scroll-root] .overflow-y-auto'
  ) as HTMLElement | null;

  if (container) {
    const delta =
      target.getBoundingClientRect().top - container.getBoundingClientRect().top;
    container.scrollTo({
      top: Math.max(0, container.scrollTop + delta - headerOffset),
      behavior: 'smooth',
    });
    return;
  }

  // Body-scrolled fallback — the browser handles scroll-margin here.
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
