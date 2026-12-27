'use client';

/**
 * PremiumHomeWaveSections — WAVE design parity sections for the homepage.
 * ─────────────────────────────────────────────────────────────────────────────
 * Ports the AI Studio "Wave" reference sections that were MISSING from the
 * live homepage, locked 1:1 to the source of truth
 * (incoming/wave/pages/Home.tsx + config/featuresRegistry.ts):
 *
 *   WaveHeroSearch    — hero search bar + live dropdown + Launch behaviour
 *   WaveHubsStrip     — 6 Core Hubs strip
 *   WavePopularModules— Popular Modules filter tabs + 12-card grid
 *   WaveSuites        — All-in-One Browser Suites (3 deep dives)
 *   WaveQrCategories  — QR Code Categories strip (8 cards + All 38 CTA)
 *   WaveWhyHighlights — Why QREndless (6 platform highlights)
 *   WavePrivateBanner — "Private by design." bottom banner
 *
 * All links are plain crawlable <a href> anchors (zero URL/SEO change).
 */

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  QrCode,
  Search,
} from 'lucide-react';
import {
  QR_TOOLS_NAV,
  BARCODE_TOOLS_NAV,
  CALCULATOR_TOOLS_NAV,
  IMAGE_TOOLS_NAV,
  GENERATOR_TOOLS_NAV,
  PDF_TOOLS_NAV,
  type ToolItem,
} from '@/components/shared/SiteNav';
import {
  HUB_MODULES,
  PLATFORM_HIGHLIGHTS,
  POPULAR_TOOL_SLUGS,
  QR_CATEGORY_ICONS,
  SUITE_DEEP_DIVES,
  TOOL_FILTER_TABS,
} from '@/lib/features-registry';
import { CATEGORIES } from '@/lib/qr-categories';
import { getCategorySlugById } from '@/lib/category-seo-config';

// ─── Shared WAVE section shell (border-t + fluid gutters, ZIP parity) ────────

function WaveSection({
  children,
  className = '',
  ariaLabel,
}: {
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <section
      data-scroll-section
      aria-label={ariaLabel}
      className={`relative max-w-7xl mx-auto w-full px-3.5 sm:px-4 md:px-6 py-12 sm:py-16 border-t border-border/60 ${className}`}
    >
      {children}
    </section>
  );
}

// WAVE section header row: title + subtitle left, CTA right.
function WaveSectionHeader({
  title,
  subtitle,
  cta,
}: {
  title: string;
  subtitle: string;
  cta?: { label: string; href: string };
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-7 sm:mb-10 px-0.5 sm:px-1">
      <div>
        <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-foreground leading-tight break-words">
          {title}
        </h2>
        <p className="text-muted-foreground font-bold uppercase text-[10px] tracking-widest mt-1">
          {subtitle}
        </p>
      </div>
      {cta && (
        <Link
          href={cta.href}
          className="group inline-flex items-center gap-2 text-primary font-black uppercase text-[10px] tracking-widest shrink-0"
        >
          {cta.label}{' '}
          <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
        </Link>
      )}
    </div>
  );
}

// ─── Flat tool index (header nav data = same source as the live dropdowns) ───

interface FlatToolItem extends ToolItem {
  categoryKey: string;
  categoryLabel: string;
}

const WAVE_CATEGORY_SECTIONS: { key: string; fullLabel: string; items: ToolItem[] }[] = [
  { key: 'qr', fullLabel: 'QR Tools', items: QR_TOOLS_NAV },
  { key: 'barcode', fullLabel: 'Barcode Tools', items: BARCODE_TOOLS_NAV },
  { key: 'calculator', fullLabel: 'Calculators', items: CALCULATOR_TOOLS_NAV },
  { key: 'image', fullLabel: 'Image Tools', items: IMAGE_TOOLS_NAV },
  { key: 'generator', fullLabel: 'Generators', items: GENERATOR_TOOLS_NAV },
  { key: 'pdf', fullLabel: 'PDF Tools', items: PDF_TOOLS_NAV },
];

const ALL_WAVE_TOOLS: FlatToolItem[] = WAVE_CATEGORY_SECTIONS.flatMap((cat) =>
  cat.items
    .filter((item) => !item.label.endsWith('Tools Home') && !item.label.startsWith('View All'))
    .map((item) => ({
      ...item,
      categoryKey: cat.key,
      categoryLabel: cat.fullLabel,
    }))
);

export const WAVE_TOTAL_TOOL_COUNT = ALL_WAVE_TOOLS.length;

// ─── 1. Hero search bar (WAVE signature) ─────────────────────────────────────

export function WaveHeroSearch() {
  const [searchQuery, setSearchQuery] = useState('');

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    return ALL_WAVE_TOOLS.filter((item) => {
      const hay = `${item.label} ${item.title} ${item.categoryLabel} ${item.href}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    }).slice(0, 8);
  }, [searchQuery]);

  const handleLaunch = () => {
    if (searchResults.length > 0) {
      window.location.assign(searchResults[0].href);
      return;
    }
    if (searchQuery.trim()) {
      window.location.assign('/sitemap-page/');
      return;
    }
    window.location.assign('/qr-generator/');
  };

  return (
    <div className="max-w-2xl mx-auto relative">
      <div className="flex items-center bg-card rounded-2xl shadow-xl border border-border p-1.5 sm:p-2 gap-1">
        <Search className="ml-2 sm:ml-4 text-muted-foreground shrink-0 w-5 h-5 sm:w-6 sm:h-6" />
        <input
          type="text"
          placeholder={`Search ${WAVE_TOTAL_TOOL_COUNT}+ modules...`}
          aria-label="Search QREndless tools"
          className="w-full min-w-0 bg-transparent border-none outline-none px-2 sm:px-4 py-2.5 sm:py-3 text-base sm:text-lg font-bold text-foreground placeholder:text-muted-foreground"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleLaunch();
            }
          }}
        />
        <button
          type="button"
          onClick={handleLaunch}
          className="bg-primary hover:bg-primary/90 text-white px-3.5 sm:px-8 min-h-[44px] py-2.5 sm:py-3 rounded-xl font-black uppercase text-[11px] sm:text-xs transition-colors cursor-pointer shrink-0"
        >
          Launch
        </button>
      </div>

      {searchQuery.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-2 bg-card rounded-2xl shadow-2xl border border-border p-2 z-40 text-left">
          {searchResults.length > 0 ? (
            <div className="space-y-1">
              {searchResults.map((tool) => {
                const ToolIcon = tool.icon;
                return (
                  <Link
                    key={`${tool.categoryKey}-${tool.href}`}
                    href={tool.href}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl hover:bg-primary-50 dark:hover:bg-primary-900/30 transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-primary-50 dark:bg-primary-900/40 text-primary flex items-center justify-center shrink-0">
                        <ToolIcon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-black uppercase tracking-tight text-foreground group-hover:text-primary truncate">
                          {tool.label}
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70 truncate">
                          {tool.categoryLabel}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground/50 group-hover:text-primary shrink-0" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="px-4 py-6 text-center">
              <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                No matching tools found — press Launch to browse the full sitemap.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── 2. 6 Core Hubs strip ────────────────────────────────────────────────────

export function WaveHubsStrip() {
  return (
    <section
      data-scroll-section
      aria-label="QREndless core hubs"
      className="relative max-w-7xl mx-auto w-full px-3.5 sm:px-4 md:px-6 py-10 sm:py-12"
    >
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {HUB_MODULES.map((hub) => {
          const IconComponent = hub.icon;
          return (
            <Link
              key={hub.key}
              href={hub.href}
              className="flex flex-col items-center p-4 sm:p-6 bg-card rounded-2xl sm:rounded-[2rem] border border-border hover:border-primary-500 transition-all group shadow-sm hover:shadow-xl text-center min-w-0"
            >
              <div
                className={`w-12 h-12 ${hub.color} rounded-2xl flex items-center justify-center text-white mb-4 group-hover:rotate-12 transition-transform`}
              >
                <IconComponent size={24} />
              </div>
              <span className="text-[10px] font-black uppercase text-foreground tracking-widest mb-1">
                {hub.name}
              </span>
              <span className="text-[9px] font-bold uppercase text-muted-foreground/70 tracking-wider">
                {hub.countLabel}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

// ─── 3. Popular Modules (filter tabs + 12-card grid) ─────────────────────────

export function WavePopularModules() {
  const [activeTab, setActiveTab] = useState<'popular' | string>('popular');

  const displayedModules = useMemo(() => {
    if (activeTab === 'popular') {
      const popular = ALL_WAVE_TOOLS.filter((t) => POPULAR_TOOL_SLUGS.has(t.href));
      return popular.slice(0, 12);
    }
    return ALL_WAVE_TOOLS.filter((t) => t.categoryKey === activeTab).slice(0, 12);
  }, [activeTab]);

  return (
    <WaveSection ariaLabel="Popular modules">
      <WaveSectionHeader
        title="Popular Modules"
        subtitle="Master QR, barcode, calculator & utility tools for daily workflows."
        cta={{ label: `All ${WAVE_TOTAL_TOOL_COUNT}+ Tools`, href: '/sitemap-page/' }}
      />

      <div className="flex flex-wrap items-center gap-2 mb-10 px-2">
        {TOOL_FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border cursor-pointer ${
              activeTab === tab.key
                ? 'bg-primary text-white border-primary shadow-lg shadow-primary-500/20'
                : 'bg-card text-muted-foreground border-border hover:border-primary-500 hover:text-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {displayedModules.map((tool) => {
          const ToolIcon = tool.icon;
          return (
            <Link
              key={`${tool.categoryKey}-${tool.href}`}
              href={tool.href}
              className="group bg-card p-6 rounded-2xl border border-border hover:border-primary-500 transition-all shadow-sm hover:shadow-xl"
            >
              <div className="w-12 h-12 bg-primary-50 dark:bg-primary-900/30 rounded-xl flex items-center justify-center text-primary mb-4 group-hover:scale-110 transition-transform">
                <ToolIcon className="w-6 h-6" />
              </div>
              <h3 className="font-black text-foreground mb-2 uppercase text-xs tracking-tight group-hover:text-primary transition-colors">
                {tool.label}
              </h3>
              <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-tight leading-relaxed line-clamp-2">
                {tool.title}
              </p>
            </Link>
          );
        })}
      </div>
    </WaveSection>
  );
}

// ─── 4. All-in-One Browser Suites (3 deep dives) ─────────────────────────────

export function WaveSuites() {
  return (
    <WaveSection ariaLabel="All-in-one browser suites">
      <WaveSectionHeader
        title="All-in-One Browser Suites"
        subtitle="Direct shortcuts into QREndless Barcode, PDF, Image, Calculator & Developer engines."
        cta={{ label: 'Full Directory', href: '/sitemap-page/' }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {SUITE_DEEP_DIVES.map((suite) => {
          const SuiteIcon = suite.icon;
          return (
            <div
              key={suite.title}
              className="flex flex-col bg-card rounded-3xl border border-border p-5 sm:p-7 shadow-sm min-w-0"
            >
              <div className="flex items-center gap-4 mb-5">
                <div
                  className={`w-12 h-12 ${suite.color} rounded-2xl flex items-center justify-center text-white shadow-md shrink-0`}
                >
                  <SuiteIcon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-black text-foreground uppercase text-base tracking-tight">
                    {suite.title}
                  </h3>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">
                    {suite.subtitle}
                  </p>
                </div>
              </div>

              <ul className="space-y-2.5 flex-1 mb-6">
                {suite.links.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-muted/40 hover:bg-primary-50 dark:hover:bg-primary-900/30 text-xs font-bold uppercase tracking-wider text-foreground/80 hover:text-primary transition-colors"
                    >
                      <span className="truncate">{item.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0 text-primary" />
                    </Link>
                  </li>
                ))}
              </ul>

              <Link
                href={suite.hubHref}
                className="inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 text-[10px] font-black uppercase tracking-widest transition-opacity"
              >
                <span>{suite.hubLabel}</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          );
        })}
      </div>
    </WaveSection>
  );
}

// ─── 5. QR Code Categories strip (8 cards, Wave copy) ────────────────────────

const WAVE_FOOTER_CATEGORIES = CATEGORIES.filter((c) => c.id !== 39 && c.active).slice(0, 8);

export function WaveQrCategories() {
  return (
    <WaveSection ariaLabel="QR code categories">
      <WaveSectionHeader
        title="QR Code Categories"
        subtitle="Explore 38+ specialized QR presets across industries."
        cta={{ label: 'All 38 Categories', href: '/qr-generator/' }}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {WAVE_FOOTER_CATEGORIES.map((cat) => {
          const CatIcon = QR_CATEGORY_ICONS[cat.id] ?? QrCode;
          return (
            <Link
              key={cat.id}
              href={`/qr-generator/${getCategorySlugById(cat.id) || ''}/`}
              className="group flex items-center gap-4 p-5 bg-card rounded-2xl border border-border hover:border-primary-500 transition-all shadow-sm hover:shadow-xl"
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-md shadow-primary-500/20">
                <CatIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-black text-foreground uppercase text-xs tracking-tight group-hover:text-primary transition-colors truncate">
                  {cat.name}
                </h3>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70 mt-0.5">
                  Generate QR
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground/50 group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0" />
            </Link>
          );
        })}
      </div>
    </WaveSection>
  );
}

// ─── 6. Why QREndless (6 platform highlights) ────────────────────────────────

export function WaveWhyHighlights() {
  return (
    <WaveSection ariaLabel="Why QREndless">
      <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
        <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-foreground leading-tight break-words">
          Why QREndless
        </h2>
        <p className="text-muted-foreground font-bold uppercase text-[10px] tracking-widest mt-1">
          Built for permanent reliability, vector print clarity &amp; zero data collection.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {PLATFORM_HIGHLIGHTS.map((item) => {
          const HighlightIcon = item.icon;
          return (
            <div
              key={item.title}
              className="bg-card p-7 rounded-3xl border border-border shadow-sm"
            >
              <div className="w-11 h-11 rounded-2xl bg-primary-50 dark:bg-primary-900/30 text-primary flex items-center justify-center mb-5">
                <HighlightIcon className="w-5 h-5" />
              </div>
              <h3 className="font-black text-foreground uppercase text-xs tracking-tight mb-2">
                {item.title}
              </h3>
              <p className="text-xs font-medium text-muted-foreground leading-relaxed">
                {item.desc}
              </p>
            </div>
          );
        })}
      </div>
    </WaveSection>
  );
}

// ─── 7. "Private by design." bottom banner ───────────────────────────────────

export function WavePrivateBanner() {
  return (
    <section
      data-scroll-section
      aria-label="Privacy commitment"
      className="relative py-10 sm:py-16 md:py-20 max-w-7xl mx-auto w-full px-3.5 sm:px-4 md:px-6"
    >
      <div className="bg-slate-900 dark:bg-slate-950 rounded-3xl md:rounded-[3rem] p-6 sm:p-10 md:p-16 lg:p-20 text-center text-white relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-600/10 blur-[120px] rounded-full pointer-events-none" />
        <h2 className="text-2xl min-[380px]:text-3xl sm:text-4xl md:text-6xl font-black mb-5 sm:mb-8 relative tracking-tighter uppercase leading-none break-words">
          Private by design.
        </h2>
        <p className="text-slate-400 text-sm min-[380px]:text-base sm:text-lg md:text-xl mb-7 sm:mb-12 max-w-2xl mx-auto relative font-medium leading-relaxed">
          Processing happens strictly in your browser RAM. Your QR codes, documents, and images never touch our servers.
        </p>
        <Link
          href="/qr-generator/"
          className="relative inline-flex items-center justify-center gap-2 sm:gap-3 bg-white text-primary-700 px-6 sm:px-12 min-h-[48px] py-3.5 sm:py-5 rounded-2xl font-black text-xs uppercase hover:bg-slate-50 transition-all shadow-2xl w-full sm:w-auto"
        >
          Launch QR Studio <ChevronRight size={20} />
        </Link>
      </div>
    </section>
  );
}

// ─── 8. FAQ accordion (Wave UI — first item open, one at a time) ─────────────

export function WaveFaqAccordion({ faqs }: { faqs: { question: string; answer: string }[] }) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <section
      data-scroll-section
      aria-label="Frequently asked questions"
      className="relative max-w-4xl mx-auto w-full px-3.5 sm:px-4 md:px-6 py-12 sm:py-16 border-t border-border/60"
    >
      <div className="text-center mb-8 sm:mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary text-[10px] font-black uppercase tracking-widest mb-4 border border-primary-100 dark:border-primary-800">
          <HelpCircle className="w-3.5 h-3.5" /> Quick Answers
        </div>
        <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-foreground leading-tight break-words">
          Frequently Asked Questions
        </h2>
      </div>

      <div className="space-y-3">
        {faqs.map((faq, idx) => {
          const isOpen = openFaq === idx;
          return (
            <div
              key={faq.question}
              className="bg-card rounded-2xl border border-border overflow-hidden transition-colors"
            >
              <button
                type="button"
                onClick={() => setOpenFaq(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="w-full px-4 sm:px-6 py-4 sm:py-5 min-h-[48px] flex items-center justify-between gap-3 sm:gap-4 text-left cursor-pointer"
              >
                <span className="text-xs sm:text-sm font-black uppercase tracking-tight text-foreground min-w-0 break-words">
                  {faq.question}
                </span>
                <ChevronDown
                  className={`w-5 h-5 shrink-0 text-primary transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="qre-speakable px-4 sm:px-6 pb-5 pt-1 text-sm font-medium text-muted-foreground leading-relaxed border-t border-border/60">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
