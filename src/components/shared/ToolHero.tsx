/**
 * ToolHero — Unified hero for ALL tool landing pages.
 * ─────────────────────────────────────────────────────────────────────────────
 * UI REDESIGN 2026 — same prop contract, same single-<h1> guarantee,
 * server-compatible (no hooks, no client directive). Only the presentation
 * changed:
 *   1. Badge line gets a signal-colored tick + mono face (workshop-label feel)
 *   2. H1 uses the display face (via global h1 rule) with tighter tracking
 *   3. Tagline is wider, relaxed leading
 *   4. A subtle ambient backdrop (indigo drafting glow) sits behind the block
 *   5. A thin indigo→signal rule closes the hero — the redesign's signature
 * Renders the page's ONLY <h1> (QR family pages use AppPageShell + ToolSeoContent
 * instead, so there is never a duplicate-H1 conflict).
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
    <section className="relative overflow-hidden border-b border-border bg-background">
      {/* Ambient backdrop — pure CSS, zero layout impact */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(620px 220px at 50% -40%, color-mix(in oklab, var(--primary) 10%, transparent), transparent 70%)',
        }}
      />
      <div className="relative px-4 py-8 sm:px-6 sm:py-10 lg:px-8 xl:px-12 2xl:px-16">
        <div className="mx-auto max-w-3xl text-center">
          {(badge || Icon) && (
            <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 shadow-sm">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-signal"
              />
              {Icon ? (
                <Icon className="h-3.5 w-3.5 text-primary sm:h-4 sm:w-4" />
              ) : null}
              {badge ? (
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-foreground/80 sm:text-[11.5px]">
                  {badge}
                </span>
              ) : null}
            </div>
          )}
          <h1 className="mb-2 text-[26px] font-bold leading-[1.12] tracking-[-0.025em] text-foreground sm:text-4xl sm:leading-[1.1]">
            {title}
          </h1>
          {tagline ? (
            <p className="mx-auto max-w-xl text-[13.5px] leading-relaxed text-muted-foreground sm:text-[15px]">
              {tagline}
            </p>
          ) : null}
          {/* Signature rule: brand indigo → signal */}
          <div
            aria-hidden="true"
            className="mx-auto mt-5 h-0.5 w-16 rounded-full"
            style={{
              background:
                'linear-gradient(90deg, var(--primary), var(--signal))',
            }}
          />
        </div>
      </div>
    </section>
  );
}
