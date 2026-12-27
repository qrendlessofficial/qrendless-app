/**
 * ToolLanding — THE unified landing-page section kit for ALL tool pages.
 * ─────────────────────────────────────────────────────────────────────────────
 * One global architecture: every tool landing page (QR / PDF / Image /
 * Calculator / Barcode / Generator) renders the same section set with the
 * same visuals from this single module.
 *
 * v2 — Unified SaaS landing design (below-the-fold only):
 *   - Centered section headers: pill badge (optional, per-section default) +
 *     centered extrabold H2 + optional centered subtitle (SectionHeader).
 *   - Elevated 3/4-card grids for How It Works / Features / Use Cases:
 *     rounded-2xl bordered cards, soft shadow, primary hover accent.
 *     grid-cols-1 → sm:grid-cols-2 → lg:grid-cols-4 (4 items) | lg:grid-cols-3.
 *   - How It Works cards pair a numbered badge (01/02/…) with an optional
 *     step icon tile, bold title, description and optional CheckCircle2 bullets.
 *   - Feature / Use-Case cards use a tinted h-11 icon container + bold title.
 *   - FAQ: centered max-w-3xl accordion stack, semantic <details>/<summary>
 *     (indexable Q&A), smooth expand animation, crisp borders.
 *   - AdSafeBannerSlot: optional, policy-safe, zero-CLS "Advertisement" band
 *     (fixed min-height, reserved space, off by default) that callers enable
 *     per section via showAdSlot.
 *
 * Zero-harm contract (unchanged):
 *   - Pure presentational components. Every heading string, FAQ item, step and
 *     feature copy is passed in by the caller — this module owns NO content,
 *     NO links, NO metadata. Link lists are the caller's canonical ALL_*_TOOLS
 *     arrays (hrefs unchanged).
 *   - 100% backward-compatible props: every existing prop keeps its exact
 *     TypeScript signature; new fields (badge, showAdSlot, step icon/bullets)
 *     are strictly optional with clean defaults, so existing tool pages
 *     compile and render with zero required edits.
 *   - RelatedToolGrid (More-tools A-Z grid) is intentionally untouched.
 */

import { CheckCircle2, ChevronDown } from '@/components/shared/sprite-icons';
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
 * SectionHeader — the v2 unified centered section header: optional pill badge,
 * centered extrabold H2 and optional centered subtitle.
 */
function SectionHeader({
  badge,
  title,
  sub,
  level = 2,
}: {
  /** Pill eyebrow text. Undefined → use the section's default; ''/null → no pill. */
  badge?: string | null;
  title: string;
  sub?: string;
  /** Heading level — h2 default; use h3 only inside nested contexts. */
  level?: 2 | 3;
}) {
  const Tag = (level === 2 ? 'h2' : 'h3') as 'h2' | 'h3';
  return (
    <div className="mb-6 text-center sm:mb-8">
      {badge ? (
        <span className="mb-3 inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
          {badge}
        </span>
      ) : null}
      <Tag className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{title}</Tag>
      {sub ? <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

/** Responsive elevated-card grid: 4 columns when exactly 4 items, else 3. */
function cardGridClass(items: number): string {
  return `mx-auto grid max-w-6xl grid-cols-1 gap-5 sm:grid-cols-2 ${
    items === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
  }`;
}

/** The one elevated card shell shared by every landing card. */
const CARD_CLASS =
  'flex flex-col rounded-2xl border border-border/70 bg-card p-6 shadow-sm transition-all hover:border-primary/30 hover:shadow-md';

/**
 * AdSafeBannerSlot — optional, policy-safe, zero-CLS advertisement band.
 * ─────────────────────────────────────────────────────────────────────────────
 * Placement rules (AdSense Invalid Traffic / Misleading Layout compliance):
 *   - Below the fold only (rendered inside HowItWorksSteps / FeatureList /
 *     UseCaseList / ToolFaq when their showAdSlot prop is enabled).
 *   - Never inside interactive editors, upload areas or near action buttons.
 *   - Fixed min-height (100px default, 250px option) reserves the space up
 *     front so Cumulative Layout Shift stays 0.00 even before fill.
 *   - Always labelled "Advertisement" (dark-mode-safe muted label).
 * Content: pass your ad unit markup as children; without children the slot
 * renders the reserved, labelled space only (no ad code is injected here).
 */
export function AdSafeBannerSlot({
  children,
  minHeight = 100,
  label = 'Advertisement',
  className = '',
}: {
  /** Ad unit markup (e.g. an <ins class="adsbygoogle"> block). Optional. */
  children?: ReactNode;
  /** Reserved height: 100 (default) or 250 — fixed, zero-CLS. */
  minHeight?: 100 | 250;
  /** Accessibility/compliance label above the slot. */
  label?: string;
  className?: string;
}) {
  return (
    <div className={`mx-auto mt-8 w-full max-w-6xl ${className}`.trim()} aria-label={label} role="complementary">
      <div className="mb-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/80">
        {label}
      </div>
      <div
        className="flex w-full items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-muted/20"
        style={{ minHeight: `${minHeight}px` }}
      >
        {children ?? null}
      </div>
    </div>
  );
}

/**
 * LandingSectionHeader — the site-wide section header: left-aligned bold h2,
 * thick hard rule under it, optional count pill and right-aligned sub note.
 * (Kept for RelatedToolGrid and any direct consumer — signature unchanged.)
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

export type GuideStep = {
  title: string;
  desc: string;
  /** Optional icon tile shown beside the numbered badge (strictly optional). */
  icon?: ComponentType<{ className?: string }>;
  /** Optional bullet list rendered with CheckCircle2 icons (strictly optional). */
  bullets?: string[];
};

/**
 * HowItWorksSteps — the unified "user guide" section. Elevated numbered
 * cards: crisp 01/02 badge + optional icon tile, bold title, description and
 * optional bullets. 4 cards on one row when exactly 4 steps, else 3.
 */
export function HowItWorksSteps({
  title,
  sub,
  steps,
  id = 'how-it-works',
  band = 'muted',
  badge,
  showAdSlot = false,
}: {
  title: string;
  sub?: string;
  steps: GuideStep[];
  id?: string;
  band?: LandingBand;
  /** Pill eyebrow. Default "How it works"; pass ''/null to hide the pill. */
  badge?: string | null;
  /** Render the policy-safe zero-CLS ad band after this section (default off). */
  showAdSlot?: boolean;
}) {
  if (!steps.length) return null;
  return (
    <Section id={id} band={band}>
      <SectionHeader badge={badge === undefined ? 'How it works' : badge} title={title} sub={sub} />
      <ol className={cardGridClass(steps.length)}>
        {steps.map((s, i) => {
          const StepIcon = s.icon;
          return (
            <li key={i} className={CARD_CLASS}>
              <div className="mb-3 flex items-center gap-2.5">
                <span className="rounded-lg bg-primary px-2.5 py-1 text-xs font-extrabold tabular-nums text-primary-foreground">
                  {String(i + 1).padStart(2, '0')}
                </span>
                {StepIcon ? (
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <StepIcon className="h-4.5 w-4.5" />
                  </span>
                ) : null}
              </div>
              <h3 className="text-sm font-bold text-foreground sm:text-base">{s.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{s.desc}</p>
              {s.bullets?.length ? (
                <ul className="mt-3 space-y-1.5">
                  {s.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2 text-[13px] leading-relaxed text-muted-foreground">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span className="[overflow-wrap:anywhere]">{b}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ol>
      {showAdSlot ? <AdSafeBannerSlot /> : null}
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
 * FeatureList — "Why Choose Us": elevated cards with a tinted icon container,
 * bold title and clean readable description.
 */
export function FeatureList({
  title,
  sub,
  features,
  band = 'light',
  columns = 2,
  badge,
  showAdSlot = false,
}: {
  title: string;
  sub?: string;
  features: FeatureItem[];
  band?: LandingBand;
  /** Legacy layout hint — 1 renders a stacked single-column card list. */
  columns?: 1 | 2;
  /** Pill eyebrow. Default "Why choose us"; pass ''/null to hide the pill. */
  badge?: string | null;
  /** Render the policy-safe zero-CLS ad band after this section (default off). */
  showAdSlot?: boolean;
}) {
  if (!features.length) return null;
  const gridClass =
    columns === 1
      ? 'mx-auto grid max-w-3xl grid-cols-1 gap-5'
      : cardGridClass(features.length);
  return (
    <Section band={band}>
      <SectionHeader badge={badge === undefined ? 'Why choose us' : badge} title={title} sub={sub} />
      <div className={gridClass}>
        {features.map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className={CARD_CLASS}>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-foreground sm:text-[15px]">{f.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{f.desc}</p>
            </div>
          );
        })}
      </div>
      {showAdSlot ? <AdSafeBannerSlot /> : null}
    </Section>
  );
}

/* ──────────────────────────── 3. USE-CASE ROWS ────────────────────────────── */

/**
 * UseCaseList — same elevated card pattern as FeatureList, for "Use Cases".
 */
export function UseCaseList({
  title,
  sub,
  useCases,
  band = 'light',
  columns = 2,
  badge,
  showAdSlot = false,
}: {
  title: string;
  sub?: string;
  useCases: FeatureItem[];
  band?: LandingBand;
  /** Legacy layout hint — 1 renders a stacked single-column card list. */
  columns?: 1 | 2;
  /** Pill eyebrow. Default "Use cases"; pass ''/null to hide the pill. */
  badge?: string | null;
  /** Render the policy-safe zero-CLS ad band after this section (default off). */
  showAdSlot?: boolean;
}) {
  return (
    <FeatureList
      title={title}
      sub={sub}
      features={useCases}
      band={band}
      columns={columns}
      badge={badge === undefined ? 'Use cases' : badge}
      showAdSlot={showAdSlot}
    />
  );
}

/* ──────────────────────────────── 4. FAQ ──────────────────────────────────── */

export type FaqItem = { q: string; a: string };

/**
 * ToolFaq — THE unified FAQ section: centered max-w-3xl accordion stack with
 * crisp borders and a smooth open animation. Semantic <details>/<summary>
 * keeps every Q&A crawlable and indexable (long-tail SEO).
 */
export function ToolFaq({
  title = 'Frequently Asked Questions',
  sub,
  faqs,
  id = 'faq',
  band = 'light',
  badge,
  showAdSlot = false,
}: {
  title?: string;
  sub?: string;
  faqs: FaqItem[];
  id?: string;
  band?: LandingBand;
  /** Pill eyebrow. Default "FAQ"; pass ''/null to hide the pill. */
  badge?: string | null;
  /** Render the policy-safe zero-CLS ad band after this section (default off). */
  showAdSlot?: boolean;
}) {
  if (!faqs.length) return null;
  return (
    <Section id={id} band={band}>
      <div className="mx-auto max-w-3xl">
        <SectionHeader badge={badge === undefined ? 'FAQ' : badge} title={title} sub={sub} />
        <div className="space-y-2.5">
          {faqs.map((item, i) => (
            <details
              key={i}
              className="group rounded-xl border border-border/70 bg-card p-3 shadow-sm transition-colors hover:border-border sm:p-4"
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
              <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground motion-safe:group-open:animate-in motion-safe:group-open:fade-in-50 motion-safe:group-open:slide-in-from-top-1 sm:text-sm">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
      {showAdSlot ? <AdSafeBannerSlot /> : null}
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
 * (Intentionally untouched by the v2 landing redesign.)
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
