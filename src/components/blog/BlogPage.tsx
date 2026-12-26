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
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, ArrowRight, Clock, Calendar, Tag, Search } from '@/components/shared/sprite-icons';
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

  // Button style helper
  const btnClass = (active: boolean) =>
    `px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all min-h-[36px] border ${
      active
        ? 'bg-primary text-primary-foreground border-primary shadow-sm'
        : 'bg-card text-muted-foreground hover:text-foreground hover:bg-muted border-border/50'
    }`;

  return (
    <div className="min-h-dvh bg-background">
      <ContentPageHeader />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-[max(5rem,env(safe-area-inset-bottom)+5rem)]">
        {/* Back link */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        {/* Branded Purple Hero */}
        <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to shadow-lg shadow-primary/20 -mx-4 sm:mx-0 mb-6 sm:mb-8">
          <div className="px-4 sm:px-8 py-8 sm:py-12 text-center">
            <h1 className="text-white font-bold text-2xl sm:text-3xl lg:text-4xl tracking-tight mb-2">
              Blog & Resources
            </h1>
            <p className="text-white/90 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
              Guides, tutorials, and best practices for QR codes, barcodes, calculators, generators, image tools, and PDF tools — from fundamentals to advanced techniques.
            </p>
          </div>
        </div>

        {/* ─── Featured article (upper section update) — newest post shown as a
            prominent feature card: cover left + date/title/description/"Read
            More" right on desktop, vertical stack on mobile. Plain internal
            link, same route pattern as the grid cards — zero URL/SEO change. ─── */}
        <Link
          href={`/blog/${FEATURED_POST.slug}/`}
          className="group mb-6 sm:mb-8 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 lg:gap-8 items-center rounded-2xl border border-border/50 bg-card p-4 sm:p-5 lg:p-6 hover:border-primary/20 hover:shadow-md transition-all overflow-hidden"
        >
          {/* Cover image */}
          <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden bg-muted/30">
            <Image
              src={FEATURED_POST.coverImage}
              alt={FEATURED_POST.coverImageAlt}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              priority
              className="object-cover transition-transform duration-300 group-hover:opacity-90"
            />
          </div>

          {/* Feature text — vertical stack: date → title → description → Read More */}
          <div className="min-w-0 py-1">
            <p className="text-[11px] sm:text-xs text-muted-foreground mb-1.5 sm:mb-2">
              {new Date(FEATURED_POST.publishedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold tracking-[-0.03em] text-foreground group-hover:text-primary transition-colors leading-tight mb-2">
              {FEATURED_POST.title}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-3 sm:mb-4 line-clamp-3">
              {FEATURED_POST.description}
            </p>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-all group-hover:gap-2.5">
              Read More
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>

        {/* ─── BUGFIX (search): word-based search bar above the filters —
            finds any post in any category, e.g. "restaurant", "wifi qr",
            "print labels", "size". Pure client-side filter; SSR output and
            metadata are unchanged. ─── */}
        <div className="relative mb-4">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search articles — try “restaurant”, “wifi”, “print”, “pdf”…"
            aria-label="Search blog articles"
            className="w-full h-11 rounded-full border border-border/50 bg-card pl-10 pr-11 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40 transition-colors"
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 h-7 min-w-7 px-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors text-xs font-medium"
            >
              Clear
            </button>
          )}
        </div>
        {isSearching && (
          <p className="text-xs text-muted-foreground mb-4" aria-live="polite">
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
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8 sm:mb-10 pt-2 border-t border-border/30">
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

        {/* Article grid — 3 columns on desktop for better density */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {filteredPosts.map((post) => {
            const Icon = post.icon;
            return (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}/`}
                className="group block rounded-xl border border-border/50 bg-card hover:bg-accent/5 content-visibility-auto hover:border-primary/20 hover:shadow-md transition-all overflow-hidden"
              >
                {/* Cover image */}
                <div className="relative w-full aspect-[16/9] overflow-hidden bg-muted/30">
                  <Image
                    src={post.coverImage}
                    alt={post.coverImageAlt}
                    fill
                    sizes="(max-width: 640px) 100vw, 50vw"
                    className="object-cover transition-transform duration-300 group-hover:opacity-90"
                    loading="lazy"
                  />
                </div>

                {/* Card content */}
                <div className="p-4 sm:p-5">
                  <div className="flex items-start gap-3 mb-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 dark:bg-primary/15 shrink-0">
                      <Icon className="h-4 w-4 text-primary dark:text-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-base sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-tight mb-1">
                        {post.title}
                      </h2>
                      <div className="flex items-center gap-3 text-[10px] sm:text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {post.readTime}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-3 line-clamp-2">
                    {post.description}
                  </p>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-0 bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground">
                      <Tag className="h-2.5 w-2.5 mr-1" />
                      {post.category}
                    </Badge>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {filteredPosts.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-sm">{isSearching ? 'No articles match your search — try a shorter word or clear the search.' : 'No articles found in this category.'}</p>
            {isSearching && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-3 inline-flex items-center rounded-full border border-border/50 bg-card px-4 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors min-h-[36px]"
              >
                Clear search
              </button>
            )}
          </div>
        )}
      </div>
      <PremiumFooter />
    </div>
  );
}
