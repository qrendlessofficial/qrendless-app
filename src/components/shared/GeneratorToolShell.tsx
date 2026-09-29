'use client';

/**
 * GeneratorToolShell — shared layout for all generator-type tools.
 *
 * Pattern (matches ImageToolShell's pre-upload marketing pattern for SEO +
 * visual consistency, but the "tool area" is a generator-specific card passed
 * via the `toolArea` prop — input controls + output display + copy button):
 *   - HERO (gradient) with badge + h1 + seoDesc + "Try Now" CTA → #tool
 *   - STATS BAR (Instant · 100% Private · No Watermark · Any Device)
 *   - TOOL SECTION (#tool) — Card wrapping {toolArea}
 *   - FEATURES (4-card grid)
 *   - FAQ (details/summary accordion)
 *   - FINAL CTA (gradient)
 *   - {relatedTools} optional
 *   - PremiumFooter (sticky to bottom via min-h-dvh flex-col + mt-auto)
 *
 * All generators are 100% browser-based — no server upload, no signup, no
 * daily limit. The layout guarantees a sticky footer on short pages and a
 * natural push-down on long pages.
 */

import type { ReactNode, ComponentType } from 'react';
import dynamic from 'next/dynamic';
import {
  Star, Shield, Zap, Globe, ArrowRight,
} from 'lucide-react';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

type GeneratorToolShellProps = {
  title: string;
  toolArea: ReactNode;
  seoTitle: string;
  seoDescription: string;
  features: { icon: ComponentType<{ className?: string }>; title: string; desc: string }[];
  faqs: { q: string; a: string }[];
  relatedTools?: ReactNode;
  /** Badge chips shown in the hero pill (default: standard set) */
  badges?: { label: string; icon?: ComponentType<{ className?: string }> }[];
  /** Stats bar items (default: 4 standard items) */
  stats?: { icon: ComponentType<{ className?: string }>; label: string; detail: string }[];
  /** Tool-first layout: compact title + tool immediately visible (above the fold).
   *  Stats/features/FAQ move below the tool. Used by calculators so users see the
   *  calculator instantly without scrolling. Default false (generators use the
   *  big hero + stats-above-tool layout). */
  toolFirst?: boolean;
};

export default function GeneratorToolShell({
  title,
  toolArea,
  seoTitle: _seoTitle,
  seoDescription: _seoDesc,
  features,
  faqs,
  relatedTools,
  badges,
  stats,
  toolFirst = false,
}: GeneratorToolShellProps) {
  const heroBadges = badges ?? [
    { label: 'Free · No Signup' },
    { label: '100% Browser-based' },
    { label: 'Unlimited', icon: Zap },
  ];
  const statsBar = stats ?? [
    { icon: Zap, label: 'Instant', detail: 'Real-time output' },
    { icon: Shield, label: '100% Private', detail: 'No server upload' },
    { icon: Star, label: 'No Limit', detail: 'Free forever' },
    { icon: Globe, label: 'Any Device', detail: 'Mac · Win · Mobile' },
  ];

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* HERO — clean title (tool-first, matches PDF tools style) or full gradient (default) */}
        {toolFirst ? (
          <section className="bg-background border-b border-border/30">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-3 sm:pt-4 pb-2 sm:pb-3">
              <div className="max-w-4xl mx-auto">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground leading-[1.15]">{title}</h1>
                <p className="text-[11px] sm:text-xs text-muted-foreground max-w-2xl leading-snug mt-1">{_seoDesc}</p>
              </div>
            </div>
          </section>
        ) : (
          <ScrollFadeSection className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
            <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10 lg:py-14">
              <div className="text-center max-w-3xl mx-auto">
                <div className="flex justify-center mb-2 sm:mb-3">
                  <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
                    {heroBadges.map((b, i) => (
                      <span key={i} className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                        {b.icon ? <b.icon className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> : null}
                        {b.label}
                        {i < heroBadges.length - 1 && <span className="w-px h-2.5 sm:h-3 bg-white/20 ml-1.5 sm:ml-2" />}
                      </span>
                    ))}
                  </div>
                </div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">{title}</h1>
                <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">{_seoDesc}</p>
                <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                  <a href="#tool" className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">Try Now <ArrowRight className="h-4 w-4" /></a>
                </div>
              </div>
            </div>
          </ScrollFadeSection>
        )}

        {/* TOOL-FIRST: tool immediately (above the fold), then stats below */}
        {toolFirst && (
          <section className="bg-gradient-to-b from-primary/8 via-muted/40 to-background scroll-mt-14" id="tool">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-3 sm:py-4">
              <div className="max-w-4xl mx-auto">
                <Card className="border border-border/60 rounded-2xl shadow-lg shadow-black/5 ring-1 ring-black/[0.03] overflow-hidden">
                  <CardContent className="p-4 sm:p-6 max-h-[calc(100dvh-16rem)] overflow-y-auto overscroll-contain">
                    {toolArea}
                  </CardContent>
                </Card>
              </div>
            </div>
          </section>
        )}

        {/* STATS BAR (below tool when toolFirst, above tool when default) — matches QR tools theme */}
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
              {statsBar.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.label} className="flex items-center gap-2 sm:gap-2.5 p-2 sm:p-3 rounded-lg bg-card border border-border/40 shadow-sm">
                    <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-gradient-to-br from-primary-gradient-from/10 to-primary-gradient-to/10 dark:from-primary-gradient-from/20 dark:to-primary-gradient-to/20 shrink-0"><Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" /></div>
                    <div className="min-w-0"><span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">{s.label}</span><span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">{s.detail}</span></div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* TOOL SECTION (default mode — skipped in toolFirst since rendered above) */}
        {!toolFirst && (
          <section className="bg-muted/20 scroll-mt-14" id="tool">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="max-w-4xl mx-auto">
                <Card className="border-border/40 shadow-sm">
                  <CardContent className="p-4 sm:p-6">
                    {toolArea}
                  </CardContent>
                </Card>
              </div>
            </div>
          </section>
        )}

        {/* FEATURES — bg-muted/30 (alternating with stats bg-background, matches QR tools theme) */}
        <section className="bg-muted/30 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-5xl mx-auto">
              {features.map((f) => {
                const Icon = f.icon;
                return (
                  <Card key={f.title} className="border-border/40 hover:border-border/80 shadow-sm hover:shadow-md transition-all h-full">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-gradient-from/10 to-primary-gradient-to/10 dark:from-primary-gradient-from/20 dark:to-primary-gradient-to/20 text-primary mb-3"><Icon className="h-4 w-4 sm:h-5 sm:w-5" /></div>
                      <h3 className="text-sm sm:text-base font-bold text-foreground mb-1.5">{f.title}</h3>
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ — bg-background (alternating with features bg-muted/30, matches QR tools theme) */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-3xl mx-auto">
              <div className="space-y-2">
                {faqs.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3"><span className="text-xs sm:text-sm font-semibold text-foreground flex-1">{item.q}</span></summary>
                    <p className="mt-2 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to use the {title}?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">Free, no signup, no watermark. 100% browser-based. Your data never leaves your device.</p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg no-underline">Open the tool <ArrowRight className="h-4 w-4" /></a>
          </div>
        </section>

        {relatedTools}

        {/* mt-auto pushes footer to bottom on short pages; pushed down naturally on long pages */}
        <div className="mt-auto">
          <PremiumFooter />
        </div>
      </div>
    </ContentPageShell>
  );
}
