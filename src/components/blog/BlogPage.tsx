'use client';

/**
 * QREndless — Blog Page Component
 * ─────────────────────────────────────────────────────────────────────────────
 * Displays a grid of blog articles with a two-level category filtering system:
 *
 * Level 1: All Posts | QR Blog | Barcode Blog | Calculator Blog | Generator
 *          Blog | Image Blog | PDF Blog
 * Level 2 (QR): Fundamentals, Business, Technical, Design, Tools,
 *          Troubleshooting, Design Guide, Printing Guide, Tutorials,
 *          Industry Guides, Technical Guides
 * Level 2 (Barcode): Barcode Basics, Barcode Business, Barcode Technical,
 *          Barcode Design, Barcode Tools
 * Level 2 (Calculator): Finance, Home & Property, Health, Math & Study
 * Level 2 (Generator): Password & Security, Developer, Design & Code,
 *          Text & Web, SEO
 * Level 2 (Image): Resize & Crop, Enhance, Privacy, Convert to PDF
 * Level 2 (PDF): Merge & Split, Convert to Word, Sign & Edit, Protect,
 *          Optimize
 *
 * When user clicks a blog type, its sub-category tags appear below.
 * When user clicks "All Posts", no sub-categories are shown (all posts visible).
 *
 * BUGFIX (blog filter audit): the 6 QR categories that were missing from
 * QR_CATEGORIES were added there (in blog-data-meta.ts), so the 9 QR posts
 * published as Troubleshooting / Design Guide / Printing Guide / Tutorials /
 * Industry Guides / Technical Guides are now reachable from the QR Blog
 * filter instead of appearing only under "All Posts". Data-only fix — no
 * URL/metadata/SEO change.
 *
 * BUGFIX (search): a word-based search bar now sits above the filters and
 * finds posts across title + description + category + slug in ANY word order
 * (shared helper filterBlogPosts). Pure client-side filtering — zero SEO
 * impact; the SSR metadata and canonical in app/blog/page.tsx are untouched.
 *
 * Renders within the main SPA shell via the /blog route.
 */

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
// PERF (audit H-3): import the meta-only module — the listing never touches
// article HTML, so it must not ship ~233 KB gz of content to the browser.
import {
  BLOG_POSTS_META as BLOG_POSTS,
  QR_CATEGORIES,
  BARCODE_CATEGORIES,
  CALCULATOR_CATEGORIES,
  GENERATOR_CATEGORIES,
  IMAGE_CATEGORIES,
  PDF_CATEGORIES,
} from '@/lib/blog-data-meta';
import { filterBlogPosts } from '@/lib/blog-search';
import { ChevronLeft, ArrowRight, Clock, Calendar, Search, BookOpen } from '@/components/shared/sprite-icons';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';

type BlogType = 'all' | 'qr' | 'barcode' | 'calculator' | 'generator' | 'image' | 'pdf';

// Featured article for the upper section — newest post, sorted once at module
// level (same ordering rule as the homepage "From the Blog" strip). The lower
// 3-column grid and every filter below remain exactly as they were.
const FEATURED_POST = [...BLOG_POSTS]
  .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0];

export default function BlogPage() {
  const [blogType, setBlogType] = useState<BlogType>('all');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  // BUGFIX (search): word-based search across title/description/category/slug.
  // Applied on top of the type + sub-category filters (AND semantics).
  const [query, setQuery] = useState('');

  // Reset sub-category when changing blog type
  const handleTypeChange = (type: BlogType) => {
    setBlogType(type);
    setActiveCategory(null);
  };

  // Filter posts based on blog type + active sub-category
  let filteredPosts = BLOG_POSTS;
  if (blogType === 'qr') {
    filteredPosts = filteredPosts.filter((p) => (QR_CATEGORIES as readonly string[]).includes(p.category));
  } else if (blogType === 'barcode') {
    filteredPosts = filteredPosts.filter((p) => (BARCODE_CATEGORIES as readonly string[]).includes(p.category));
  } else if (blogType === 'calculator') {
    filteredPosts = filteredPosts.filter((p) => (CALCULATOR_CATEGORIES as readonly string[]).includes(p.category));
  } else if (blogType === 'generator') {
    filteredPosts = filteredPosts.filter((p) => (GENERATOR_CATEGORIES as readonly string[]).includes(p.category));
  } else if (blogType === 'image') {
    filteredPosts = filteredPosts.filter((p) => (IMAGE_CATEGORIES as readonly string[]).includes(p.category));
  } else if (blogType === 'pdf') {
    filteredPosts = filteredPosts.filter((p) => (PDF_CATEGORIES as readonly string[]).includes(p.category));
  }
  if (activeCategory) {
    filteredPosts = filteredPosts.filter((p) => p.category === activeCategory);
  }
  // Search last so it narrows whatever the filters selected (default "All
  // Posts" scope = whole corpus — any category is findable in one query).
  // Then always sort newest-first so the grid order matches the dates shown
  // on each card (and matches the newest-first ordering of BLOG_POSTS_META).
  const isSearching = query.trim().length > 0;
  const searchResults = filterBlogPosts(filteredPosts, query);
  filteredPosts = [...searchResults].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  // Sub-categories to show based on blog type
  const subCategories =
    blogType === 'qr'
      ? (QR_CATEGORIES as readonly string[])
      : blogType === 'barcode'
        ? (BARCODE_CATEGORIES as readonly string[])
        : blogType === 'calculator'
          ? (CALCULATOR_CATEGORIES as readonly string[])
          : blogType === 'generator'
            ? (GENERATOR_CATEGORIES as readonly string[])
            : blogType === 'image'
              ? (IMAGE_CATEGORIES as readonly string[])
              : blogType === 'pdf'
                ? (PDF_CATEGORIES as readonly string[])
                : [];

  // WAVE design lock: filter chips are squared uppercase micro-labels with a
  // solid primary active state (matches Home filter tabs + QR category strip).
  const btnClass = (active: boolean) =>
    `px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all min-h-[44px] border cursor-pointer ${
      active
        ? 'bg-primary text-white border-primary shadow-lg shadow-primary-500/20'
        : 'bg-card text-muted-foreground border-border hover:border-primary hover:text-primary'
    }`;

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="min-h-dvh bg-background">
      <ContentPageHeader />
      <div className="max-w-7xl mx-auto w-full px-3.5 sm:px-4 md:px-6 py-10 sm:py-12 md:py-16 pb-[max(5rem,env(safe-area-inset-bottom)+5rem)]">
        {/* Back link */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors mb-6"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>

        {/* ─── WAVE hero: count pill + brand H1 + lead copy (centered, transparent) ─── */}
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary text-[10px] font-black uppercase tracking-widest mb-5 border border-primary-100 dark:border-primary-800 max-w-full">
            <BookOpen className="w-4 h-4 shrink-0" />
            <span className="truncate">{BLOG_POSTS.length} Guides &amp; Tutorials</span>
          </div>
          <h1 className="text-3xl min-[380px]:text-4xl md:text-6xl font-black text-foreground tracking-tighter uppercase leading-none break-words mb-4">
            QREndless <span className="text-primary-500">Blog</span>
          </h1>
          <p className="text-sm min-[380px]:text-base md:text-lg font-medium leading-relaxed text-muted-foreground">
            Expert guides, tutorials, and workflows for QR codes, barcodes, calculators, generators, image tools, and PDF utilities.
          </p>
        </div>

        {/* ─── Featured article (upper section update) — newest post shown as a
            prominent feature card: cover left + date/title/description/"Read
            More" right on desktop, vertical stack on mobile. Plain internal
            link, same route pattern as the grid cards — zero URL/SEO change. ─── */}
        <Link
          href={`/blog/${FEATURED_POST.slug}/`}
          className="group mb-12 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 lg:gap-8 items-center rounded-3xl border border-border bg-card p-4 sm:p-6 md:p-8 hover:border-primary-500 hover:shadow-2xl transition-all overflow-hidden"
        >
          {/* Cover image + Featured badge + category pill (WAVE: solid overlay) */}
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-muted/30">
            <Image
              src={FEATURED_POST.coverImage}
              alt={FEATURED_POST.coverImageAlt}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              priority
              className="object-cover opacity-90 group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute top-4 left-4 bg-primary text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full">
              Featured
            </div>
          </div>

          {/* Feature text — category · date → title → description → Read Article (WAVE sizes) */}
          <div className="min-w-0 py-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">
              <span>{FEATURED_POST.category}</span>
              <span aria-hidden="true">·</span>
              <Calendar className="h-3 w-3" />
              <span>{formatDate(FEATURED_POST.publishedAt)}</span>
            </div>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-foreground group-hover:text-primary transition-colors leading-tight mb-4 break-words">
              {FEATURED_POST.title}
            </h2>
            <p className="text-sm text-muted-foreground font-medium leading-relaxed mb-6 line-clamp-3">
              {FEATURED_POST.description}
            </p>
            <span className="inline-flex items-center gap-2 text-primary font-black uppercase text-xs tracking-widest transition-all group-hover:translate-x-1">
              Read Article
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>

        {/* ─── WAVE search bar: rounded-2xl card with inner Clear pill (ZIP parity).
            BUGFIX (search) behaviour unchanged — word-based match across
            title/description/category/slug. Pure client-side filter; SSR
            output and metadata are unchanged. ─── */}
        <div className="max-w-2xl mx-auto mb-8">
          <div className="relative flex items-center bg-card rounded-2xl shadow-lg border border-border p-1.5 sm:p-2 gap-1">
            <Search className="ml-2.5 sm:ml-3 text-muted-foreground shrink-0 h-5 w-5" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles — try “qr”, “barcode”, “pdf”..."
              aria-label="Search blog articles"
              className="w-full min-w-0 bg-transparent border-none outline-none px-2.5 sm:px-4 py-2.5 text-base sm:text-sm font-bold text-foreground placeholder:text-muted-foreground"
            />
            {isSearching && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="bg-muted text-muted-foreground px-3 sm:px-4 min-h-[40px] py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:text-primary transition-colors cursor-pointer shrink-0"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        {isSearching && (
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-4" aria-live="polite">
            {searchResults.length === 0
              ? 'No articles match your search.'
              : `${searchResults.length} article${searchResults.length === 1 ? '' : 's'} found`}
          </p>
        )}

        {/* ─── Level 1: Blog type filter (All Posts | QR | Barcode | Calculator | Generator | Image | PDF) ─── */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
          <button
            onClick={() => handleTypeChange('all')}
            className={btnClass(blogType === 'all')}
          >
            All Posts
          </button>
          <button
            onClick={() => handleTypeChange('qr')}
            className={btnClass(blogType === 'qr')}
          >
            QR Blog
          </button>
          <button
            onClick={() => handleTypeChange('barcode')}
            className={btnClass(blogType === 'barcode')}
          >
            Barcode Blog
          </button>
          <button
            onClick={() => handleTypeChange('calculator')}
            className={btnClass(blogType === 'calculator')}
          >
            Calculator Blog
          </button>
          <button
            onClick={() => handleTypeChange('generator')}
            className={btnClass(blogType === 'generator')}
          >
            Generator Blog
          </button>
          <button
            onClick={() => handleTypeChange('image')}
            className={btnClass(blogType === 'image')}
          >
            Image Blog
          </button>
          <button
            onClick={() => handleTypeChange('pdf')}
            className={btnClass(blogType === 'pdf')}
          >
            PDF Blog
          </button>
        </div>

        {/* ─── Level 2: Sub-category filter (conditional — only when QR or Barcode is selected) ─── */}
        {subCategories.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-10 pt-4 border-t border-border">
            <button
              onClick={() => setActiveCategory(null)}
              className={btnClass(activeCategory === null)}
            >
              All {blogType === 'qr' ? 'QR' : blogType === 'barcode' ? 'Barcode' : blogType === 'calculator' ? 'Calculator' : blogType === 'generator' ? 'Generator' : blogType === 'image' ? 'Image' : 'PDF'}
            </button>
            {subCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat === activeCategory ? null : cat)}
                className={btnClass(activeCategory === cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Article grid — WAVE: 3 columns, roomy gap */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-8">
          {filteredPosts.map((post) => {
            const Icon = post.icon;
            return (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}/`}
                className="group block rounded-3xl border border-border bg-card content-visibility-auto hover:border-primary-500 hover:shadow-2xl transition-all overflow-hidden"
              >
                {/* Cover image + solid category overlay (WAVE signature) */}
                <div className="relative w-full aspect-[16/9] overflow-hidden bg-muted/30">
                  <Image
                    src={post.coverImage}
                    alt={post.coverImageAlt}
                    fill
                    sizes="(max-width: 640px) 100vw, 50vw"
                    className="object-cover transition-transform duration-300 group-hover:opacity-90"
                    loading="lazy"
                  />
                  <div className="absolute top-4 left-4 bg-primary text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full">
                    {post.category}
                  </div>
                </div>

                {/* Card content — meta row ABOVE title (WAVE order, roomy WAVE padding) */}
                <div className="p-6 sm:p-7">
                  <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(post.publishedAt)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {post.readTime}
                    </span>
                  </div>
                  <div className="flex items-start gap-3 mb-2">
                    <div className="flex w-9 h-9 items-center justify-center rounded-xl bg-primary-50 dark:bg-primary-900/30 text-primary shrink-0">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h2 className="min-w-0 flex-1 text-lg font-black tracking-tight text-foreground group-hover:text-primary transition-colors leading-snug mb-1">
                      {post.title}
                    </h2>
                  </div>
                  <p className="text-sm font-medium text-muted-foreground leading-relaxed mb-4 line-clamp-3">
                    {post.description}
                  </p>
                  <div className="inline-flex items-center gap-1.5 text-primary font-black uppercase text-[10px] tracking-widest group-hover:translate-x-1 transition-transform">
                    Read Article <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {filteredPosts.length === 0 && (
          <div className="text-center py-20 rounded-3xl border border-border bg-card text-muted-foreground">
            <p className="text-sm font-medium">
              {isSearching ? 'No articles match your search.' : 'No articles found in this category.'}
            </p>
            {isSearching && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-4 inline-flex items-center rounded-xl border border-border bg-card px-4 py-2.5 text-[10px] font-black uppercase tracking-widest text-foreground hover:border-primary hover:text-primary transition-colors min-h-[44px]"
              >
                Clear Search
              </button>
            )}
          </div>
        )}
      </div>
      <PremiumFooter />
    </div>
  );
}
