import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Map, Search, X } from 'lucide-react';
import { QR_TOOL_ENTRIES, UTILITY_GROUPS, BLOG_SUMMARY } from '../data/qrendlessSitemap';
import { APP_ROUTES, BRAND_LOCK } from '../config/brandConfig';
import { COLOR_LOCK, FONT_LOCK, RESPONSIVE_LOCK } from '../config/designTokens';
import { SITEMAP_TOOL_DESCRIPTIONS } from '../config/featuresRegistry';
import { PDF_TOOLS_REGISTRY } from '../config/pdfToolsRegistry';

const PREVIEW_ROUTE_MAP: Record<string, string> = {
  about: APP_ROUTES.about,
  contact: APP_ROUTES.contact,
  privacy: APP_ROUTES.privacy,
  terms: APP_ROUTES.terms,
  cookies: APP_ROUTES.cookies,
  disclaimer: APP_ROUTES.disclaimer,
  'sitemap-page': APP_ROUTES.sitemap,
  'pdf-hub': APP_ROUTES.pdf,
  ...Object.fromEntries(PDF_TOOLS_REGISTRY.map((t) => [t.mode, t.path])),
};

const TOOL_DESCRIPTIONS = SITEMAP_TOOL_DESCRIPTIONS;

export default function SitemapPage() {
  const [query, setQuery] = useState('');
  const trimmed = query.trim().toLowerCase();

  const filteredQr = useMemo(() => {
    if (!trimmed) return QR_TOOL_ENTRIES;
    return QR_TOOL_ENTRIES.filter(
      (t) => t.label.toLowerCase().includes(trimmed) || t.path.toLowerCase().includes(trimmed)
    );
  }, [trimmed]);

  const filteredGroups = useMemo(() => {
    return UTILITY_GROUPS.map((group) => ({
      name: group.name,
      items: trimmed
        ? group.items.filter(
            (i) =>
              i.label.toLowerCase().includes(trimmed) ||
              i.path.toLowerCase().includes(trimmed) ||
              group.name.toLowerCase().includes(trimmed)
          )
        : group.items,
    })).filter((g) => g.items.length > 0);
  }, [trimmed]);

  const filteredBlogCats = useMemo(() => {
    if (!trimmed) return BLOG_SUMMARY.categories;
    return BLOG_SUMMARY.categories.filter((c) => c.name.toLowerCase().includes(trimmed));
  }, [trimmed]);

  const totalUtility = UTILITY_GROUPS.reduce((sum, g) => sum + g.items.length, 0);
  const totalPages = 1 + QR_TOOL_ENTRIES.length + totalUtility + 1 + BLOG_SUMMARY.total;
  const visibleMatches =
    filteredQr.length + filteredGroups.reduce((sum, g) => sum + g.items.length, 0);

  return (
    <article className={RESPONSIVE_LOCK.pageContainer}>
      <div className="mb-10">
        <Link to={APP_ROUTES.home} className={COLOR_LOCK.surface.backLink}>
          <ChevronLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" /> Back to Home
        </Link>
      </div>

      {/* QREndless Hero Header */}
      <header className="mb-10">
        <div className={`${COLOR_LOCK.surface.pill} mb-5`}>
          <Map className="w-3.5 h-3.5" /> {BRAND_LOCK.name} · {totalPages} Pages Indexed
          {trimmed ? ` · ${visibleMatches} Matching` : ''}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <h1 className={`${FONT_LOCK.role.heroH1} mb-4`}>
              Site<span className="text-primary-500">map</span>
            </h1>
            <p className={`${FONT_LOCK.role.leadCopy} max-w-2xl`}>
              Full {BRAND_LOCK.name} directory: all {QR_TOOL_ENTRIES.length} QR tools, {totalUtility} utility &amp; tool pages grouped into {UTILITY_GROUPS.length} categories, and {BLOG_SUMMARY.total} blog articles across {BLOG_SUMMARY.categories.length} categories.
            </p>
          </div>

          <div className="relative w-full lg:w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-800 p-1.5 flex items-center">
            <Search size={18} className="ml-3 text-slate-400 shrink-0 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${totalPages} pages...`}
              aria-label="Filter sitemap"
              className={`w-full min-w-0 bg-transparent border-none outline-none px-3 py-2 ${RESPONSIVE_LOCK.inputText} font-bold text-slate-900 dark:text-white placeholder:text-slate-400`}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear filter"
                className="p-2 rounded-xl text-slate-400 hover:text-primary-600 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="space-y-8">
        {/* Home Card */}
        <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-primary-600 mb-2">
                Home
              </p>
              <Link
                to="/"
                className="text-xl md:text-2xl font-black uppercase tracking-tighter text-slate-900 dark:text-white hover:text-primary-600 transition-colors"
              >
                QREndless — Free QR Code Toolkit
              </Link>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
                The most comprehensive free QR code toolkit on the web
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-primary-500/20 transition-colors shrink-0"
            >
              Open Home <ChevronRight size={14} />
            </Link>
          </div>
        </section>

        {/* QR Code Tools */}
        {filteredQr.length > 0 && (
          <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <h2 className="text-2xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">
                QR Code Tools
              </h2>
              <span className="px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 text-[10px] font-black uppercase tracking-widest border border-primary-100 dark:border-primary-800">
                {filteredQr.length} Tools
              </span>
            </div>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredQr.map((tool) => (
                <li
                  key={tool.mode}
                  className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-primary-500 transition-colors"
                >
                  <a
                    href={`${BRAND_LOCK.siteUrl}${tool.path}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-tight text-slate-900 dark:text-white hover:text-primary-600 transition-colors"
                  >
                    <span>{tool.label}</span>
                    <ChevronRight size={14} className="text-primary-500" />
                  </a>
                  {TOOL_DESCRIPTIONS[tool.mode] && (
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {TOOL_DESCRIPTIONS[tool.mode]}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Utility & Tool Groups */}
        {filteredGroups.map((group) => (
          <section
            key={group.name}
            className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <h2 className="text-xl md:text-2xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">
                {group.name}
              </h2>
              <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-500 text-[10px] font-black uppercase tracking-widest border border-slate-200 dark:border-slate-700">
                {group.items.length} Pages
              </span>
            </div>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {group.items.map((item) => {
                const localRoute = PREVIEW_ROUTE_MAP[item.mode];
                return (
                  <li key={item.mode}>
                    {localRoute ? (
                      <Link
                        to={localRoute}
                        className="flex items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-primary-500 text-xs font-black uppercase tracking-tight text-slate-800 dark:text-slate-200 hover:text-primary-600 transition-colors"
                      >
                        <span className="truncate">{item.label}</span>
                        <ChevronRight size={14} className="shrink-0 text-primary-500" />
                      </Link>
                    ) : (
                      <a
                        href={`${BRAND_LOCK.siteUrl}${item.path}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-primary-500 text-xs font-bold uppercase tracking-tight text-slate-700 dark:text-slate-300 hover:text-primary-600 transition-colors"
                      >
                        <span className="truncate">{item.label}</span>
                        <ChevronRight size={14} className="shrink-0 text-slate-400" />
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        {/* Blog & Resources */}
        {filteredBlogCats.length > 0 && (
          <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">
                  Blog &amp; Resources
                </h2>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-1">
                  {BLOG_SUMMARY.total} Guides &amp; Tutorials Across {BLOG_SUMMARY.categories.length} Categories
                </p>
              </div>
              <Link
                to="/blog/"
                className="inline-flex items-center gap-1.5 text-primary-600 text-[10px] font-black uppercase tracking-widest hover:underline underline-offset-4"
              >
                Browse All Articles <ChevronRight size={14} />
              </Link>
            </div>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredBlogCats.map((cat) => (
                <li key={cat.name}>
                  <Link
                    to="/blog/"
                    className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-primary-500 transition-colors"
                  >
                    <span className="text-xs font-black uppercase tracking-tight text-slate-800 dark:text-slate-200">
                      {cat.name}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 text-[10px] font-black uppercase tracking-widest">
                      {cat.count}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {visibleMatches === 0 && filteredBlogCats.length === 0 && (
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-12 text-center">
            <p className="text-sm font-black uppercase tracking-widest text-slate-500 mb-4">
              No pages matched &ldquo;{query.trim()}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="px-5 py-2.5 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        )}
      </div>

      <footer className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
        <Link to="/" className="hover:text-primary-600 transition-colors">
          Back to Home
        </Link>
        <span>{totalPages} Pages Indexed</span>
      </footer>
    </article>
  );
}
