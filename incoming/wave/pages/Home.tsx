import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Clock,
  HelpCircle,
  QrCode,
  Search,
} from 'lucide-react';
import {
  HEADER_CATEGORIES,
  type HeaderCategorySection,
  type HeaderNavItem,
} from '../data/qrendlessHeaderData';
import { FOOTER_CATEGORIES } from '../data/qrendlessFooterData';
import { QRENDLESS_BLOG_META } from '../data/qrendlessBlogMeta';
import { renderQrendlessIcon } from '../components/qrendlessIconMap';
import QuickQrStudio from '../components/QuickQrStudio';
import { APP_ROUTES } from '../config/brandConfig';
import { FONT_LOCK, RESPONSIVE_LOCK } from '../config/designTokens';
import {
  HOME_FAQS,
  HUB_MODULES,
  PLATFORM_HIGHLIGHTS,
  POPULAR_TOOL_SLUGS,
  QR_CATEGORY_ICONS,
  QR_FLAGSHIP_TOOLS,
  SUITE_DEEP_DIVES,
  TOOL_FILTER_TABS,
  WHATS_NEW_CARDS,
} from '../config/featuresRegistry';

const QRENDLESS_HUBS = HUB_MODULES;
const QR_SUITE_TOOLS = QR_FLAGSHIP_TOOLS;
const WHATS_NEW_ITEMS = WHATS_NEW_CARDS;
const POPULAR_SLUGS = POPULAR_TOOL_SLUGS;
const FILTER_TABS = TOOL_FILTER_TABS;

interface FlatToolItem extends HeaderNavItem {
  categoryKey: HeaderCategorySection['key'];
  categoryLabel: string;
}

const ALL_QRENDLESS_TOOLS: FlatToolItem[] = HEADER_CATEGORIES.flatMap((cat) =>
  cat.items
    .filter((item) => !item.label.endsWith('Tools Home') && !item.label.startsWith('View All'))
    .map((item) => ({
      ...item,
      categoryKey: cat.key,
      categoryLabel: cat.fullLabel,
    }))
);



export default function Home() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'popular' | HeaderCategorySection['key']>('popular');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const navigate = useNavigate();

  const totalToolCount = useMemo(() => ALL_QRENDLESS_TOOLS.length, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    return ALL_QRENDLESS_TOOLS.filter((item) => {
      const hay = `${item.label} ${item.title} ${item.categoryLabel} ${item.href}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    }).slice(0, 8);
  }, [searchQuery]);

  const displayedModules = useMemo(() => {
    if (activeTab === 'popular') {
      const popular = ALL_QRENDLESS_TOOLS.filter((t) => POPULAR_SLUGS.has(t.href));
      return popular.slice(0, 12);
    }
    return ALL_QRENDLESS_TOOLS.filter((t) => t.categoryKey === activeTab).slice(0, 12);
  }, [activeTab]);

  const latestPosts = useMemo(
    () => [...QRENDLESS_BLOG_META].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 3),
    []
  );

  const handleLaunch = () => {
    if (searchResults.length > 0) {
      navigate(searchResults[0].href);
      return;
    }
    if (searchQuery.trim()) {
      navigate(APP_ROUTES.sitemap);
      return;
    }
    navigate(APP_ROUTES.qrGenerator);
  };

  return (
    <div>
      {/* Hero Section with Primary Search Bar */}
      <section className="relative overflow-x-clip pt-10 pb-10 sm:pt-16 sm:pb-16">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-4 md:px-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 text-[10px] font-black uppercase tracking-widest mb-6 sm:mb-8 border border-primary-100 dark:border-primary-800 max-w-full">
            <QrCode className="w-4 h-4 shrink-0" /> <span className="truncate">Over {totalToolCount}+ Browser Modules Online</span>
          </div>

          <h1 className={`${FONT_LOCK.role.displayH1} mb-5 sm:mb-8`}>
            QREndless
            <br />
            <span className="text-primary-500">QR &amp; Utility Studio</span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm min-[380px]:text-base sm:text-lg text-slate-600 dark:text-slate-400 mb-7 sm:mb-12 font-medium leading-relaxed">
            Professional browser-based QR codes, barcodes, calculators, PDF, image, and generator tools. 100% private and zero data uploads.
          </p>

          <div className="max-w-2xl mx-auto relative">
            <div className="flex items-center bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-1.5 sm:p-2 gap-1">
              <Search className="ml-2 sm:ml-4 text-slate-400 shrink-0 w-5 h-5 sm:w-6 sm:h-6" />
              <input
                type="text"
                placeholder={`Search ${totalToolCount}+ modules...`}
                aria-label="Search QREndless tools"
                className="w-full min-w-0 bg-transparent border-none outline-none px-2 sm:px-4 py-2.5 sm:py-3 text-base sm:text-lg font-bold text-slate-900 dark:text-white placeholder:text-slate-400"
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
                className="bg-primary-600 text-white px-3.5 sm:px-8 min-h-[44px] py-2.5 sm:py-3 rounded-xl font-black uppercase text-[11px] sm:text-xs hover:bg-primary-700 transition-colors cursor-pointer shrink-0"
              >
                Launch
              </button>
            </div>

            {searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-2 z-40 text-left">
                {searchResults.length > 0 ? (
                  <div className="space-y-1">
                    {searchResults.map((tool) => (
                      <Link
                        key={`${tool.categoryKey}-${tool.href}`}
                        to={tool.href}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl hover:bg-primary-50 dark:hover:bg-primary-900/30 transition-colors group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-lg bg-primary-50 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                            {renderQrendlessIcon(tool.icon, 'w-4 h-4')}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-black uppercase tracking-tight text-slate-900 dark:text-white group-hover:text-primary-600 truncate">
                              {tool.label}
                            </p>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 truncate">
                              {tool.categoryLabel}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-primary-500 shrink-0" />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="px-4 py-6 text-center">
                    <p className="text-xs font-black uppercase tracking-widest text-slate-500">
                      No matching tools found — press Launch to browse the full sitemap.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Instant Quick QR Generator Section (Right Below Hero for Users in a Hurry) */}
      <QuickQrStudio />

      {/* QREndless 6 Core Hubs Strip */}
      <section className={RESPONSIVE_LOCK.sectionContainer}>
        <div className={RESPONSIVE_LOCK.grid.hubs6}>
          {QRENDLESS_HUBS.map((hub) => {
            const IconComponent = hub.icon;
            return (
              <Link
                key={hub.key}
                to={hub.href}
                className="flex flex-col items-center p-4 sm:p-6 bg-white dark:bg-slate-800 rounded-2xl sm:rounded-[2rem] border border-slate-100 dark:border-slate-700 hover:border-primary-500 transition-all group shadow-sm hover:shadow-xl text-center min-w-0"
              >
                <div
                  className={`w-12 h-12 ${hub.color} rounded-2xl flex items-center justify-center text-white mb-4 group-hover:rotate-12 transition-transform`}
                >
                  <IconComponent size={24} />
                </div>
                <span className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-200 tracking-widest mb-1">
                  {hub.name}
                </span>
                <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">
                  {hub.countLabel}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Complete 7-Tool QR Code Studio Showcase */}
      <section className={RESPONSIVE_LOCK.sectionContainer}>
        <div className={RESPONSIVE_LOCK.sectionHeader}>
          <div>
            <h2 className={FONT_LOCK.role.sectionH2}>
              Complete QR Code Suite
            </h2>
            <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mt-1">
              All 7 flagship QR tools — create, brand, bulk generate, scan, enhance &amp; verify.
            </p>
          </div>
          <Link
            to="/bulk-qr/"
            className="group flex items-center gap-2 text-primary-600 font-black uppercase text-[10px] tracking-widest shrink-0"
          >
            Try Bulk QR (Up to 5,000){' '}
            <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {QR_SUITE_TOOLS.map((item) => {
            const ToolIcon = item.icon;
            return (
              <Link
                key={item.href}
                to={item.href}
                className="group flex flex-col bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-200 dark:border-slate-700 hover:border-primary-500 transition-all shadow-sm hover:shadow-xl"
              >
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-white flex items-center justify-center shadow-md shadow-primary-500/20 group-hover:scale-110 transition-transform">
                    <ToolIcon className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 border border-primary-100 dark:border-primary-800 text-[9px] font-black uppercase tracking-widest">
                    {item.badge}
                  </span>
                </div>
                <h3 className="font-black text-slate-900 dark:text-white uppercase text-xs tracking-tight mb-2 group-hover:text-primary-600 transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-relaxed flex-1">
                  {item.desc}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* What's New — Extension, Web App, Plugin & Tool Updates */}
      <section className={RESPONSIVE_LOCK.sectionContainer}>
        <div className={RESPONSIVE_LOCK.sectionHeader}>
          <div>
            <h2 className={FONT_LOCK.role.sectionH2}>
              What&apos;s New
            </h2>
            <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mt-1">
              Extension, Web App, Plugin &amp; Tool Updates
            </p>
          </div>
          <Link
            to="/sitemap-page/"
            className="group flex items-center gap-2 text-primary-600 font-black uppercase text-[10px] tracking-widest shrink-0"
          >
            All Platforms{' '}
            <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {WHATS_NEW_ITEMS.map((item) => {
            const ItemIcon = item.icon;
            return (
              <Link
                key={item.title}
                to={item.href}
                className="group flex flex-col bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-200 dark:border-slate-700 hover:border-primary-500 transition-all shadow-sm hover:shadow-xl"
              >
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div
                    className={`w-11 h-11 ${item.color} rounded-2xl flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform shrink-0`}
                  >
                    <ItemIcon className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 border border-primary-100 dark:border-primary-800 text-[9px] font-black uppercase tracking-widest">
                    {item.tag}
                  </span>
                </div>
                <h3 className="font-black text-slate-900 dark:text-white uppercase text-sm tracking-tight mb-2 group-hover:text-primary-600 transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-relaxed mb-5 flex-1">
                  {item.description}
                </p>
                <div className="inline-flex items-center gap-1.5 text-primary-600 font-black uppercase text-[10px] tracking-widest group-hover:translate-x-1 transition-transform">
                  {item.cta} <ChevronRight size={14} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Popular QREndless Modules Section */}
      <section className={RESPONSIVE_LOCK.sectionContainer}>
        <div className={RESPONSIVE_LOCK.sectionHeader}>
          <div>
            <h2 className={FONT_LOCK.role.sectionH2}>
              Popular Modules
            </h2>
            <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mt-1">
              Master QR, barcode, calculator &amp; utility tools for daily workflows.
            </p>
          </div>
          <Link
            to="/sitemap-page/"
            className="group flex items-center gap-2 text-primary-600 font-black uppercase text-[10px] tracking-widest shrink-0"
          >
            All {totalToolCount}+ Tools{' '}
            <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-10 px-2">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-primary-600 text-white border-primary-600 shadow-lg shadow-primary-500/20'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-primary-500 hover:text-primary-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayedModules.map((tool) => (
            <Link
              key={`${tool.categoryKey}-${tool.href}`}
              to={tool.href}
              className="group bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-primary-500 transition-all shadow-sm hover:shadow-xl"
            >
              <div className="w-12 h-12 bg-primary-50 dark:bg-primary-900/30 rounded-xl flex items-center justify-center text-primary-600 mb-4 group-hover:scale-110 transition-transform">
                {renderQrendlessIcon(tool.icon, 'w-6 h-6')}
              </div>
              <h3 className="font-black text-slate-900 dark:text-white mb-2 uppercase text-xs tracking-tight group-hover:text-primary-600 transition-colors">
                {tool.label}
              </h3>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tight leading-relaxed line-clamp-2">
                {tool.title}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Deep Utility Suites Showcase (Barcode & GS1 · PDF Studio · Image, Math & Dev) */}
      <section className={RESPONSIVE_LOCK.sectionContainer}>
        <div className={RESPONSIVE_LOCK.sectionHeader}>
          <div>
            <h2 className={FONT_LOCK.role.sectionH2}>
              All-in-One Browser Suites
            </h2>
            <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mt-1">
              Direct shortcuts into QREndless Barcode, PDF, Image, Calculator &amp; Developer engines.
            </p>
          </div>
          <Link
            to="/sitemap-page/"
            className="group flex items-center gap-2 text-primary-600 font-black uppercase text-[10px] tracking-widest shrink-0"
          >
            Full Directory{' '}
            <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {SUITE_DEEP_DIVES.map((suite) => {
            const SuiteIcon = suite.icon;
            return (
              <div
                key={suite.title}
                className="flex flex-col bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-5 sm:p-7 shadow-sm min-w-0"
              >
                <div className="flex items-center gap-4 mb-5">
                  <div
                    className={`w-12 h-12 ${suite.color} rounded-2xl flex items-center justify-center text-white shadow-md shrink-0`}
                  >
                    <SuiteIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 dark:text-white uppercase text-base tracking-tight">
                      {suite.title}
                    </h3>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      {suite.subtitle}
                    </p>
                  </div>
                </div>

                <ul className="space-y-2.5 flex-1 mb-6">
                  {suite.links.map((item) => (
                    <li key={item.href}>
                      <Link
                        to={item.href}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-primary-50 dark:hover:bg-primary-900/30 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 hover:text-primary-600 transition-colors"
                      >
                        <span className="truncate">{item.label}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0 text-primary-500" />
                      </Link>
                    </li>
                  ))}
                </ul>

                <Link
                  to={suite.hubHref}
                  className="inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 text-[10px] font-black uppercase tracking-widest transition-opacity"
                >
                  <span>{suite.hubLabel}</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* QR Code Categories Strip */}
      <section className={RESPONSIVE_LOCK.sectionContainer}>
        <div className={RESPONSIVE_LOCK.sectionHeader}>
          <div>
            <h2 className={FONT_LOCK.role.sectionH2}>
              QR Code Categories
            </h2>
            <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mt-1">
              Explore 38+ specialized QR presets across industries.
            </p>
          </div>
          <Link
            to="/qr-generator/"
            className="group inline-flex items-center gap-2 text-primary-600 font-black uppercase text-[10px] tracking-widest shrink-0"
          >
            All 38 Categories <ChevronRight size={18} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FOOTER_CATEGORIES.map((cat) => {
            const CatIcon = QR_CATEGORY_ICONS[cat.id] ?? QrCode;
            return (
              <Link
                key={cat.id}
                to={cat.href}
                className="group flex items-center gap-4 p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-primary-500 transition-all shadow-sm hover:shadow-xl"
              >
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-md shadow-primary-500/20">
                  <CatIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-black text-slate-900 dark:text-white uppercase text-xs tracking-tight group-hover:text-primary-600 transition-colors truncate">
                    {cat.name}
                  </h3>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-0.5">
                    Generate QR
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-primary-500 group-hover:translate-x-1 transition-all shrink-0" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Why Choose QREndless — Core Architecture & Guarantees */}
      <section className={RESPONSIVE_LOCK.sectionContainer}>
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <h2 className={FONT_LOCK.role.sectionH2}>
            Why QREndless
          </h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mt-1">
            Built for permanent reliability, vector print clarity &amp; zero data collection.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {PLATFORM_HIGHLIGHTS.map((item) => {
            const HighlightIcon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white dark:bg-slate-800 p-7 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm"
              >
                <div className="w-11 h-11 rounded-2xl bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 flex items-center justify-center mb-5">
                  <HighlightIcon className="w-5 h-5" />
                </div>
                <h3 className="font-black text-slate-900 dark:text-white uppercase text-xs tracking-tight mb-2">
                  {item.title}
                </h3>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Guides & Tutorials */}
      <section className={RESPONSIVE_LOCK.sectionContainer}>
        <div className={RESPONSIVE_LOCK.sectionHeader}>
          <div>
            <h2 className={FONT_LOCK.role.sectionH2}>
              Guides &amp; Tutorials
            </h2>
            <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mt-1">
              Practical tips on QR design, GS1 standards, PDF &amp; privacy.
            </p>
          </div>
          <Link
            to="/blog/"
            className="group inline-flex items-center gap-2 text-primary-600 font-black uppercase text-[10px] tracking-widest shrink-0"
          >
            Read Blog <ChevronRight size={18} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {latestPosts.map((post) => (
            <Link
              key={post.slug}
              to={`/blog/${post.slug}/`}
              className="group flex flex-col bg-white dark:bg-slate-800 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-primary-500 hover:shadow-2xl transition-all"
            >
              <div className="aspect-video bg-gradient-to-br from-primary-500/15 to-primary-700/15 dark:bg-slate-900 relative overflow-hidden">
                <img
                  src={post.coverImage}
                  alt={post.coverImageAlt}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-4 left-4 bg-primary-600 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full">
                  {post.category}
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">
                  <span className="flex items-center gap-1">
                    <Clock size={12} /> {post.readTime}
                  </span>
                </div>
                <h3 className="text-base font-black text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors tracking-tight leading-snug mb-2">
                  {post.title}
                </h3>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 line-clamp-2 mb-4 flex-1 leading-relaxed">
                  {post.description}
                </p>
                <div className="inline-flex items-center gap-1.5 text-primary-600 font-black uppercase text-[10px] tracking-widest group-hover:translate-x-1 transition-transform">
                  Read Article <ChevronRight size={14} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Interactive FAQ Accordion */}
      <section className="max-w-4xl mx-auto w-full px-3.5 sm:px-4 md:px-6 py-12 sm:py-16 border-t border-slate-100 dark:border-slate-800">
        <div className="text-center mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 text-[10px] font-black uppercase tracking-widest mb-4 border border-primary-100 dark:border-primary-800">
            <HelpCircle className="w-3.5 h-3.5" /> Quick Answers
          </div>
          <h2 className={FONT_LOCK.role.sectionH2}>
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {HOME_FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={faq.q}
                className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-4 sm:px-6 py-4 sm:py-5 min-h-[48px] flex items-center justify-between gap-3 sm:gap-4 text-left cursor-pointer"
                >
                  <span className="text-xs sm:text-sm font-black uppercase tracking-tight text-slate-900 dark:text-white min-w-0 break-words">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 text-primary-500 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 sm:px-6 pb-5 pt-1 text-sm font-medium text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-700/70">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Privacy Banner */}
      <section className="py-10 sm:py-16 md:py-20 max-w-7xl mx-auto w-full px-3.5 sm:px-4 md:px-6">
        <div className={`bg-slate-900 rounded-3xl md:rounded-[3rem] ${RESPONSIVE_LOCK.cardPadLg} text-center text-white relative overflow-hidden shadow-2xl`}>
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary-600/10 blur-[120px] rounded-full pointer-events-none" />
          <h2 className="text-2xl min-[380px]:text-3xl sm:text-4xl md:text-6xl font-black mb-5 sm:mb-8 relative tracking-tighter uppercase leading-none break-words">
            Private by design.
          </h2>
          <p className="text-slate-400 text-sm min-[380px]:text-base sm:text-lg md:text-xl mb-7 sm:mb-12 max-w-2xl mx-auto relative font-medium leading-relaxed">
            Processing happens strictly in your browser RAM. Your QR codes, documents, and images never touch our servers.
          </p>
          <Link
            to="/qr-generator/"
            className="relative inline-flex items-center justify-center gap-2 sm:gap-3 bg-white text-primary-700 px-6 sm:px-12 min-h-[48px] py-3.5 sm:py-5 rounded-2xl font-black text-xs uppercase hover:bg-slate-50 transition-all shadow-2xl w-full sm:w-auto"
          >
            Launch QR Studio <ChevronRight size={20} />
          </Link>
        </div>
      </section>
    </div>
  );
}
