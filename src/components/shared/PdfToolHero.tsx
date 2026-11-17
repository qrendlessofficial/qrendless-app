'use client';

/**
 * PdfToolHero — unified hero section for ALL PDF tool pages.
 * ─────────────────────────────────────────────────────────────────────────────
 * Blueprint Bench parity — title bar now matches the generator/barcode family:
 * brand icon tile (primary rounded square) beside the H1. Tagline stays
 * intentionally unrendered (owner request: "full clean, no extra text") and
 * remains accepted for call-site compatibility.
 * Fonts & colours untouched.
 */

import type { ReactNode } from 'react';

type PdfToolHeroProps = {
  /** Tool glyph rendered inside the brand tile beside the H1 (e.g. <Minimize2 className="h-5 w-5" />). */
  icon?: ReactNode;
  /** H1 title text (e.g. "Merge PDF"). */
  title: string;
  /** @deprecated kept for compatibility — not rendered (clean title only). */
  tagline: string;
  /** @deprecated kept for compatibility — not rendered (clean title only). */
  badge?: string;
};

export default function PdfToolHero({ icon, title }: PdfToolHeroProps) {
  return (
    <section className="border-b border-border bg-background">
      <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
        <div className="flex items-center gap-3.5">
          {icon ? (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground sm:h-11 sm:w-11">
              {icon}
            </div>
          ) : null}
          <h1 className="max-w-4xl text-left text-2xl font-bold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
            {title}
          </h1>
        </div>
      </div>
    </section>
  );
}
