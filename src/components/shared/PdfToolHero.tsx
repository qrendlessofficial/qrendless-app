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
    <section className="relative overflow-hidden border-b border-border bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(700px 200px at 18% -40%, color-mix(in oklab, var(--primary) 10%, transparent), transparent 70%)',
        }}
      />
      <div className="relative px-4 py-4 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">
        <nav aria-label="Breadcrumb" className="mb-2.5 flex flex-wrap items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:text-[11.5px]">
          <a href="/pdf/" className="no-underline transition-colors hover:text-foreground">PDF Tools</a>
          <span aria-hidden="true">/</span>
          <span className="normal-case tracking-normal text-foreground">{title}</span>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-muted-foreground sm:text-sm">{tagline}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[10.5px] font-semibold text-muted-foreground">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
            Free · No upload · 100% browser-based
          </span>
        </div>
      </div>
    </section>
  );
}
