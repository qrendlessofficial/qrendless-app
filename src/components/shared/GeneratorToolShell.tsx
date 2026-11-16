'use client';

/**
 * GeneratorToolShell — shared layout for all generator-type tools.
 *
 * CANONICAL SECTION ORDER (matching barcode-scanner template):
 *   1. H1 HERO (bg-background)
 *   2. TOOL SECTION (bg-muted/20)
 *   2.5. DEMO IMAGE (optional ToolDemoImage — clean text-free illustration)
 *   3. FEATURES / "Why Choose Us" (bg-background)
 *   4. HOW IT WORKS (bg-muted/20) — optional
 *   5. USE CASES (bg-background) — optional
 *   6. COMPLETE A-TO-Z GUIDE (bg-muted/20) — optional
 *   7. RELATED TOOLS — optional
 *   8. FAQ (bg-muted/20)
 *   9. FINAL CTA (gradient)
 *   10. PremiumFooter (sticky to bottom)
 *
 * Optional props (howItWorks, useCases, guide, relatedTools) only render
 * when provided. Non-calculator tools that don't pass them are unaffected.
 */

import { type ReactNode, type ComponentType, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { ArrowRight, ChevronDown, Star } from '@/components/shared/sprite-icons';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

/**
 * StarButton — reference-design header chip ("☆ Star"). Bookmarks the current
 * tool per-path in localStorage. 100% client-side: no network, no backend,
 * no tracking. Uses useSyncExternalStore so the server snapshot (unfilled)
 * and client snapshot stay in sync with zero effect-setState cascades.
 */
const starListeners = new Set<() => void>();

function subscribeStar(onChange: () => void): () => void {
  starListeners.add(onChange);
  window.addEventListener('storage', onChange);
  return () => {
    starListeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

function readStar(): boolean {
  try {
    return window.localStorage.getItem('qrendless:star') === window.location.pathname;
  } catch {
    return false; /* storage unavailable (private mode) */
  }
}

function emitStar(): void {
  starListeners.forEach((cb) => cb());
}

export function StarButton() {
  const starred = useSyncExternalStore(subscribeStar, readStar, () => false);

  const toggle = () => {
    try {
      if (readStar()) window.localStorage.removeItem('qrendless:star');
      else window.localStorage.setItem('qrendless:star', window.location.pathname);
    } catch {
      /* ignore — visual state still updates */
    }
    emitStar();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={starred}
      aria-label={starred ? 'Remove this tool from starred tools' : 'Star this tool'}
      className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 font-mono text-[11.5px] font-bold transition-all hover:-translate-y-0.5 hover:shadow-sm active:scale-95 ${
        starred
          ? 'border-foreground bg-foreground text-background'
          : 'border-border bg-card text-foreground hover:border-foreground/40'
      }`}
    >
      <Star className={`h-3.5 w-3.5 ${starred ? 'fill-current' : ''}`} aria-hidden="true" />
      {starred ? 'Starred' : 'Star'}
    </button>
  );
}

type GeneratorToolShellProps = {
  title: string;
  /** Optional one-line subtitle under the H1 (password tool parity with reference). */
  tagline?: string;
  /** Optional tool icon rendered as a hard-shadow tile beside the H1 (reference top-left logo). */
  icon?: ComponentType<{ className?: string }>;
  /** Optional nav (More-in + Prev/Next) rendered right after the tool — reference position. */
  inlineNav?: ReactNode;
  /** Render the tool directly on a blueprint-grid background (reference look), no enclosing card. */
  bareTool?: boolean;
  /** Optional live status shown top-right of the hero (e.g. "100% on-device"). */
  statusNote?: string;
  /** @deprecated badge line removed — kept for backward compat (ignored) */
  badge?: string;
  toolArea: ReactNode;
  seoTitle: string;
  seoDescription: string;
  features: { icon: ComponentType<{ className?: string }>; title: string; desc: string }[];
  faqs: { q: string; a: string }[];
  /** Optional How It Works section — 3-card grid with icon + title + desc */
  howItWorks?: { icon: ComponentType<{ className?: string }>; title: string; desc: string }[];
  /** Optional Use Cases section — card grid with icon + name + desc */
  useCases?: { icon: ComponentType<{ className?: string }>; name: string; desc: string }[];
  /** Optional Complete A-to-Z Guide article — long-form SEO content */
  guide?: ReactNode;
  /** Optional related tools section (e.g., RelatedCalculatorTools) */
  relatedTools?: ReactNode;
  /** Optional demo image section (ToolDemoImage) — rendered right after the tool section */
  demoImage?: ReactNode;
  /** @deprecated hero + stats removed — kept for backward compat (ignored) */
  badges?: never;
  /** @deprecated hero + stats removed — kept for backward compat (ignored) */
  stats?: never;
  /** @deprecated hero + stats removed — tool is always first now */
  toolFirst?: boolean;
};

export default function GeneratorToolShell({
  title,
  tagline,
  icon: TitleIcon,
  inlineNav,
  bareTool = false,
  statusNote,
  toolArea,
  seoTitle: _seoTitle,
  seoDescription: _seoDesc,
  features,
  faqs,
  howItWorks,
  useCases,
  guide,
  relatedTools,
  demoImage,
}: GeneratorToolShellProps) {
  const gridBg = bareTool
    ? {
        backgroundColor: 'var(--background)',
        backgroundImage:
          'linear-gradient(color-mix(in oklab, var(--primary) 6%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklab, var(--primary) 6%, transparent) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }
    : undefined;

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* 1. HERO TITLE — unified hero (big title + tagline, badge line removed) */}
        <section className="bg-background" style={gridBg}>
          <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="flex items-start gap-3.5">
              {TitleIcon ? (
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground sm:h-11 sm:w-11">
                  <TitleIcon className="h-5 w-5" />
                </div>
              ) : null}
              <div className="min-w-0">
                <h1 className="max-w-4xl text-left text-2xl font-bold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
                  {title}
                </h1>
                {tagline ? (
                  <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-muted-foreground">{tagline}</p>
                ) : null}
                </div>
              </div>
              <div className="mt-1 flex shrink-0 items-center gap-3">
                {statusNote ? (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    </span>
                    {statusNote}
                  </span>
                ) : null}
                <StarButton />
              </div>
            </div>
          </div>
        </section>

        {/* 2. TOOL SECTION — first thing users see */}
        <section className="scroll-mt-14" id="tool" style={gridBg}>
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-5 sm:py-7">
            <div className={bareTool ? "w-full" : "mx-auto max-w-5xl"}>
              {bareTool ? (
                toolArea
              ) : (
                <Card className="overflow-hidden rounded-xl border border-border bg-card shadow-sm dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
                  <CardContent className="p-4 sm:p-5">
                    {toolArea}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </section>

        {/* 2.4. INLINE NAV — More-in + Prev/Next right after the tool (reference position) */}
        {inlineNav ? (
          <section className="bg-background" style={gridBg}>
            <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">{inlineNav}</div>
          </section>
        ) : null}

        {/* 2.5. DEMO IMAGE — optional clean text-free illustration with SEO microdata */}
        {demoImage}

        {/* 3. FEATURES — "Why Choose Us" with SEO heading */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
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

        {/* 4. HOW IT WORKS — optional, 3-card grid */}
        {howItWorks && howItWorks.length > 0 && (
          <section className="bg-muted/20 scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  How to Use It in 3 Steps
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-4xl mx-auto">
                {howItWorks.map((step, i) => {
                  const Icon = step.icon;
                  return (
                    <Card key={i} className="border-border/40">
                      <CardContent className="p-4 sm:p-5">
                        <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground mb-2 sm:mb-3">
                          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                        </div>
                        <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{step.title}</h3>
                        <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* 5. USE CASES — optional, card grid */}
        {useCases && useCases.length > 0 && (
          <section className="bg-background scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  {title} for Every Need
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 max-w-5xl mx-auto">
                {useCases.map((uc, i) => {
                  const Icon = uc.icon;
                  return (
                    <Card key={i} className="border-border/40 hover:border-border/80 transition-all">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 shrink-0">
                            <Icon className="h-4 w-4 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm sm:text-base font-bold text-foreground">{uc.name}</h3>
                            <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed mt-1">{uc.desc}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* 6. COMPLETE A-TO-Z GUIDE — optional, long-form SEO article */}
        {guide}

        {/* 7. RELATED TOOLS — optional, rendered before FAQ */}
        {relatedTools}

        {/* 8. FAQ — "Frequently Asked Questions" with heading + chevron */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Frequently Asked Questions
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Everything you need to know about {title.toLowerCase()}.
              </p>
            </div>
            <div className="max-w-3xl mx-auto">
              <div className="space-y-2">
                {faqs.map((item, i) => (
                  <details key={i} className="group rounded-md border border-border bg-card p-3 sm:p-4 hover:border-primary/50 hover:shadow-sm transition-all">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-180 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 9. FINAL CTA */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to use the {title}?</h2>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 hover:-translate-y-0.5 text-xs sm:text-sm font-semibold rounded-lg active:scale-95 transition-all shadow-md hover:shadow-lg no-underline">Open the tool <ArrowRight className="h-4 w-4" /></a>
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
