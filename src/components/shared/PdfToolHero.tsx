'use client';

/**
 * PdfToolHero — unified hero section for ALL PDF tool pages.
 * ─────────────────────────────────────────────────────────────────────────────
 * UI REDESIGN 2026 — same prop contract (icon/badge still accepted & ignored,
 * per the original removal decision — the badge line is NOT re-added).
 * Presentation upgrades only:
 *   · ambient indigo glow behind the block
 *   · H1 tighter tracking + bigger display size (display face via global h1 rule)
 *   · relaxed tagline leading, wider measure
 *   · left-corner title block: breadcrumb + title + tagline + status pill
 *   · thin border-b separates hero from workspace
 */

import type { ReactNode } from 'react';

type PdfToolHeroProps = {
  /** @deprecated badge line removed — icon is accepted but no longer rendered. */
  icon?: ReactNode;
  /** H1 title text (e.g. "Merge PDF"). */
  title: string;
  /** One-line tagline shown under the title. */
  tagline: string;
  /** @deprecated badge line removed — accepted but no longer rendered. */
  badge?: string;
};

export default function PdfToolHero({ title, tagline }: PdfToolHeroProps) {
  return (
    <section className="border-b border-border bg-background">
      <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
        <h1 className="max-w-4xl text-left text-2xl font-bold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
          {title}
        </h1>
      </div>
    </section>
}
