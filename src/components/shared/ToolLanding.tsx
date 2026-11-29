/**
 * ToolLanding — THE unified landing-page section kit for ALL tool pages.
 * ─────────────────────────────────────────────────────────────────────────────
 * One global architecture: every tool landing page (QR / PDF / Image /
 * Calculator / Barcode / Generator) renders the same section set with the
 * same visuals from this single module.
 *
 * Design language (matches the site's hard-edge premium identity):
 *   - Left-aligned section headers with the signature thick rule
 *     (hairline border-b border-border/60) + count pill + right sub note.
 *     (No centered eyebrow + h2 stacks — that's the generic AI look.)
 *   - Numbered user-guide steps: mono numerals + hard top rules, NO boxes.
 *   - Feature / use-case rows: icon tile + text, generous whitespace, NO boxes.
 *   - FAQ: unified <details> rows with ChevronDown rotate — same heading,
 *     same interaction, same spacing on every tool page.
 *   - More tools: the loved A-Z card grid + ToolMoreNav (prev/next + chips).
 *
 * Zero-harm contract: pure presentational components. Every heading string,
 * FAQ item, step and feature copy is passed in by the caller — this module
 * owns NO content, NO links, NO metadata. Link lists are the caller's
 * canonical ALL_*_TOOLS arrays (hrefs unchanged).
 */

import { ChevronDown } from '@/components/shared/sprite-icons';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { Card, CardContent } from '@/components/ui/card';
import type { ComponentType, ReactNode } from 'react';

/* ─────────────────────────────── Shared tokens ───────────────────────────── */

export type LandingBand = 'light' | 'muted';

const BAND_CLASS: Record<LandingBand, string> = {
  light: 'bg-background',
  muted: 'bg-muted/20',
};

const GUTTERS = 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16';
const RHYTHM = 'py-8 sm:py-12';

function Section({
  id,
  band = 'light',
  className = '',
  children,
}: {
  id?: string;
  band?: LandingBand;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`${BAND_CLASS[band]} scroll-mt-14 ${className}`.trim()}>
      <div className={`${GUTTERS} ${RHYTHM}`}>{children}</div>
    </section>
  );
}

/**
 * LandingSectionHeader — the site-wide section header: left-aligned bold h2,
 * thick hard rule under it, optional count pill and right-aligned sub note.
 */
export function LandingSectionHeader({
  title,
  count,
  sub,
  level = 2,
}: {
  title: string;
  /** Optional numeric pill (e.g. number of tools in a grid). */
  count?: number;
  /** Optional one-line note aligned right (muted). */
  sub?: string;
  /** Heading level — h2 default; use h3 only inside nested contexts. */
  level?: 2 | 3;
}) {
  const Tag = (level === 2 ? 'h2' : 'h3') as 'h2' | 'h3';
  return (
    <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border/60 pb-3 sm:mb-6">
      <Tag className="text-lg font-bold tracking-[-0.03em] text-foreground sm:text-2xl">{title}</Tag>
      {typeof count === 'number' ? (
        <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
          {count}
        </span>
      ) : null}
      {sub ? <span className="text-[11px] text-muted-foreground sm:ml-auto sm:text-xs">{sub}</span> : null}
    </div>
  );
}

/* ───────────────────────── 1. USER GUIDE (How It Works) ───────────────────── */

export type GuideStep = { title: string; desc: string };

/**
 * HowItWorksSteps — the unified "user guide" section. Numbered steps with
 * mono numerals and hard top rules — clean editorial flow, no card boxes.
 */
export function HowItWorksSteps({
  title,
  sub,
  steps,
  id = 'how-it-works',
  band = 'muted',
}: {
  title: string;
  sub?: string;
  steps: GuideStep[];
  id?: string;
  band?: LandingBand;
}) {
  if (!steps.length) return null;
  return (
    <Section id={id} band={band}>
      <div className="mx-auto max-w-5xl">
        <LandingSectionHeader title={title} sub={sub} />
        <ol className="grid grid-cols-1 gap-x-10 gap-y-6 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={i} className="border-t-2 border-foreground/10 pt-4">
              <div className="mb-2 flex items-baseline gap-2.5">
                <span aria-hidden="true" className="font-mono text-xl font-bold leading-none text-primary">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="text-sm font-bold text-foreground sm:text-base">{s.title}</h3>
              </div>
              <p className="text-[13px] leading-relaxed text-muted-foreground">{s.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

/* ──────────────────────────── 2. FEATURE ROWS ─────────────────────────────── */

export type FeatureItem = {
  icon: ComponentType<{ className?: string }>;
  title: string;
  desc: string;
};

/**
 * FeatureList — "Why Choose Us" rows: icon tile + title + description in a
 * clean two-column grid. No card boxes — whitespace and alignment only.
 */
export function FeatureList({
  title,
  sub,
  features,
  band = 'light',
  columns = 2,
}: {
  title: string;
  sub?: string;
  features: FeatureItem[];
  band?: LandingBand;
  columns?: 1 | 2;
}) {
  if (!features.length) return null;
  return (
    <Section band={band}>
      <div className="mx-auto max-w-5xl">
        <LandingSectionHeader title={title} sub={sub} />
        <div className={`grid grid-cols-1 gap-x-12 gap-y-5 ${columns === 2 ? 'sm:grid-cols-2' : ''}`}>
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-foreground sm:text-[15px]">{f.title}</h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{f.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Section>
  );
}

/* ──────────────────────────── 3. USE-CASE ROWS ────────────────────────────── */

/**
 * UseCaseList — same clean row pattern as FeatureList, for "Use Cases".
 */
export function UseCaseList({
  title,
  sub,
  useCases,
  band = 'light',
  columns = 2,
}: {
  title: string;
  sub?: string;
  useCases: FeatureItem[];
  band?: LandingBand;
  columns?: 1 | 2;
}) {
  return (
    <FeatureList
      title={title}
      sub={sub}
      features={useCases}
      band={band}
      columns={columns}
    />
  );
}

/* ──────────────────────────────── 4. FAQ ──────────────────────────────────── */

export type FaqItem = { q: string; a: string };

/**
 * ToolFaq — THE unified FAQ section: one heading, one interaction, one style
 * on every tool page ("Frequently Asked Questions" + <details> rows).
 */
export function ToolFaq({
  title = 'Frequently Asked Questions',
  sub,
  faqs,
  id = 'faq',
  band = 'light',
}: {
  title?: string;
  sub?: string;
  faqs: FaqItem[];
  id?: string;
  band?: LandingBand;
}) {
  if (!faqs.length) return null;
  return (
    <Section id={id} band={band}>
      <div className="mx-auto max-w-5xl">
        <LandingSectionHeader title={title} sub={sub} />
        <div className="mx-auto max-w-3xl space-y-2">
          {faqs.map((item, i) => (
            <details
              key={i}
              className="group rounded-lg border border-border/60 bg-card p-3 transition-colors hover:border-border sm:p-4"
            >
              {/* MI-3 (mobile audit): the visible card is ~44px (p-3 + question line) but only the
                  inner 20px strip toggled. Fix: summary expands over the card padding (-m-3 p-3)
                  so the whole visible row is the tap target — closed-state layout pixels unchanged
                  (negative margin cancels padding). group-open:pb-0 keeps the exact original
                  question→answer gap when expanded. Desktop (sm+) byte-identical. */}
              <summary className="-m-3 flex cursor-pointer list-none items-start justify-between gap-3 p-3 group-open:pb-0 sm:m-0 sm:p-0">
                <span className="flex-1 text-sm font-semibold text-foreground sm:text-[15px]">{item.q}</span>
                <ChevronDown
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground sm:text-sm">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}

/* ─────────────────────────── 5. MORE TOOLS GRID ───────────────────────────── */

export type RelatedTool = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  subtitle: string;
};

/**
 * RelatedToolGrid — THE unified "more tools" section (the loved PDF layout):
 * left header + count pill + sub note, dense A-Z card grid, ToolMoreNav
 * (chips + prev/next) below. Family-agnostic: pass the canonical ALL_*_TOOLS
 * list and the current href — the current page is excluded automatically.
 */
export function RelatedToolGrid({
  title,
  tools,
  currentHref,
  family,
  sub = 'All free, all browser-based. Pick the right tool for the job.',
  band = 'muted',
  id = 'more-tools',
}: {
  title: string;
  tools: RelatedTool[];
  /** Current page href — excluded from the grid and from prev/next. */
  currentHref: string;
  /** Family name for ToolMoreNav chips (e.g. "PDF tools"). */
  family: string;
  sub?: string;
  band?: LandingBand;
  id?: string;
}) {
  const others = tools.filter((t) => t.href !== currentHref);
  if (!others.length) return null;
  return (
    <Section id={id} band={band}>
      <LandingSectionHeader title={title} count={others.length} sub={sub} />
      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5">
        {others.map((tool) => {
          const Icon = tool.icon;
          return (
            <a key={tool.href} href={tool.href} className="group no-underline">
              <Card className="h-full border-border/40 transition-all hover:border-border/80 hover:shadow-md">
                <CardContent className="p-4 text-center">
                  <Icon className="mx-auto mb-2 h-6 w-6 text-primary" />
                  <h3 className="text-xs font-bold text-foreground sm:text-sm">{tool.label}</h3>
                  <p className="mt-1 text-[10px] text-muted-foreground">{tool.subtitle}</p>
                </CardContent>
              </Card>
            </a>
          );
        })}
      </div>
      <ToolMoreNav tools={tools} currentHref={currentHref} family={family} />
    </Section>
  );
}
