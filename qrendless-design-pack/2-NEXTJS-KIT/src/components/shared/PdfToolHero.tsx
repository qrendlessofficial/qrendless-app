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
 *   · signature indigo→signal rule closing the hero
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
    <section className="relative overflow-hidden border-b border-border bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(620px 200px at 50% -40%, color-mix(in oklab, var(--primary) 10%, transparent), transparent 70%)',
        }}
      />
      <div className="relative px-4 py-8 sm:px-6 sm:py-10 lg:px-8 xl:px-12 2xl:px-16">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="mb-2 text-[26px] font-bold leading-[1.12] tracking-[-0.025em] text-foreground sm:text-4xl sm:leading-[1.1]">
            {title}
          </h1>
          <p className="mx-auto max-w-xl text-[13.5px] leading-relaxed text-muted-foreground sm:text-[15px]">
            {tagline}
          </p>
          <div
            aria-hidden="true"
            className="mx-auto mt-5 h-0.5 w-16 rounded-full"
            style={{
              background: 'linear-gradient(90deg, var(--primary), var(--signal))',
            }}
          />
        </div>
      </div>
    </section>
  );
}
