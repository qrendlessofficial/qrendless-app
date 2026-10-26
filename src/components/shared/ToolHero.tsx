/**
 * ToolHero — Unified hero for ALL tool landing pages.
 * ─────────────────────────────────────────────────────────────────────────────
 * Matches the QR Generator gold-standard hero exactly (QREndlessApp HeroHeader):
 *   1. Uppercase badge line  — text-[11px] sm:text-xs, primary color
 *   2. Big bold title        — text-2xl sm:text-3xl font-bold tracking-tight
 *   3. Muted tagline         — text-[13px] sm:text-sm text-muted-foreground
 *
 * Renders the page's ONLY <h1> (QR family pages use AppPageShell + ToolSeoContent
 * instead, so there is never a duplicate-H1 conflict).
 *
 * Server-compatible: no hooks, no client directive — safe in Server Components.
 */

import type { ComponentType } from 'react';

interface ToolHeroProps {
  /** Tool title (rendered as the page's single <h1>) */
  title: string;
  /** Short muted line under the title */
  tagline?: string;
  /** Uppercase badge line above the title (QR gold-standard pattern) */
  badge?: string;
  /** Optional small icon rendered before the badge text */
  icon?: ComponentType<{ className?: string }>;
}

export default function ToolHero({ title, tagline, badge, icon: Icon }: ToolHeroProps) {
  return (
    <section className="bg-background">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
        <div className="text-center max-w-3xl mx-auto">
          {(badge || Icon) && (
            <div className="mb-1 sm:mb-1.5 flex items-center justify-center gap-1.5 sm:gap-2">
              {Icon ? (
                <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary dark:text-foreground" />
              ) : null}
              {badge ? (
                <span className="text-[11px] sm:text-xs font-medium text-primary dark:text-foreground uppercase tracking-wider">
                  {badge}
                </span>
              ) : null}
            </div>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.2] mb-1 sm:mb-1.5">
            {title}
          </h1>
          {tagline ? (
            <p className="text-[13px] sm:text-sm text-muted-foreground max-w-xl mx-auto leading-snug">
              {tagline}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
