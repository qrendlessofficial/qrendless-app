'use client';

/**
 * GeneratorToolShell — shared layout for all generator-type tools.
 *
 * CLEAN STRUCTURE (hero + stats removed — matches ImageToolShell + QR Generator):
 *   - TOOL SECTION (#tool) — Card wrapping {toolArea} (FIRST thing users see)
 *   - FEATURES ("Why Choose Us" with SEO heading)
 *   - FAQ ("Frequently Asked Questions" with heading + chevron)
 *   - FINAL CTA (gradient with subtitle)
 *   - {relatedTools} optional
 *   - PremiumFooter (sticky to bottom via min-h-dvh flex-col + mt-auto)
 *
 * All generators are 100% browser-based — no server upload, no signup, no
 * daily limit. The layout guarantees a sticky footer on short pages and a
 * natural push-down on long pages.
 */

import type { ReactNode, ComponentType } from 'react';
import dynamic from 'next/dynamic';
import { ArrowRight, ChevronDown } from 'lucide-react';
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
  /** @deprecated hero + stats removed — kept for backward compat (ignored) */
  badges?: never;
  /** @deprecated hero + stats removed — kept for backward compat (ignored) */
  stats?: never;
  /** @deprecated hero + stats removed — tool is always first now */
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
}: GeneratorToolShellProps) {
  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* HERO TITLE — clean H1 (plain bg, small text) */}
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="text-center max-w-3xl mx-auto">
              <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground leading-[1.2] mb-2 sm:mb-3">
                {title}
              </h1>
            </div>
          </div>
        </section>

        {/* TOOL SECTION — first thing users see (hero + stats removed) */}
        <section className="bg-muted/20 scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <Card className="rounded-[28px] border border-border bg-card shadow-[0_8px_30px_rgb(0,0,0,0.12)] ring-1 ring-black/[0.04] dark:ring-white/[0.04] overflow-hidden">
                <CardContent className="p-4 sm:p-6">
                  {toolArea}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* FEATURES — "Why Choose Us" with SEO heading */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best {title}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-5xl mx-auto">
              {features.map((f) => {
                const Icon = f.icon;
                return (
                  <Card key={f.title} className="border-border/40 hover:border-border/80 transition-all h-full">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3"><Icon className="h-4 w-4 sm:h-5 sm:w-5" /></div>
                      <h3 className="text-sm sm:text-base font-bold text-foreground mb-1.5">{f.title}</h3>
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* RELATED TOOLS — optional, rendered before FAQ (matching barcode tools pattern) */}
        {relatedTools}

        {/* FAQ — "Frequently Asked Questions" with heading + chevron */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Frequently Asked Questions
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Everything you need to know about {title.toLowerCase()}.
              </p>
            </div>
            <div className="max-w-3xl mx-auto">
              <div className="space-y-2">
                {faqs.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-xs sm:text-sm font-semibold text-foreground flex-1">{item.q}</span>
                      <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-180 transition-transform" />
                    </summary>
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
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg no-underline">Open the tool <ArrowRight className="h-4 w-4" /></a>
          </div>
        </section>

        {/* mt-auto pushes footer to bottom on short pages; pushed down naturally on long pages */}
        <div className="mt-auto">
          <PremiumFooter />
        </div>
      </div>
    </ContentPageShell>
  );
}
