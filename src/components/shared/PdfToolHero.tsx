'use client';

/**
 * PdfToolHero — unified hero section for ALL PDF tool pages.
 *
 * Matches the site-wide gold-standard hero (QR Generator pattern, same as
 * shared/ToolHero.tsx — kept as a separate component so PDF pages can pass
 * a rendered Lucide icon element):
 *   - uppercase badge line (icon + text-[11px] sm:text-xs, primary color)
 *   - big bold title (text-2xl sm:text-3xl font-bold tracking-tight)
 *   - muted tagline (text-[13px] sm:text-sm text-muted-foreground)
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
  /** Lucide icon element rendered before the badge text. */
  icon?: ReactNode;
  /** H1 title text (e.g. "Merge PDF"). */
  title: string;
  /** One-line tagline shown under the title. */
  tagline: string;
  /** Uppercase badge line above the title. */
  badge?: string;
};

export default function PdfToolHero({ icon, title, tagline, badge = 'Free · Private · No Upload' }: PdfToolHeroProps) {
  return (
    <section className="bg-background">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
        <div className="text-center max-w-3xl mx-auto">
          {(badge || icon) && (
            <div className="mb-1 sm:mb-1.5 flex items-center justify-center gap-1.5 sm:gap-2">
              {icon}
              <span className="text-[11px] sm:text-xs font-medium text-primary dark:text-foreground uppercase tracking-wider">
                {badge}
              </span>
            </div>
          )}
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
