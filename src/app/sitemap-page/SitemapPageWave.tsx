'use client';

/**
 * SitemapPageWave — WAVE THEME sitemap (same-to-same port of
 * incoming/wave/pages/SitemapPage.tsx design), powered by the ORIGINAL
 * QREndless route data (TOOL_ROUTES / UTILITY_ROUTES / BLOG_POSTS) so every
 * link, label, count and crawlable anchor stays byte-identical.
 *
 * Design parity with the Wave ZIP:
 *   Back link → pill (Map · N Pages Indexed) → uppercase display H1
 *   ("Site|map" with primary accent) → lead copy → floating search card
 *   → Home card → QR tools card → Legal & Information card → Blog &
 *   Resources card → "No pages matched" empty state → footer strip.
 * Live-filtering is the Wave signature interaction; it never removes the
 * SSR-rendered links from the initial HTML (SEO untouched).
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Map as MapIcon } from 'lucide-react';
import { ChevronLeft, ChevronRight, Search, X } from '@/components/shared/sprite-icons';

export interface SitemapToolEntry {
  mode: string;
  path: string;
  label: string;
  desc: string;
}

export interface SitemapBlogPost {
  slug: string;
  title: string;
  readTime: string;
  publishedAt: string;
}

export interface SitemapPageWaveProps {
  tools: SitemapToolEntry[];
  utilityRoutes: SitemapToolEntry[];
  blogCategories: Array<{ category: string; posts: SitemapBlogPost[] }>;
  blogTotal: number;
  totalPages: number;
}

export default function SitemapPageWave({
  tools,
  utilityRoutes,
  blogCategories,
  blogTotal,
  totalPages,
}: SitemapPageWaveProps) {
  const [query, setQuery] = useState('');
  const trimmed = query.trim().toLowerCase();

  const filteredTools = useMemo(() => {
    if (!trimmed) return tools;
    return tools.filter(
      (t) => t.label.toLowerCase().includes(trimmed) || t.path.toLowerCase().includes(trimmed)
    );
  }, [trimmed, tools]);

  const filteredUtility = useMemo(() => {
    if (!trimmed) return utilityRoutes;
    return utilityRoutes.filter(
      (r) =>
        r.label.toLowerCase().includes(trimmed) ||
        r.path.toLowerCase().includes(trimmed) ||
        'legal information'.includes(trimmed)
    );
  }, [trimmed, utilityRoutes]);

  const filteredBlogCats = useMemo(() => {
    if (!trimmed) return blogCategories;
    return blogCategories
      .map((c) => ({
        category: c.category,
        posts: trimmed
          ? c.posts.filter(
              (p) =>
                p.title.toLowerCase().includes(trimmed) ||
                c.category.toLowerCase().includes(trimmed)
            )
          : c.posts,
      }))
      .filter((c) => c.posts.length > 0);
  }, [trimmed, blogCategories]);

  const visibleMatches =
    filteredTools.length + filteredUtility.length +
    filteredBlogCats.reduce((sum, c) => sum + c.posts.length, 0);
  const nothingMatched = trimmed !== '' && visibleMatches === 0;

  return (
    <article className="max-w-7xl mx-auto w-full px-3.5 sm:px-4 md:px-6 py-10 sm:py-12 md:py-16">
      <div className="mb-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary text-xs font-black uppercase tracking-widest group transition-colors no-underline"
        >
          <ChevronLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" /> Back to Home
        </Link>
      </div>

      {/* WAVE Hero Header */}
      <header className="mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-[10px] font-black uppercase tracking-widest border border-primary-100 dark:border-primary-800 mb-5">
          <MapIcon className="h-3.5 w-3.5" /> QREndless · {totalPages} Pages Indexed
          {trimmed ? ` · ${visibleMatches} Matching` : ''}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <h1 className="text-3xl min-[380px]:text-4xl md:text-6xl font-black text-foreground tracking-tighter uppercase leading-none break-words mb-4">
              Site<span className="text-primary-500">map</span>
            </h1>
            <p className="text-sm min-[380px]:text-base md:text-lg font-medium leading-relaxed text-muted-foreground max-w-2xl">
              A complete index of every page on QREndless. All {totalPages} pages are listed below
              with direct, crawlable links for easy navigation and search engine discovery.
            </p>
          </div>

          <div className="relative w-full lg:w-80 bg-card rounded-2xl shadow-lg border border-border p-1.5 flex items-center">
            <Search className="ml-3 h-[18px] w-[18px] text-muted-foreground/60 shrink-0 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${totalPages} pages...`}
              aria-label="Filter sitemap"
              className="w-full min-w-0 bg-transparent border-none outline-none px-3 py-2 text-base sm:text-sm font-bold text-foreground placeholder:text-muted-foreground/60"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear filter"
                className="p-2 rounded-xl text-muted-foreground/60 hover:text-primary transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="space-y-8">
        {/* Home Card */}
        <section className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-primary-600 dark:text-primary-400 mb-2">
                Home
              </p>
              <Link
                href="/"
                className="text-xl md:text-2xl font-black uppercase tracking-tighter text-foreground hover:text-primary transition-colors no-underline"
              >
                QREndless — Free QR Code Toolkit
              </Link>
              <p className="text-sm font-medium text-muted-foreground mt-1">
                The most comprehensive free QR code toolkit on the web
              </p>
            </div>
            <Link
              href="/"
              prefetch={false}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-primary-500/20 transition-colors shrink-0 no-underline"
            >
              Open Home <ChevronRight className="h-[14px] w-[14px]" />
            </Link>
          </div>
        </section>

        {/* QR Code Tools */}
        {filteredTools.length > 0 && (
          <section className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <h2 className="text-2xl font-black uppercase tracking-tighter text-foreground">
                QR Code Tools
              </h2>
              <span className="px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-[10px] font-black uppercase tracking-widest border border-primary-100 dark:border-primary-800">
                {filteredTools.length} Tools
              </span>
            </div>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTools.map((tool) => (
                <li
                  key={tool.mode}
                  className="p-5 rounded-2xl bg-muted/40 dark:bg-slate-900 border border-border hover:border-primary-500 transition-colors"
                >
                  <Link
                    href={tool.path}
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-tight text-foreground hover:text-primary transition-colors no-underline"
                  >
                    <span>{tool.label}</span>
                    <ChevronRight className="h-[14px] w-[14px] text-primary-500" />
                  </Link>
                  {tool.desc && (
                    <p className="text-xs font-medium text-muted-foreground mt-1.5 leading-relaxed">
                      {tool.desc}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Legal & Information */}
        {filteredUtility.length > 0 && (
          <section className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <h2 className="text-xl md:text-2xl font-black uppercase tracking-tighter text-foreground">
                Legal &amp; Information
              </h2>
              <span className="px-3 py-1 rounded-full bg-muted dark:bg-slate-900 text-muted-foreground text-[10px] font-black uppercase tracking-widest border border-border">
                {filteredUtility.length} Pages
              </span>
            </div>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredUtility.map((route) => (
                <li key={route.mode}>
                  <Link
                    href={route.path}
                    prefetch={false}
                    className="flex items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-muted/40 dark:bg-slate-900 border border-border hover:border-primary-500 text-xs font-black uppercase tracking-tight text-foreground hover:text-primary transition-colors no-underline"
                  >
                    <span className="truncate">{route.label}</span>
                    <ChevronRight className="h-[14px] w-[14px] shrink-0 text-primary-500" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Blog & Resources */}
        {filteredBlogCats.length > 0 && (
          <section className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-black uppercase tracking-tighter text-foreground">
                  Blog &amp; Resources
                </h2>
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60 mt-1">
                  {blogTotal} Guides &amp; Tutorials
                </p>
              </div>
              <Link
                href="/blog/"
                prefetch={false}
                className="inline-flex items-center gap-1.5 text-primary-600 dark:text-primary-400 text-[10px] font-black uppercase tracking-widest hover:underline underline-offset-4 no-underline"
              >
                Browse All Articles <ChevronRight className="h-[14px] w-[14px]" />
              </Link>
            </div>

            {filteredBlogCats.map((cat) => (
              <div key={cat.category} className="mb-6 last:mb-0">
                <h3 className="text-sm font-black uppercase tracking-wider text-muted-foreground mb-3">
                  {cat.category}
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {cat.posts.map((post) => (
                    <li key={post.slug}>
                      <Link
                        href={`/blog/${post.slug}/`}
                        prefetch={false}
                        className="flex flex-col justify-between gap-1.5 px-4 py-3 rounded-2xl bg-muted/40 dark:bg-slate-900 border border-border hover:border-primary-500 transition-colors no-underline"
                      >
                        <span className="text-xs font-black uppercase tracking-tight text-foreground leading-snug">
                          {post.title}
                        </span>
                        <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">
                          <span>{post.readTime}</span>
                          <span className="text-muted-foreground/30">·</span>
                          <time dateTime={post.publishedAt}>
                            {new Date(post.publishedAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </time>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}

        {/* WAVE empty state */}
        {nothingMatched && (
          <div className="bg-card rounded-3xl border border-border p-12 text-center">
            <p className="text-sm font-black uppercase tracking-widest text-muted-foreground mb-4">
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

      {/* WAVE footer strip */}
      <footer className="mt-12 pt-8 border-t border-border flex flex-wrap items-center justify-between gap-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
        <Link href="/" prefetch={false} className="hover:text-primary transition-colors no-underline">
          Back to Home
        </Link>
        <span>{totalPages} Pages Indexed</span>
      </footer>
    </article>
  );
}
