'use client';

import Link from 'next/link';

/**
 * P3.2 below-fold island — sections 2..9 of the premium home experience.
 * Split out of PremiumHomePage so the SSR HTML carries ONLY the first screen
 * (header + hero tool + SEO content + footer); everything below the fold is
 * client-mounted from a separate chunk after hydration (dynamic, ssr:false).
 *
 * Crawl safety: PremiumFooter (all tool/category links) and ToolSeoContent
 * stay server-rendered; sitemap.xml still lists every URL; Googlebot renders
 * this island's JS on every crawl (links reachable post-hydration).
 */
import Image from 'next/image';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import CategoryMarketingSections from '@/components/shared/CategoryMarketingSections';
import { CATEGORIES, TOTAL_TYPES, getActivePopularTypes } from '@/lib/qr-types';
import { getCategorySlugById } from '@/lib/category-seo-config';
import { useIsMobile } from '@/hooks/use-mobile';
import { useModeStore } from '@/lib/mode-store';
import { Card, CardContent } from '@/components/ui/card';
import OfflinePackButton from '@/components/shared/OfflinePackButton';
import {
  QrCode, Layers, Zap, Shield, Lock, Palette, ArrowRight, CheckCircle2,
  ChevronRight, Globe, ShieldCheck, Sparkles,
} from '@/components/shared/sprite-icons';
import {
  WHATS_NEW_CARDS, SAFETY_BADGES, FEATURE_CARDS, MARKETING_STATS,
} from './PremiumHomePage';
import {
  TOOL_HREF, TOTAL_CATEGORIES, QUICK_CATEGORIES, CATEGORY_DEMO_IMAGES,
  DEFAULT_CATEGORY_DEMO, PWAInstallCardContent,
} from './PremiumHomePage';

const POPULAR_TYPES = getActivePopularTypes();

interface PremiumHomeBelowFoldProps {
  handleGetStarted: () => void;
  handleFeatureClick: (feature: string) => void;
  handleCategoryClick: (categoryId: number) => void;
  handlePopularTypeClick: (typeId: number) => void;
}

export default function PremiumHomeBelowFold({
  handleGetStarted,
  handleFeatureClick,
  handleCategoryClick,
  handlePopularTypeClick,
}: PremiumHomeBelowFoldProps) {
  const isMobile = useIsMobile();
  const setMode = useModeStore((s) => s.setMode);
  const [hoveredCategoryId, setHoveredCategoryId] = useState<number | null>(null);
  void isMobile; void setMode; void Image;

  return (
    <>
      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 2: CTA + STATS (mobile only — on desktop, these are in the hero)
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative bg-background lg:hidden">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-6">
          <div className="flex flex-col items-center">
            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-2.5 mb-4 sm:mb-6">
              <Button
                asChild
                size="lg"
                className="h-11 px-6 text-sm font-semibold bg-primary text-primary-foreground shadow-lg shadow-primary/25 rounded-xl active:scale-95 transition-transform w-full sm:w-auto"
              >
                <Link prefetch={false} href={TOOL_HREF.single} onClick={(e) => { e.preventDefault(); handleGetStarted(); }} aria-label="Create QR Code">
                  <QrCode className="h-4.5 w-4.5 mr-2" />
                  Create QR Code
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                className="h-11 px-6 text-sm font-semibold bg-muted border-2 border-border text-foreground hover:bg-accent hover:border-border/80 rounded-xl active:scale-95 transition-all w-full sm:w-auto"
              >
                <Link prefetch={false} href={TOOL_HREF.customize} onClick={(e) => { e.preventDefault(); handleFeatureClick('customize'); }} aria-label="Customize Design">
                  <Palette className="h-4 w-4 mr-2" />
                  Customize Design
                </Link>
              </Button>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-4 gap-2 sm:gap-4 max-w-sm sm:max-w-md w-full">
              {[
                { value: TOTAL_TYPES.toLocaleString() + '+', label: 'QR Types', icon: QrCode },
                { value: TOTAL_CATEGORIES.toString(), label: 'Categories', icon: Layers },
                { value: '7', label: 'Power Tools', icon: Zap },
                { value: '100%', label: 'Browser-Based', icon: Shield },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex flex-col items-center gap-0.5 text-center">
                    <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-primary/10">
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />
                    </div>
                    <span className="text-xs sm:text-lg font-bold text-foreground tabular-nums">
                      {stat.value}
                    </span>
                    <span className="text-[8px] sm:text-[10px] text-muted-foreground font-medium leading-tight">{stat.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 2.5: WHAT'S NEW — Extension, PWA & Tool Updates
          ─────────────────────────────────────────────────────────────────
          Premium, AdSense-safe highlight section.
          • 3 cards: Chrome Extension · Installable PWA · Recent Tool Updates
          • Safety strip: GPL · On-Device · No Tracking · No Ads in Tools
          • All CTAs are factual, no clickbait ("View extension", "Try updated
            tool", native "Add to Home Screen" button — no "DOWNLOAD NOW!").
          ═══════════════════════════════════════════════════════════════════ */}
      <section
        data-scroll-section
        aria-label="What's new — extension, installable web app, and tool updates"
        className="relative bg-background"
      >
        {/* Subtle decorative glow — radial-gradient (no GPU compositing layer) */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[80%] h-32 pointer-events-none" style={{ background: 'radial-gradient(ellipse at center top, oklch(0.42 0.251 269 / 0.05) 0%, transparent 70%)' }} />

        <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          {/* Header — left-aligned editorial style, matches Section 3 pattern */}
          <div className="max-w-2xl mb-5 sm:mb-8">
            <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              What&apos;s New
            </div>
            <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
              Extension, Web App, Plugin, API &amp; Tool Updates
            </h2>
            <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
              Latest improvements — free Chrome extension, installable PWA, WordPress plugin, and new PDF &amp; transparent-PNG support in our QR tools. All on-device, zero tracking, zero harm.
            </p>
          </div>

          {/* Highlight cards — 5 columns desktop / 2 columns tablet / 1 column mobile.
              Card padding kept at p-3 sm:p-4 for tighter 5-column fit on desktop. */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-3">
            {WHATS_NEW_CARDS.map((card) => {
              const Icon = card.icon;
              const isPWA = card.cta === ''; // PWA card uses dynamic install handler
              const isToolMode = card.mode !== '' && card.mode !== undefined;
              const inner = (
                <>
                  <div className="flex items-start gap-2.5 sm:gap-3 mb-2 sm:mb-3">
                    <div className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${card.accent} text-white shadow-sm shrink-0`}>
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5 sm:mb-1 flex-wrap">
                        <h3 className="text-[12px] sm:text-sm font-bold text-foreground leading-tight">{card.title}</h3>
                        <span className="inline-flex items-center text-[8px] sm:text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border/40">
                          {card.badge}
                        </span>
                      </div>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.body}</p>
                    </div>
                  </div>
                  {isPWA ? (
                    <>
                      <PWAInstallCardContent />
                      {/* File 38 STEP 3: one-tap whole-toolkit offline pack */}
                      <div className="mt-2">
                        <OfflinePackButton />
                      </div>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-foreground group-hover:text-primary transition-colors min-h-[28px]">
                      {card.cta}
                      <ChevronRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </span>
                  )}
                </>
              );

              if (isPWA) {
                // PWA card — non-link wrapper (install button is interactive inside)
                return (
                  <div
                    key={card.title}
                    className="group flex flex-col p-3 sm:p-4 rounded-xl border border-border/40 bg-card hover:border-border/80 hover:bg-accent/40 transition-all"
                  >
                    {inner}
                  </div>
                );
              }

              if (isToolMode) {
                // Tool-mode card — instant client nav (setMode + pushState, no RSC fetch)
                return (
                  <Link prefetch={false}
                    key={card.title}
                    href={card.href}
                    onClick={(e) => { e.preventDefault(); handleFeatureClick(card.mode); }}
                    className="group flex flex-col p-3 sm:p-4 rounded-xl border border-border/40 bg-card hover:border-border/80 hover:bg-accent/40 transition-all no-underline active:scale-[0.99]"
                    style={{ touchAction: 'manipulation' }}
                  >
                    {inner}
                  </Link>
                );
              }

              // Regular internal route (e.g. /chrome-extension/, /wordpress-plugin/) — real <Link href>,
              // Next.js handles client-side RSC navigation. Honest, SEO-friendly,
              // Googlebot can follow it directly.
              return (
                <Link prefetch={false}
                  key={card.title}
                  href={card.href}
                  className="group flex flex-col p-3 sm:p-4 rounded-xl border border-border/40 bg-card hover:border-border/80 hover:bg-accent/40 transition-all no-underline active:scale-[0.99]"
                  style={{ touchAction: 'manipulation' }}
                >
                  {inner}
                </Link>
              );
            })}
          </div>

          {/* Safety strip — zero-harm guarantee */}
          <div className="mt-5 sm:mt-8 rounded-xl border border-border/40 bg-muted/20 p-3 sm:p-5">
            <div className="flex items-center gap-2 mb-2.5 sm:mb-3">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span className="text-[11px] sm:text-xs font-semibold text-foreground">Full Safety — Zero Harm</span>
              <span className="text-[9px] sm:text-[10px] text-muted-foreground/70 hidden sm:inline">How QREndless stays safe</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
              {SAFETY_BADGES.map((badge) => {
                const Icon = badge.icon;
                return (
                  <div
                    key={badge.label}
                    className="flex items-start gap-2 sm:gap-2.5 p-2 sm:p-2.5 rounded-lg bg-card/60 border border-border/20"
                  >
                    <div className="inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md bg-muted/60 shrink-0">
                      <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-foreground" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">{badge.label}</span>
                      <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">{badge.detail}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 3: TOOL CARDS + MARKETING STATS — Mobile-First
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative bg-muted/30">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          {/* Editorial left-aligned header — varies from centered pattern on other sections */}
          <div className="max-w-2xl mb-5 sm:mb-8">
            <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">7 Free Tools</div>
            <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
              Everything You Need to Create QR Codes
            </h2>
            <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
              Professional QR code tools, completely free. Click any tool to get started — no sign-up, no watermarks.
            </p>
          </div>

          {/* Tool cards — all clickable, open real tools */}
          <div
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-2.5 sm:gap-4 mt-5 sm:mt-8"
          >
            {FEATURE_CARDS.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <Link prefetch={false}
                  key={feature.title}
                  href={TOOL_HREF[feature.mode]}
                  onClick={(e) => { e.preventDefault(); handleFeatureClick(feature.mode); }}
                  className="group flex flex-col items-center sm:items-start gap-2 sm:gap-3 p-3 sm:p-5 rounded-xl border border-border/40 bg-card hover:bg-accent/50 hover:border-border/80 transition-all text-center sm:text-left active:scale-[0.98] no-underline"
                  style={{ touchAction: 'manipulation' }}
                >
                  <div className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${feature.color} text-white shadow-sm`}>
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[11px] sm:text-sm font-bold text-foreground mb-0.5 sm:mb-1">{feature.title}</h3>
                    <p className="text-[9px] sm:text-[11px] text-muted-foreground leading-relaxed hidden sm:block">{feature.description}</p>
                    <p className="text-[9px] sm:text-[11px] text-muted-foreground leading-snug sm:hidden line-clamp-2">{feature.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Marketing stats — non-clickable, informational only */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mt-5 sm:mt-6">
            {MARKETING_STATS.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="flex items-center gap-2 sm:gap-2.5 p-2.5 sm:p-3 rounded-lg bg-card/60 border border-border/20"
                >
                  <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-muted/60 shrink-0">
                    <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">{stat.label}</span>
                    <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">{stat.detail}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 4: CATEGORIES — Split layout: grid left + demo QR right
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section id="categories-section" className="relative bg-background scroll-mt-14">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          <SectionHeader
            badge={`${TOTAL_CATEGORIES} Categories`}
            title="Choose Your QR Code Category"
            subtitle="QR codes for payments, packaging, social media, business cards, WiFi, restaurants, healthcare, and more."
          />

          <div className="mt-5 sm:mt-8 flex flex-col lg:flex-row gap-5 sm:gap-6">
            {/* Left: Category grid — v15: 3 columns on mobile too (was 2) */}
            <div
              className="flex-1 min-w-0 grid grid-cols-3 sm:grid-cols-3 lg:grid-cols-3 gap-1.5 sm:gap-3"
            >
              {QUICK_CATEGORIES.map((cat, i) => (
                <button
                  key={cat.id}
                  custom={i}
                  onClick={() => {
                    // v15: Single tap opens tool on ALL devices (mobile + desktop)
                    handleCategoryClick(cat.id);
                  }}
                  onMouseEnter={() => !isMobile && setHoveredCategoryId(cat.id)}
                  onMouseLeave={() => !isMobile && setHoveredCategoryId(null)}
                  onFocus={() => !isMobile && setHoveredCategoryId(cat.id)}
                  onBlur={() => !isMobile && setHoveredCategoryId(null)}
                  className={`group flex items-start gap-2 sm:gap-3 p-2.5 sm:p-3.5 rounded-xl border transition-all text-left active:scale-[0.98] min-h-[52px] sm:min-h-[60px] ${
                    hoveredCategoryId === cat.id
                      ? 'border-primary/60 bg-primary/5 shadow-sm'
                      : 'border-border/40 bg-card hover:bg-accent/40 hover:border-border/80'
                  }`}
                  style={{ touchAction: 'manipulation' }}
                >
                  <span className="text-lg sm:text-2xl shrink-0 mt-0.5">{cat.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] sm:text-xs font-semibold text-foreground truncate group-hover:text-primary dark:group-hover:text-primary transition-colors">
                        {cat.name}
                      </span>
                      <ChevronRight className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                    <span className="text-[9px] sm:text-[10px] text-muted-foreground/60 tabular-nums">
                      {cat.types} types
                    </span>
                  </div>
                  {/* Hidden crawlable link for Googlebot — points to specific category URL */}
                  <Link prefetch={false} href={getCategorySlugById(cat.id) ? `/qr-generator/${getCategorySlugById(cat.id)}/` : TOOL_HREF.single} className="sr-only" tabIndex={-1} onClick={(e) => e.preventDefault()}>Open {cat.name} QR codes</Link>
                </button>
              ))}
            </div>

            {/* Right: Demo QR image — changes on hover, static for SEO */}
            <div className="lg:w-[280px] xl:w-[300px] shrink-0">
              <div className="sticky top-20 rounded-xl border border-border/40 bg-card p-4 sm:p-5 text-center">
                {/* QR demo image with SEO alt text */}
                <figure className="relative">
                  <div className="relative w-full aspect-square rounded-lg scroll-clip bg-muted/20 border border-border/20">
                    <Image
                      src={(hoveredCategoryId ? CATEGORY_DEMO_IMAGES[hoveredCategoryId] ?? DEFAULT_CATEGORY_DEMO : DEFAULT_CATEGORY_DEMO).src}
                      alt={(hoveredCategoryId ? CATEGORY_DEMO_IMAGES[hoveredCategoryId] ?? DEFAULT_CATEGORY_DEMO : DEFAULT_CATEGORY_DEMO).alt}
                      fill
                      sizes="280px"
                      className="object-contain p-3 transition-all duration-300"
                      priority
                    />
                  </div>
                  <figcaption className="mt-3 text-xs sm:text-sm font-semibold text-foreground">
                    {(hoveredCategoryId ? CATEGORY_DEMO_IMAGES[hoveredCategoryId] ?? DEFAULT_CATEGORY_DEMO : DEFAULT_CATEGORY_DEMO).label}
                  </figcaption>
                  <p className="mt-1 text-[10px] sm:text-[11px] text-muted-foreground leading-snug">
                    <span className="md:hidden">Tap a category to preview, tap again to open</span>
                    <span className="hidden md:inline">Hover a category to preview its QR code type</span>
                  </p>
                </figure>
                {/* Hidden SEO images — all category demos rendered for crawler discovery */}
                <div className="sr-only" aria-hidden="true">
                  {QUICK_CATEGORIES.map((cat) => {
                    const demo = CATEGORY_DEMO_IMAGES[cat.id];
                    return demo ? (
                      <Image key={cat.id} src={demo.src} alt={demo.alt} width={400} height={400} loading="lazy" />
                    ) : null;
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* View all categories button */}
          <div
            className="mt-4 sm:mt-6 flex justify-center"
          >
            <Button
              variant="outline"
              onClick={() => {
                const el = document.getElementById('all-categories');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="gap-2 text-xs sm:text-sm rounded-xl active:scale-95 transition-transform"
            >
              View All {TOTAL_CATEGORIES} Categories
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 4.5: CATEGORY MARKETING — Barcode, Calculators, Image, PDF, Generators
          Split-type layout (image one side, info other side) — matches iLovePDF/Smallpdf
          QR hero section is NOT touched — this is BELOW the existing content.
          ═══════════════════════════════════════════════════════════════════ */}
      <CategoryMarketingSections />

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 5: POPULAR QR TYPES
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative bg-muted/20">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          <SectionHeader
            badge="Popular Types"
            title="Most Used QR Code Types"
            subtitle="The most popular QR code types people search for — URL, WiFi, vCard, UPI, email, and more. Click any to create instantly."
          />

          <div
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-1.5 sm:gap-2 mt-5 sm:mt-8"
          >
            {POPULAR_TYPES.slice(0, 18).map((type, i) => (
              <button
                key={type.id}
                custom={i}
                onClick={() => handlePopularTypeClick(type.id)}
                className="group flex items-center gap-2 p-2 sm:p-2.5 rounded-lg border border-border/30 bg-card hover:bg-accent/40 hover:border-border/70 transition-all text-left active:scale-95 min-h-[44px]"
                style={{ touchAction: 'manipulation' }}
              >
                <span className="text-sm sm:text-base shrink-0">{type.icon}</span>
                <span className="text-[10px] sm:text-[11px] font-medium text-foreground truncate group-hover:text-primary dark:group-hover:text-primary transition-colors">
                  {type.name}
                </span>
                {/* Hidden crawlable link for Googlebot */}
                <Link prefetch={false} href={TOOL_HREF.single} className="sr-only" tabIndex={-1} onClick={(e) => e.preventDefault()}>Create {type.name} QR code</Link>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 6: ALL CATEGORIES GRID (Expanded)
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section id="all-categories" className="relative bg-background scroll-mt-14">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          <SectionHeader
            badge="Browse All"
            title="All QR Code Categories"
            subtitle="Browse all 38 QR code categories — from payments and WiFi to healthcare and smart cities."
          />

          <div
            className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-1.5 sm:gap-2.5 mt-5 sm:mt-8"
          >
            {CATEGORIES.filter((c) => c.id !== 39).map((cat, _i) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryClick(cat.id)}
                className="group flex items-center gap-2 p-2 sm:p-3 rounded-lg border border-border/30 bg-card hover:bg-accent/40 hover:border-border/70 transition-all text-left active:scale-95 min-h-[44px]"
                style={{ touchAction: 'manipulation' }}
              >
                <span className="text-base sm:text-xl shrink-0">{cat.icon}</span>
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] sm:text-[11px] font-medium text-foreground truncate block group-hover:text-primary dark:group-hover:text-primary transition-colors">
                    {cat.name}
                  </span>
                  <span className="text-[9px] sm:text-[10px] text-muted-foreground/50 tabular-nums">
                    {cat.typeCount} types
                  </span>
                </div>
                {/* Hidden crawlable link for Googlebot — points to specific category URL */}
                <Link prefetch={false} href={getCategorySlugById(cat.id) ? `/qr-generator/${getCategorySlugById(cat.id)}/` : TOOL_HREF.single} className="sr-only" tabIndex={-1} onClick={(e) => e.preventDefault()}>Open {cat.name} QR codes</Link>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 7: TRUST & PRIVACY
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative bg-muted/30">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          {/* Editorial left-aligned header — breaks the repetitive centered badge pattern */}
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-2">
              <Lock className="h-3.5 w-3.5" />
              Privacy First
            </div>
            <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground text-left">
              Your Data Stays Yours
            </h2>
            <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed text-left">
              Every QR code is generated entirely in your browser. No servers, no tracking, no sign-up — just private, instant results.
            </p>
          </div>

          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mt-5 sm:mt-8"
          >
            {[
              {
                icon: Lock,
                title: 'Generated In-Browser',
                desc: 'QR codes are created on your device using WebAssembly. Your data never touches a server.',
                accent: 'bg-primary/10 text-primary',
              },
              {
                icon: Shield,
                title: 'No Servers to Hack',
                desc: 'There is no backend storing your inputs. Nothing to breach, nothing to leak, nothing to sell.',
                accent: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
              },
              {
                icon: Globe,
                title: 'Works Offline',
                desc: 'Installed as a PWA, the full toolkit runs without internet. Generate QR codes anywhere, anytime.',
                accent: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
              },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <div key={item.title}>
                  <Card className="h-full border-border/30">
                    <CardContent className="p-4 sm:p-6 flex flex-col items-start text-left">
                      <div className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl ${item.accent} mb-2 sm:mb-3`}>
                        <Icon className="h-5 w-5 sm:h-5.5 sm:w-5.5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1 sm:mb-1.5">{item.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{item.desc}</p>
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 8: WHAT IS A QR CODE? (Educational)
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative bg-background">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          <div className="max-w-3xl mx-auto">
            {/* Editorial header — magazine-style, not templated badge */}
            <div className="mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Learn</div>
              <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
                What Is a QR Code?
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                A short, practical guide — what QR codes are, how they work, and where they are used today.
              </p>
            </div>

            <div className="space-y-4 sm:space-y-6 text-sm sm:text-base text-muted-foreground leading-relaxed">
              <p>
                A QR code (Quick Response code) is a square barcode that stores information. When you scan it with your phone camera, it opens a website, connects to WiFi, makes a payment, or shows contact details — instantly.
              </p>
              <p>
                QR codes were invented in 1994 by a Japanese company called Denso Wave. They were originally used to track car parts in factories. Today, you see QR codes everywhere — on restaurant menus, business cards, product packaging, event tickets, and payment apps.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 my-4 sm:my-6">
                <Card className="border-border/40">
                  <CardContent className="p-3 sm:p-4">
                    <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1.5 sm:mb-2">Static QR Codes</h3>
                    <p className="text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                      The data inside a static QR code is fixed. Once you create it, the content cannot be changed. Static QR codes are best for WiFi passwords, contact details, and permanent links.
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-border/40">
                  <CardContent className="p-3 sm:p-4">
                    <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1.5 sm:mb-2">How QR Codes Work</h3>
                    <p className="text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                      A QR code stores data as black and white squares in a grid pattern. Your phone camera reads these squares and decodes the information. Error correction lets QR codes work even when partially damaged.
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 pt-2">
                {/* Left column: Use Cases */}
                <div>
                  <h3 className="text-sm sm:text-lg font-bold text-foreground">QR Code Use Cases</h3>
                  <ul className="space-y-1.5 sm:space-y-2 mt-2">
                    {[
                      'Website links — Scan to open a webpage without typing',
                      'WiFi sharing — Let guests connect to your WiFi instantly',
                      'UPI payments — Accept digital payments by scanning',
                      'Business cards — Share your contact info with one scan',
                      'Restaurant menus — Show your menu on phones',
                      'Event tickets — Scan to enter events and venues',
                      'Product info — Show details, reviews, and origin',
                      'App downloads — Link directly to app stores',
                      'Real estate — Property listings & virtual tours',
                      'Marketing — Track scans with UTM parameters',
                      'Healthcare — Patient info & prescriptions',
                      'Education — Course links & attendance',
                      'Retail — Product pages & reviews',
                      'Packaging — Authenticity & instructions',
                      'Logistics — Shipment tracking & delivery updates',
                      'Tourism — Attraction info & audio guides',
                      'Construction — Safety data & inspection reports',
                      'Government — ID verification & document access',
                      'Automotive — Vehicle history & VIN lookup',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary dark:text-foreground shrink-0 mt-0.5" />
                        <span className="text-[11px] sm:text-sm">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {/* Right column: Supported Formats */}
                <div>
                  <h3 className="text-sm sm:text-lg font-bold text-foreground">Supported QR Types & Formats</h3>
                  <ul className="space-y-1.5 sm:space-y-2 mt-2">
                    {[
                      'URL, WiFi, vCard, UPI, Email, SMS, Phone, Geo, Plain text',
                      'PNG, SVG, PDF, EPS, JPEG, WebP, Base64 — 7 export formats',
                      '1,421+ QR code types across 38 categories',
                      'Error correction L, M, Q, H — Level H for logo overlay',
                      'Custom dot styles, finder patterns, frame templates',
                      'Bulk generate 5,000+ QR codes with Grid PDFs & labels',
                      'Decode to JSON, Python, JS, SVG, HTML, CSS, Markdown, Base64',
                      '14 barcode formats — Data Matrix, Aztec, PDF417, EAN-13, UPC-A, Code 128 & more',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary dark:text-foreground shrink-0 mt-0.5" />
                        <span className="text-[11px] sm:text-sm">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 space-y-3">
                <p>
                  QREndless lets you create all of these QR code types and 1,421+ more — completely free, right in your browser. No sign-up needed, no watermarks, and no data ever leaves your device.
                </p>
                <h3 className="text-sm sm:text-lg font-bold text-foreground pt-1">Why Choose QREndless</h3>
                {/* Two-column compact grid — replaces long repetitive bullet list */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1.5 sm:gap-y-2">
                  {[
                    'Free forever — no sign-up or subscription',
                    'No watermarks — your brand, your QR code',
                    'No expiry — QR codes work permanently',
                    'Level H error correction for reliable scans',
                    '100% browser-based — data never leaves device',
                    'Offline PWA — works without internet',
                    'WASM-powered decoding for speed',
                    'No tracking, no accounts, no data collection',
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary dark:text-foreground shrink-0 mt-0.5" />
                      <span className="text-[11px] sm:text-sm">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 9: FINAL CTA
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
        {/* Decorative elements — radial-gradient instead of blur-3xl */}
        <div className="hidden md:block absolute inset-0 pointer-events-none">
          <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 70%)' }} />
          <div className="absolute -bottom-16 -right-16 w-56 h-56 rounded-full" style={{ background: 'radial-gradient(circle, oklch(0.42 0.251 269 / 0.05) 0%, transparent 70%)' }} />
        </div>

        <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
          <div className="flex flex-col items-center text-center">
            <div
            >
              <Badge className="bg-white/15 text-white/90 border-white/20 gap-1.5 mb-3 sm:mb-4 sm:backdrop-blur-sm text-[10px] sm:text-[11px] min-h-[32px]">
                <Zap className="h-3 w-3" />
                Start Creating — It&apos;s Free
              </Badge>

              <h2 className="text-xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                Ready to Create Your QR Code?
              </h2>
              <p className="mt-2 sm:mt-3 text-sm sm:text-base text-white/80 max-w-lg mx-auto">
                No sign-up. No limits. No cost. Create any QR code free in your browser.
              </p>

              <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3">
                <Button
                  asChild
                  size="lg"
                  className="h-12 sm:h-13 px-8 text-sm sm:text-base font-semibold bg-white text-primary hover:bg-white/90 shadow-lg shadow-black/20 rounded-xl active:scale-95 transition-transform w-full sm:w-auto"
                >
                  <Link prefetch={false} href={TOOL_HREF.single} onClick={(e) => { e.preventDefault(); handleGetStarted(); }}>
                    <QrCode className="h-5 w-5 mr-2" />
                    Create QR Code Now
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  className="h-12 sm:h-13 px-6 text-sm sm:text-base font-medium bg-transparent border-2 border-white/30 text-white hover:bg-white/15 hover:border-white/50 rounded-xl active:scale-95 transition-all w-full sm:w-auto"
                >
                  <Link prefetch={false} href={TOOL_HREF.bulk} onClick={(e) => { e.preventDefault(); handleFeatureClick('bulk'); }}>
                    <Layers className="h-4.5 w-4.5 mr-2" />
                    Try Bulk Mode
                  </Link>
                </Button>
              </div>

              {/* Trust line */}
              <div className="mt-4 sm:mt-6 flex flex-col items-center gap-2">
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:gap-4 text-[10px] sm:text-[11px] text-white/70">
                  <span className="flex items-center gap-1 min-h-[28px]">
                    <CheckCircle2 className="h-3 w-3 text-emerald-300/70" />
                    No signup
                  </span>
                  <span className="flex items-center gap-1 min-h-[28px]">
                    <CheckCircle2 className="h-3 w-3 text-emerald-300/70" />
                    No watermarks
                  </span>
                  <span className="flex items-center gap-1 min-h-[28px]">
                    <CheckCircle2 className="h-3 w-3 text-emerald-300/70" />
                    No data collection
                  </span>
                </div>
                <p className="text-[10px] sm:text-[11px] text-white/60">
                  Need many codes at once? Try our <Link prefetch={false} href={TOOL_HREF.bulk} onClick={(e) => { e.preventDefault(); handleFeatureClick('bulk'); }} className="text-white/90 underline underline-offset-2 hover:text-white transition-colors">Free Bulk QR Code Maker</Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          HIDDEN SEO NAV — crawlable <Link prefetch={false} href> links for Googlebot
          Visible section with crawlable links to all tools + popular categories.
          Googlebot can follow these real <a href> links to discover all pages.
          ═══════════════════════════════════════════════════════════════════ */}
      <section data-scroll-section className="relative bg-muted/20" aria-label="QR code tools and categories">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
          <h2 className="text-sm sm:text-base font-bold text-foreground mb-3 sm:mb-4">QR Code Tools &amp; Categories</h2>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs sm:text-sm text-muted-foreground">
            {FEATURE_CARDS.map((feature) => {
              const Icon = feature.icon;
              return (
                <Link prefetch={false}
                  key={feature.mode}
                  href={TOOL_HREF[feature.mode]}
                  onClick={(e) => { e.preventDefault(); handleFeatureClick(feature.mode); }}
                  className="inline-flex items-center gap-1 hover:text-primary transition-colors no-underline text-muted-foreground"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {feature.title}
                </Link>
              );
            })}
          </div>
          <div className="mt-3 sm:mt-4 flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] sm:text-xs text-muted-foreground/70">
            {QUICK_CATEGORIES.map((cat) => (
              <Link prefetch={false}
                key={cat.id}
                href={TOOL_HREF.single}
                onClick={(e) => { e.preventDefault(); handleCategoryClick(cat.id); }}
                className="inline-flex items-center gap-1 hover:text-primary transition-colors no-underline text-muted-foreground/70"
              >
                <span>{cat.icon}</span>
                {cat.name} QR Codes
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

// ─── Reusable Section Header ────────────────────────────────────────────────

function SectionHeader({
  badge,
  title,
  subtitle,
}: {
  badge: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="text-center max-w-2xl mx-auto">
      <Badge
        variant="secondary"
        className="mb-2 sm:mb-3 text-[10px] sm:text-[10px] font-medium gap-1 px-2.5 py-0.5"
      >
        {badge}
      </Badge>
      <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
        {subtitle}
      </p>
    </div>
  );
}

