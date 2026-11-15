'use client';

/**
 * PdfToolHero — unified hero section for ALL PDF tool pages.
 * ─────────────────────────────────────────────────────────────────────────────
 * UI REDESIGN 2026 — same prop contract (icon/badge still accepted & ignored,
 * per the original removal decision — the badge line is NOT re-added).
 * Presentation: CLEAN title-only hero — left/corner aligned, compact padding
 * so the tool workspace is visible without scrolling. Tagline prop is kept in
 * the signature for compatibility but intentionally not rendered
 * (owner request: "full clean, no extra text"). Fonts & colours untouched.
 */

import type { ReactNode } from 'react';

type PdfToolHeroProps = {
  /** @deprecated badge line removed — icon is accepted but no longer rendered. */
  icon?: ReactNode;
  /** H1 title text (e.g. "Merge PDF"). */
  title: string;
  /** @deprecated kept for compatibility — not rendered (clean title only). */
  tagline: string;
  /** @deprecated badge line removed — accepted but no longer rendered. */
  badge?: string;
};

export default function PdfToolHero({ title }: PdfToolHeroProps) {
  return (
    <section className="border-b border-border bg-background">
      <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
        <h1 className="max-w-4xl text-left text-2xl font-bold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
          {title}
        </h1>
      </div>
    </section>
  );
}
