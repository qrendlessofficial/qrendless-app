'use client';

/**
 * PdfToolHero — unified hero section for ALL PDF tool pages.
 *
 * Matches the site-wide gold-standard hero (same as
 * shared/ToolHero.tsx — kept as a separate component so PDF pages can pass
 * a rendered Lucide icon element):
 *   - big bold title (text-2xl sm:text-3xl font-bold tracking-tight)
 *   - muted tagline (text-[13px] sm:text-sm text-muted-foreground)
 *
 * (The old uppercase badge line — icon + "Free · Private · No Upload" —
 *  was removed; icon/badge props are still accepted but ignored.)
 *
 * Usage:
 *   <PdfToolHero
 *     icon={<Layers className="h-5 w-5 sm:h-6 sm:w-6" />}
 *     title="Merge PDF"
 *     tagline="Combine PDFs in the order you want..."
 *   />
 *
 * The whole section is wrapped so the parent can conditionally mount it
 * (e.g. `{!originalFile && <PdfToolHero ... />}`).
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
    <section className="bg-background">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.2] mb-1 sm:mb-1.5">
            {title}
          </h1>
          <p className="text-[13px] sm:text-sm text-muted-foreground max-w-xl mx-auto leading-snug">
            {tagline}
          </p>
        </div>
      </div>
    </section>
  );
}
