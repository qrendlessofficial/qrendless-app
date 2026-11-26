'use client';

/**
 * GeneratorToolShell — shared layout for all generator-type tools.
 *
 * CANONICAL SECTION ORDER — the ONE unified tool landing architecture
 * (identical to every PDF tool page and all other families):
 *   1. H1 HERO (bg-background)
 *   2. TOOL SECTION
 *   2.5. DEMO IMAGE (optional ToolDemoImage — clean text-free illustration)
 *   3. FEATURES / "Why Choose Us" — FeatureList rows (bg-background)
 *   4. HOW IT WORKS — HowItWorksSteps numbered guide (bg-muted/20) — optional
 *   5. USE CASES — UseCaseList rows (bg-background) — optional
 *   6. COMPLETE A-TO-Z GUIDE (bg-muted/20) — optional
 *   7. RELATED TOOLS (legacy slot) — optional
 *   7.5. MORE TOOLS — RelatedToolGrid A-Z grid + prev/next (auto family)
 *   8. FAQ — ToolFaq (bg-background)
 *   9. FINAL CTA (gradient)
 *   10. PremiumFooter (sticky to bottom)
 *
 * Optional props (howItWorks, useCases, guide, relatedTools) only render
 * when provided. Non-calculator tools that don't pass them are unaffected.
 */

import { type ReactNode, type ComponentType, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { ArrowRight, Star } from '@/components/shared/sprite-icons';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import {
  FeatureList,
  HowItWorksSteps,
  RelatedToolGrid,
  ToolFaq,
  UseCaseList,
} from '@/components/shared/ToolLanding';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';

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

  // Unified MORE TOOLS section — family auto-detected from the current path so
  // every calculator page shows the Calculators A-Z grid and every generator
  // page shows the Generators grid (same component + layout as PDF pages).
  // Falls back to the legacy inlineNav for any consumer outside both families.
  const pathname = usePathname();
  const calcTool = ALL_CALCULATOR_TOOLS.find((t) => t.href === pathname);
  const genTool = ALL_GENERATOR_TOOLS.find((t) => t.href === pathname);
  const familyMoreTools = calcTool ? (
    <RelatedToolGrid
      title="More Calculator Tools"
      tools={ALL_CALCULATOR_TOOLS}
      currentHref={calcTool.href}
      family="Calculators"
    />
  ) : genTool ? (
    <RelatedToolGrid
      title="More Generator Tools"
      tools={ALL_GENERATOR_TOOLS}
      currentHref={genTool.href}
      family="Generators"
    />
  ) : null;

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

        {/* 2.4. INLINE NAV (legacy prop) — only rendered for consumers whose
            path is not part of a known family grid below (auto-detection
            covers every calculator and generator page). */}
        {inlineNav && !familyMoreTools ? (
          <section className="bg-background" style={gridBg}>
            <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">{inlineNav}</div>
          </section>
        ) : null}

        {/* 2.5. DEMO IMAGE — optional clean text-free illustration with SEO microdata */}
        {demoImage}

        {/* 3. FEATURES — "Why Choose Us" with SEO heading (unified rows, no boxes) */}
        <FeatureList title={`The Best ${title}`} features={features} band="light" />

        {/* 4. HOW IT WORKS — optional, unified numbered user-guide steps */}
        {howItWorks && howItWorks.length > 0 && (
          <HowItWorksSteps
            title="How to Use It in 3 Steps"
            steps={howItWorks.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))}
            band="muted"
          />
        )}

        {/* 5. USE CASES — optional, unified rows */}
        {useCases && useCases.length > 0 && (
          <UseCaseList
            title={`${title} for Every Need`}
            useCases={useCases.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))}
            band="light"
          />
        )}

        {/* 6. COMPLETE A-TO-Z GUIDE — optional, long-form SEO article */}
        {guide}

        {/* 7. RELATED TOOLS — legacy slot, rendered before the family grid */}
        {relatedTools}

        {/* 7.5. MORE TOOLS — unified family A-Z grid + prev/next (auto-detected) */}
        {familyMoreTools}

        {/* 8. FAQ — unified "Frequently Asked Questions" */}
        <ToolFaq
          title="Frequently Asked Questions"
          sub={`Everything you need to know about ${title.toLowerCase()}.`}
          faqs={faqs}
          band="light"
        />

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
