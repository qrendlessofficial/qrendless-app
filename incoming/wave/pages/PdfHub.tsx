import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronDown, ChevronRight, Search, X } from 'lucide-react';
import {
  PDF_CATEGORY_META,
  PDF_HUB_META,
  PDF_TOOLS_REGISTRY,
  type PdfToolCategory,
} from '../config/pdfToolsRegistry';
import { PDF_HUB_FAQS } from '../config/pdfToolContent';
import { APP_ROUTES } from '../config/brandConfig';
import { QRENDLESS_BLOG_META } from '../data/qrendlessBlogMeta';
import { COLOR_LOCK, FONT_LOCK, RESPONSIVE_LOCK } from '../config/designTokens';
import { renderQrendlessIcon } from '../components/qrendlessIconMap';

const PDF_BLOG_SLUGS = new Set([
  'merge-pdf-files-guide',
  'compress-pdf-guide',
  'sign-pdf-online-guide',
  'convert-pdf-to-word-guide',
  'password-protect-pdf-guide',
  'image-to-pdf-guide',
  'qr-code-for-pdf',
]);

export default function PdfHub() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | PdfToolCategory>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PDF_TOOLS_REGISTRY.filter((tool) => {
      const catMatch = activeCategory === 'all' || tool.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        tool.label.toLowerCase().includes(q) ||
        tool.shortLabel.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q)
      );
    });
  }, [query, activeCategory]);

  const featured = useMemo(() => PDF_TOOLS_REGISTRY.filter((t) => t.featured).slice(0, 6), []);
  const pdfGuides = useMemo(
    () => QRENDLESS_BLOG_META.filter((p) => PDF_BLOG_SLUGS.has(p.slug)).slice(0, 6),
    []
  );
  const groupedSections = useMemo(
    () =>
      PDF_CATEGORY_META.filter((c): c is { key: PdfToolCategory; label: string; description: string } => c.key !== 'all').map(
        (cat) => ({
          ...cat,
          tools: PDF_TOOLS_REGISTRY.filter((t) => t.category === cat.key),
        })
      ),
    []
  );

  const showGrouped = activeCategory === 'all' && !query.trim();

  return (
    <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16 sm:pb-24">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-5">
        <Link to={APP_ROUTES.home} className="hover:text-primary-600 transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="text-slate-900 dark:text-white font-bold">PDF Tools Home</span>
      </nav>

      {/* Compact Landing Hero */}
      <header className="mb-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="min-w-0">
            <h1 className={`${FONT_LOCK.role.hubH1} mb-2.5`}>
              PDF Tools <span className="text-primary-600 dark:text-primary-400">Studio</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              {PDF_HUB_META.description}
            </p>
          </div>

          <div className="relative w-full lg:w-80 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-1.5 flex items-center shrink-0">
            <Search size={17} className="ml-3 text-slate-400 shrink-0 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${PDF_TOOLS_REGISTRY.length} PDF tools...`}
              aria-label="Search PDF tools"
              className={`w-full min-w-0 bg-transparent border-none outline-none px-3 py-2 ${RESPONSIVE_LOCK.inputText} font-semibold text-slate-900 dark:text-white placeholder:text-slate-400`}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="p-2 rounded-xl text-slate-400 hover:text-primary-600 cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Segmented Interactive Category Filter */}
      <div
        data-lenis-prevent="true"
        className={`flex items-center gap-1.5 pb-4 mb-8 border-b border-slate-200 dark:border-slate-800 ${RESPONSIVE_LOCK.horizontalRail}`}
      >
        {PDF_CATEGORY_META.map((cat) => {
          const active = activeCategory === cat.key;
          const count =
            cat.key === 'all'
              ? PDF_TOOLS_REGISTRY.length
              : PDF_TOOLS_REGISTRY.filter((t) => t.category === cat.key).length;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setActiveCategory(cat.key)}
              className={`shrink-0 whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                active
                  ? 'bg-primary-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Popular Essential Tools Strip */}
      {showGrouped && (
        <section className="mb-12">
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight mb-5">
            Most popular PDF tools
          </h2>
          <div className={RESPONSIVE_LOCK.grid.cards3}>
            {featured.map((tool) => (
              <Link
                key={tool.mode}
                to={tool.path}
                className={`${COLOR_LOCK.surface.cardCompact} ${COLOR_LOCK.surface.cardHover} p-5 group flex flex-col gap-3`}
              >
                <div className="flex items-center justify-between">
                  <div className={`w-10 h-10 rounded-xl ${COLOR_LOCK.hubAccents.pdf} text-white flex items-center justify-center`}>
                    {renderQrendlessIcon(tool.icon, 'w-5 h-5')}
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-primary-600 group-hover:translate-x-0.5 transition-all" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors">
                    {tool.label}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{tool.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Full Directory (grouped by category on All, or flat filtered grid) */}
      {showGrouped ? (
        <div className="space-y-12">
          {groupedSections.map((section) => (
            <section key={section.key} className="pt-8 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-end justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                    {section.label}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{section.description}</p>
                </div>
                <span className="text-xs font-semibold text-slate-400 tabular-nums">
                  {section.tools.length} tools
                </span>
              </div>
              <div className={RESPONSIVE_LOCK.grid.cards3}>
                {section.tools.map((tool) => (
                  <Link
                    key={tool.mode}
                    to={tool.path}
                    className={`${COLOR_LOCK.surface.cardCompact} ${COLOR_LOCK.surface.cardHover} p-4 group flex items-start gap-3`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 group-hover:bg-rose-600 group-hover:text-white transition-colors">
                      {renderQrendlessIcon(tool.icon, 'w-4 h-4')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors truncate">
                          {tool.label}
                        </h3>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-primary-600 shrink-0" />
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                        {tool.description}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight mb-5 tabular-nums">
            {query.trim()
              ? `Search results (${filteredTools.length})`
              : `${PDF_CATEGORY_META.find((c) => c.key === activeCategory)?.label} (${filteredTools.length})`}
          </h2>
          {filteredTools.length === 0 ? (
            <div className={`${COLOR_LOCK.surface.card} p-10 text-center`}>
              <p className="text-sm font-bold text-slate-500 mb-4">
                No PDF tools matched &ldquo;{query.trim()}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => { setQuery(''); setActiveCategory('all'); }}
                className={`${COLOR_LOCK.surface.primaryBtn} px-5 py-2.5`}
              >
                Show All {PDF_TOOLS_REGISTRY.length} PDF Tools
              </button>
            </div>
          ) : (
            <div className={RESPONSIVE_LOCK.grid.cards3}>
              {filteredTools.map((tool) => (
                <Link
                  key={tool.mode}
                  to={tool.path}
                  className={`${COLOR_LOCK.surface.cardCompact} ${COLOR_LOCK.surface.cardHover} p-4 group flex items-start gap-3`}
                >
                  <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 group-hover:bg-rose-600 group-hover:text-white transition-colors">
                    {renderQrendlessIcon(tool.icon, 'w-4 h-4')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors truncate">
                        {tool.label}
                      </h3>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-primary-600 shrink-0" />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {tool.description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {/* How the Studio Works */}
      <section className="mt-14 pt-12 border-t border-slate-200 dark:border-slate-800">
        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight mb-6">
          How the browser PDF studio works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {[
            { n: '01.', t: 'Pick any tool & drop your file', b: 'Open any of the 49 utilities and drop your PDF, images, HTML, or text directly into the workspace.' },
            { n: '02.', t: 'Edit inside the live dashboard', b: 'Adjust settings in the right settings panel (bottom panel on mobile), preview live changes, and reorder pages visually with zero lag.' },
            { n: '03.', t: 'Export privately & locally', b: 'Download finished PDFs, Word docs, JPGs, HTML, or Markdown instantly — nothing leaves your device.' },
          ].map((s) => (
            <div key={s.n} className="space-y-2">
              <p className="text-xs font-black text-primary-600 dark:text-primary-400 tabular-nums">{s.n}</p>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{s.t}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{s.b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Real PDF Guides from QREndless Blog */}
      {pdfGuides.length > 0 && (
        <section className="mt-12 pt-12 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between gap-3 mb-6">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
              PDF guides &amp; tutorials
            </h2>
            <Link to={APP_ROUTES.blog} className="inline-flex items-center gap-1 text-xs font-bold text-primary-600 hover:underline whitespace-nowrap">
              Browse blog <ChevronRight size={14} />
            </Link>
          </div>
          <div className={RESPONSIVE_LOCK.grid.cards3}>
            {pdfGuides.map((post) => (
              <Link
                key={post.slug}
                to={`/blog/${post.slug}`}
                className={`${COLOR_LOCK.surface.cardCompact} ${COLOR_LOCK.surface.cardHover} overflow-hidden flex flex-col group`}
              >
                {post.coverImage && (
                  <div className="aspect-video w-full bg-slate-100 dark:bg-slate-900 overflow-hidden border-b border-slate-200 dark:border-slate-700">
                    <img
                      src={post.coverImage}
                      alt={post.coverImageAlt || post.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                  </div>
                )}
                <div className="p-5 flex flex-col gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                    <BookOpen className="w-3.5 h-3.5 text-primary-600 shrink-0" />
                    <span>{post.readTime}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors leading-snug">
                    {post.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {post.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Hub FAQ Accordion */}
      <section className="mt-12 pt-12 border-t border-slate-200 dark:border-slate-800">
        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight mb-6">
          Frequently asked questions
        </h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {PDF_HUB_FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 py-4 text-left text-sm font-bold text-slate-900 dark:text-white hover:text-primary-600 transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-4 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
