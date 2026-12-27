'use client';

/**
 * CategoryHubClient — premium marketing hub page for a tool category.
 * (Same design language as the PDF hub: split hero, popular-tools strip,
 * stats bar, 3-view-mode tool grid, how-it-works, use cases, trust, SEO
 * article, FAQ, final CTA.)
 *
 * Difference vs the PDF hub: the hero visual is a CLEAN product mockup from
 * CategoryMockups (no AI-generated illustration), and "How It Works" uses a
 * written StepsVisual card instead of a cartoon workflow image.
 *
 * All content comes from category-hub-data.ts (shared with the server pages
 * that emit metadata + JSON-LD).
 */

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowRight, Grid3x3, Layers, LayoutGrid, Sparkles, Star, Globe, Zap, Shield,
} from '@/components/shared/sprite-icons';
import { Card, CardContent } from '@/components/ui/card';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { MockVisual, StepsVisual } from '@/components/shared/CategoryMockups';
import {
  CATEGORY_HUBS, hubFlatTools, hubToolCount,
  type HubKind, type HubTool, type HubConfig,
} from '@/lib/category-hub-data';
import { scrollToSection } from '@/lib/scroll';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── View modes for the tools grid (same switcher pattern as the PDF hub) ───

type ViewMode = 'group' | 'az' | 'compact';
const VIEW_TABS: { id: ViewMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'group', label: 'By Group', icon: LayoutGrid },
  { id: 'az', label: 'A-Z List', icon: Layers },
  { id: 'compact', label: 'Compact', icon: Grid3x3 },
];

// ─── Shared card renderers (identical styling across view modes) ─────────────

function ToolCard({ tool }: { tool: HubTool }) {
  const Icon = tool.icon;
  return (
    <Link key={tool.href} href={tool.href} className="group no-underline">
      <Card className="border-border/40 hover:border-primary/60 hover:shadow-lg hover:-translate-y-0.5 transition-all h-full">
        <CardContent className="p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0 group-hover:bg-primary/15 transition-colors">
              <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h4 className="text-sm sm:text-base font-bold text-foreground group-hover:text-primary transition-colors">
                  {tool.label}
                </h4>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>
              <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed mt-1">{tool.desc}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function CompactCard({ tool }: { tool: HubTool }) {
  const Icon = tool.icon;
  return (
    <Link key={tool.href} href={tool.href} title={tool.desc} className="group no-underline">
      <Card className="border-border/40 hover:border-primary/60 hover:shadow-md hover:-translate-y-0.5 transition-all h-full">
        <CardContent className="p-3 sm:p-4 text-center">
          <div className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg bg-primary/10 text-primary mb-2 group-hover:bg-primary/15 transition-colors">
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <h4 className="text-[10px] sm:text-xs font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
            {tool.label}
          </h4>
        </CardContent>
      </Card>
    </Link>
  );
}

// ─── Page component ──────────────────────────────────────────────────────────

export default function CategoryHubClient({ kind }: { kind: HubKind }) {
  const [viewMode, setViewMode] = useState<ViewMode>('group');
  const hub: HubConfig = CATEGORY_HUBS[kind];
  const total = hubToolCount(kind);
  const allTools = hubFlatTools(kind);

  const BadgeIcon = hub.badgeIcon;
  const gradientId = `hub-underline-${kind}`;

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">

        {/* ═══════════════ SECTION 1: SPLIT HERO (text left · product mockup right) ═══════════════ */}
        <section className="relative overflow-hidden bg-gradient-to-br from-primary-gradient-from/10 via-background to-background">
          <div className="absolute top-0 -right-32 w-96 h-96 bg-primary/10 rounded-full blur-3xl opacity-60 pointer-events-none" aria-hidden="true" />
          <div className="absolute bottom-0 -left-32 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl opacity-40 pointer-events-none" aria-hidden="true" />

          <div className="relative px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-16 lg:py-20">
            <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-8 lg:gap-12 items-center min-w-0">

              {/* LEFT: hook + CTAs + trust badges */}
              <div className="text-center lg:text-left max-w-xl mx-auto lg:mx-0 min-w-0">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-[10px] sm:text-xs font-semibold uppercase tracking-wider mb-4 sm:mb-5">
                  <BadgeIcon className="h-3.5 w-3.5" />
                  {hub.hero.badge}
                </div>
                <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-[-0.03em] text-foreground leading-[1.05] mb-4 sm:mb-5">
                  {hub.hero.hookPre}{' '}
                  {/* The gradient phrase must stay breakable on narrow screens:
                      a plain inline-block is one unbreakable 393px min-content
                      box and the H1 clips off-screen at 375px. Percentage
                      max-width is ignored during min-content sizing, so the
                      cap uses an absolute viewport unit instead — it only
                      binds below ~600px and lets the phrase wrap internally
                      (the underline SVG stretches to the wrapped width). */}
                  <span className="relative inline-block max-w-[calc(100vw-2rem)]">
                    <span className="relative z-10 bg-gradient-to-r from-primary-gradient-from to-primary-gradient-to bg-clip-text text-transparent">
                      {hub.hero.hookGradient}
                    </span>
                    <svg className="absolute -bottom-1 left-0 w-full" viewBox="0 0 200 12" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" aria-hidden="true">
                      <path d="M2 9C50 4 150 4 198 9" stroke={`url(#${gradientId})`} strokeWidth="3" strokeLinecap="round" fill="none" />
                      <defs>
                        <linearGradient id={gradientId} x1="0" y1="0" x2="200" y2="0" gradientUnits="userSpaceOnUse">
                          <stop stopColor="var(--tw-gradient-from, #6366f1)" />
                          <stop offset="1" stopColor="var(--tw-gradient-to, #8b5cf6)" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </span>
                  {hub.hero.hookPost}
                  <br className="hidden sm:block" /> In your browser.
                </h1>
                <p className="text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed mb-6 sm:mb-8 max-w-lg mx-auto lg:mx-0">
                  {hub.hero.sub}
                </p>

                {/* CTAs */}
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 sm:gap-3 mb-6 sm:mb-8">
                  {/* In-page anchor (e.g. #categories) renders as a smooth-scroll
                      BUTTON — never a hash <a> — so the URL bar stays clean
                      (/barcode/ never becomes /barcode/#categories). Same UX,
                      zero URL change, no reload. */}
                  {hub.hero.ctaPrimary.href.startsWith('#') ? (
                    <button
                      type="button"
                      onClick={() => scrollToSection(hub.hero.ctaPrimary.href.slice(1))}
                      className="inline-flex items-center gap-1.5 px-6 py-3 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold rounded-full active:scale-95 transition-transform shadow-lg shadow-primary/30 no-underline cursor-pointer"
                    >
                      {hub.hero.ctaPrimary.label}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <Link
                      href={hub.hero.ctaPrimary.href}
                      className="inline-flex items-center gap-1.5 px-6 py-3 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold rounded-full active:scale-95 transition-transform shadow-lg shadow-primary/30 no-underline"
                    >
                      {hub.hero.ctaPrimary.label}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                  <Link
                    href={hub.hero.ctaSecondary.href}
                    className="inline-flex items-center gap-1.5 px-6 py-3 bg-background border border-border hover:border-primary/60 hover:bg-muted text-foreground text-xs sm:text-sm font-semibold rounded-full active:scale-95 transition-all no-underline"
                  >
                    <BadgeIcon className="h-3.5 w-3.5" />
                    {hub.hero.ctaSecondary.label}
                  </Link>
                </div>

                {/* Trust badges */}
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4">
                  {[
                    { icon: Shield, label: '100% Private' },
                    { icon: Zap, label: 'Real-time' },
                    { icon: Star, label: 'Free Forever' },
                    { icon: Globe, label: 'Any Device' },
                  ].map((badge) => {
                    const Icon = badge.icon;
                    return (
                      <div key={badge.label} className="flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground">
                        <div className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          <Icon className="h-3 w-3" />
                        </div>
                        <span className="font-semibold text-foreground/80">{badge.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT: clean product mockup (no AI illustration) */}
              {/* min-w-0: without it the mockup's fixed-width chrome forces the
                  grid's implicit track wider than the 375px viewport and the
                  whole hero (H1 included) clips off-screen on mobile. */}
              <div className="relative mx-auto max-w-md lg:max-w-lg w-full min-w-0">
                <div className="absolute inset-0 bg-gradient-to-br from-primary-gradient-from/25 to-primary-gradient-to/25 rounded-3xl blur-2xl scale-105 opacity-60" aria-hidden="true" />
                <div className="relative">
                  <MockVisual kind={hub.kind} />
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ═══════════════ SECTION 2: POPULAR TOOLS STRIP ═══════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-4 sm:mb-6">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Most Popular</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  {hub.popularHeading}
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {hub.popular.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <Link key={tool.href} href={tool.href} className="group no-underline">
                      <Card className="border-border/40 hover:border-primary/60 hover:shadow-xl hover:-translate-y-0.5 transition-all h-full overflow-hidden">
                        <CardContent className="p-4 sm:p-5 relative">
                          <div className="inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to text-white mb-3 shadow-md">
                            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                          </div>
                          <h3 className="text-sm sm:text-base font-bold text-foreground group-hover:text-primary transition-colors mb-0.5">
                            {tool.label}
                          </h3>
                          <p className="text-[10px] sm:text-xs text-muted-foreground leading-tight">{tool.desc}</p>
                          <ArrowRight className="absolute top-1/2 right-3 sm:right-4 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/30 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════ SECTION 3: STATS BAR ═══════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 max-w-5xl mx-auto">
              {hub.stats.map((stat, idx) => (
                <div key={stat.label} className={`text-center ${idx < hub.stats.length - 1 ? 'lg:border-r lg:border-border/40' : ''}`}>
                  <div className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-[-0.03em] bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to bg-clip-text text-transparent mb-1.5">
                    {stat.value}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-foreground mb-0.5">{stat.label}</div>
                  <div className="text-[10px] sm:text-[11px] text-muted-foreground/70 leading-tight max-w-[20ch] mx-auto">{stat.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════ SECTION 4: TOOLS GRID with 3-view switcher ═══════════════ */}
        <section id="categories" className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14">
            <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">All {total} Tools</div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-[-0.03em] text-foreground mb-2 sm:mb-3">
                Pick the right tool for the job
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Every tool is free, browser-based, and works on any device. Switch views to browse by group, scan an alphabetical list, or use the compact icon grid.
              </p>
            </div>

            {/* 3-view-mode switcher */}
            <div className="flex justify-center mb-8 sm:mb-10">
              <div className="inline-flex items-center gap-0.5 p-1 rounded-full bg-muted/60 border border-border/40">
                {VIEW_TABS.map((tab) => {
                  const TabIcon = tab.icon;
                  const isActive = viewMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setViewMode(tab.id)}
                      aria-pressed={isActive}
                      className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-background text-foreground shadow-sm border border-border/60'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <TabIcon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* VIEW: By Group */}
            {viewMode === 'group' && (
              <div className="space-y-10 sm:space-y-14 max-w-6xl mx-auto">
                {hub.groups.map((group) => {
                  const GroupIcon = group.icon;
                  return (
                    <div key={group.id} id={group.id} className="scroll-mt-14">
                      <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
                        <div className={`inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-gradient-to-br ${group.accent} text-white shrink-0 shadow-md`}>
                          <GroupIcon className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-foreground leading-tight">{group.name}</h3>
                          <p className="text-[11px] sm:text-xs text-muted-foreground leading-tight">{group.blurb}</p>
                        </div>
                        <div className="ml-auto text-[10px] sm:text-xs text-muted-foreground/60 shrink-0 font-semibold uppercase tracking-wider">
                          {group.tools.length} tool{group.tools.length === 1 ? '' : 's'}
                        </div>
                      </div>
                      <div className={`grid gap-3 sm:gap-4 ${group.tools.length === 1 ? 'grid-cols-1 max-w-md' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
                        {group.tools.map((tool) => (
                          <ToolCard key={tool.href} tool={tool} />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* VIEW: A-Z */}
            {viewMode === 'az' && (
              <div className="max-w-6xl mx-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  {allTools.map((tool) => (
                    <ToolCard key={tool.href} tool={tool} />
                  ))}
                </div>
              </div>
            )}

            {/* VIEW: Compact */}
            {viewMode === 'compact' && (
              <div className="max-w-6xl mx-auto">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3">
                  {allTools.map((tool) => (
                    <CompactCard key={tool.href} tool={tool} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ═══════════════ SECTION 5: HOW IT WORKS (written steps — no AI illustration) ═══════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14">
            <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">

              {/* Left: clean steps visual */}
              <div className="order-2 lg:order-1">
                <StepsVisual title={hub.stepsTitle} steps={hub.steps} />
              </div>

              {/* Right: heading + steps text */}
              <div className="order-1 lg:order-2">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-foreground mb-3 sm:mb-4">
                  Three steps. No sign-up.
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-6 sm:mb-8 max-w-md">
                  Everything runs inside your browser — no uploads, no queue, no account. Pick a tool, give it your input, and the result is on your device in seconds.
                </p>
                <div className="space-y-4">
                  {hub.steps.map((step, i) => (
                    <div key={step.title} className="flex items-start gap-4">
                      <div className="relative shrink-0">
                        <div className="inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <span className="text-xs font-bold tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                        </div>
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm sm:text-base font-bold text-foreground mb-1">{step.title}</h4>
                        <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ═══════════════ SECTION 6: USE CASES (4 cards) ═══════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14">
            <div className="max-w-6xl mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">What You Can Do</div>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-[-0.03em] text-foreground mb-2 sm:mb-3">
                  {hub.useCasesHeading}
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {hub.useCasesSub}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {hub.useCases.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <Card key={feature.title} className="border-border/40 hover:border-primary/60 hover:shadow-lg transition-all h-full overflow-hidden">
                      <CardContent className="p-5 sm:p-6">
                        <div className="flex items-start gap-4 mb-3 sm:mb-4">
                          <div className={`inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-gradient-to-br ${feature.accent} text-white shrink-0 shadow-md`}>
                            <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-base sm:text-lg font-bold text-foreground mb-1 leading-tight">{feature.title}</h3>
                            <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{feature.desc}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {feature.chips.map((chip) => (
                            <span key={chip} className="inline-flex items-center rounded-md bg-muted/50 border border-border/40 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                              {chip}
                            </span>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════ SECTION 7: SEO ARTICLE ═══════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14">
            <div className="max-w-3xl mx-auto">
              <article className="prose-qre">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Learn</div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-foreground mb-2 sm:mb-3">
                  {hub.seoHeading}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed mb-6">{hub.seoIntro}</p>

                {hub.seoArticle.map((block) => (
                  <div key={block.h} className="mt-6 sm:mt-8">
                    <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground mb-2 sm:mb-3">{block.h}</h3>
                    {block.paragraphs?.map((p, i) => (
                      <p key={i} className="text-[13px] sm:text-sm text-muted-foreground leading-relaxed mb-3">{p}</p>
                    ))}
                    {block.bullets && (
                      <ul className="space-y-2 mb-3">
                        {block.bullets.map((b, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="mt-[7px] h-1.5 w-1.5 rounded-full bg-primary/50 shrink-0" />
                            <span className="text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}

                <p className="mt-8">
                  <button
                    type="button"
                    onClick={() => scrollToSection('categories')}
                    className="text-primary font-semibold hover:underline no-underline cursor-pointer"
                  >
                    Jump back to the {hub.hero.ctaPrimary.label.toLowerCase()} ↑
                  </button>
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════ SECTION 8: FAQ ═══════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-6 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-foreground">
                  Common questions
                </h2>
              </div>
              <div className="space-y-2">
                {hub.faq.map((item) => (
                  <details key={item.q} className="group rounded-xl border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════ SECTION 9: FINAL CTA ═══════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to overflow-hidden">
          <div className="absolute top-0 right-0 w-72 h-72 bg-white/10 rounded-full blur-3xl opacity-50 pointer-events-none" aria-hidden="true" />
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-white/10 rounded-full blur-3xl opacity-30 pointer-events-none" aria-hidden="true" />

          <div className="relative px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-12 sm:py-16 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white text-[10px] sm:text-xs font-semibold uppercase tracking-wider mb-4">
              <Sparkles className="h-3.5 w-3.5" />
              Ready to start?
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-3 sm:mb-4 leading-tight">
              {hub.finalCta.title}
            </h2>
            <p className="text-xs sm:text-sm md:text-base text-white/80 mb-6 sm:mb-8 max-w-xl mx-auto leading-relaxed">
              {hub.finalCta.sub}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              <Link
                href={hub.finalCta.ctaHref}
                className="inline-flex items-center gap-1.5 px-6 py-3 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-full active:scale-95 transition-transform shadow-xl no-underline"
              >
                {hub.finalCta.ctaLabel}
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Link>
              <button
                type="button"
                onClick={() => scrollToSection('categories')}
                className="inline-flex items-center gap-1.5 px-6 py-3 bg-white/10 text-white border border-white/30 hover:bg-white/20 text-xs sm:text-sm font-semibold rounded-full active:scale-95 transition-all no-underline cursor-pointer"
              >
                Browse all {total} tools
              </button>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
