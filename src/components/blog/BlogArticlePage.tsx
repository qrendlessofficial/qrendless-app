'use client';

/**
 * QREndless — Blog Article Page Component
 * ─────────────────────────────────────────────────────────────────────────────
 * Displays a single blog article with full content, hero image, in-content images,
 * social share buttons, and related articles.
 * Renders within the main SPA shell via the /blog/[slug] route.
 *
 * Layout order: Breadcrumb → Title → Meta → Hero Image → Content → Share → Related
 * This follows Google/Cloudflare blog style for best SEO and readability.
 *
 * Security: HTML content is sanitized via DOMPurify before rendering
 * with dangerouslySetInnerHTML, stripping all dangerous elements and
 * attributes while preserving safe prose content.
 */

import { useMemo, useCallback, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { BLOG_POSTS_META as BLOG_POSTS, getBlogPostMeta } from '@/lib/blog-data-meta';
import { filterBlogPosts } from '@/lib/blog-search';
import { sanitizeHtmlSync } from '@/lib/secure-utils';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeft,
  Clock,
  Calendar,
  Tag,
  ChevronRight,
  Share2,
  Twitter,
  Facebook,
  Linkedin,
  Link2,
  Check,
  Search,
} from '@/components/shared/sprite-icons';
import { notFound } from 'next/navigation';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';

interface BlogArticlePageProps {
  slug: string;
  /** Pre-sanitized-on-render article HTML passed from the server component.
   *  PERF (audit H-3): the article body now arrives via the RSC payload of
   *  THIS article only, instead of the client importing the whole ~233 KB gz
   *  BLOG_POSTS corpus. Optional fallback keeps the component usable in
   *  isolation (e.g. previews) — it falls back to empty content. */
  contentHtml?: string;
}

// ─── Share Button Component ──────────────────────────────────────────────────

function ShareButtons({ title, slug }: { title: string; slug: string }) {
  const [copied, setCopied] = useState(false);
  const url = `https://qrendless.pro/blog/${slug}/`;
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const handleCopyLink = useCallback(async () => {
    const ok = await safeCopyToClipboard(url);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [url]);

  // Share URLs are built ONLY at click time (window.open) and never rendered
  // into the HTML. Raw <a href> share links (facebook/sharer, linkedin,
  // api.whatsapp.com) sit in the served HTML and every link crawler reports
  // them as dead links (those endpoints 400/403/429 bot requests).
  const openShare = useCallback((shareUrl: string) => {
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
  }, []);

  const shareActions = [
    {
      name: 'Twitter',
      icon: Twitter,
      href: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
      color: 'hover:bg-sky-500/10 hover:text-sky-500 hover:border-sky-500/30',
    },
    {
      name: 'Facebook',
      icon: Facebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      color: 'hover:bg-blue-600/10 hover:text-blue-600 hover:border-blue-600/30',
    },
    {
      name: 'LinkedIn',
      icon: Linkedin,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      color: 'hover:bg-blue-700/10 hover:text-blue-700 hover:border-blue-700/30',
    },
    {
      name: 'WhatsApp',
      icon: () => (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.05-.66.149-.19.198-.87 1.27-1.065 1.455-.174.174-.348.198-.646.049-.297-.149-1.255-.463-2.39-1.44-.884-.787-1.48-1.755-1.654-2.048-.174-.297-.019-.458.13-.606.14-.142.297-.348.446-.523.149-.174.198-.323.049-.523-.149-.198-.646-1.44-.884-1.722-.238-.28-.471-.297-.66-.049-.19.198-.87 1.27-1.065 1.455-.174.174-.348.198-.646.049-.297-.149-1.255-.463-2.39-1.44-.884-.787-1.48-1.755-1.654-2.048-.174-.297-.019-.458.13-.606.14-.142.297-.348.446-.523.149-.174.198-.323.049-.523-.149-.198-.646-1.44-.884-1.722-.238-.28-.471-.297-.66-.049l-1.27 1.27c-.198.198-.348.446-.446.646-.099.297-.049.471.049.66.149.297.87 1.755 2.03 2.39 1.44.87.787 1.48 1.755 1.654 2.048.174.297.019.458-.13.606-.14.142-.297.348-.446.523-.149.174-.198.323-.049.523.149.198.646 1.44.884 1.722.238.28.471.297.66.049l1.27-1.27c.198-.198.348-.446.446-.646.099-.297.049-.471-.049-.66z" />
          <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.832-1.438A9.955 9.955 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2z" />
        </svg>
      ),
      href: `https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`,
      color: 'hover:bg-emerald-500/10 hover:text-emerald-500 hover:border-emerald-500/30',
    },
  ];

  return (
    <section className="mt-8" aria-label="Share this article">
      <div className="flex items-center gap-2 mb-3">
        <Share2 className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-semibold text-foreground">Share this article</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {shareActions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.name}
              type="button"
              onClick={() => openShare(action.href)}
              aria-label={`Share on ${action.name}`}
              className={`inline-flex items-center justify-center h-9 w-9 rounded-lg border border-border/50 bg-card text-muted-foreground transition-all active:scale-95 ${action.color}`}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
        <button
          onClick={handleCopyLink}
          aria-label={copied ? 'Link copied' : 'Copy link'}
          className={`inline-flex items-center justify-center h-9 px-3 rounded-lg border border-border/50 bg-card text-xs font-medium text-muted-foreground transition-all active:scale-95 hover:bg-primary/10 hover:text-primary hover:border-primary/30 gap-1.5 ${
            copied ? 'text-emerald-600 border-emerald-500/30 bg-emerald-500/10' : ''
          }`}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Copied!
            </>
          ) : (
            <>
              <Link2 className="h-3.5 w-3.5" />
              Copy Link
            </>
          )}
        </button>
      </div>
    </section>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function BlogArticlePage({ slug, contentHtml }: BlogArticlePageProps) {
  const meta = getBlogPostMeta(slug);

  if (!meta) {
    notFound();
  }

  const Icon = meta.icon;

  // Sanitize HTML content to prevent XSS — strips scripts, event handlers,
  // and dangerous elements while preserving safe prose content.
  // Content is provided by the server component (this article only).
  const safeContent = useMemo(() => sanitizeHtmlSync(contentHtml ?? ''), [contentHtml]);

  // ─── Clean-URL policy: intercept in-article hash anchors ───
  // Article HTML (TOC jump links like <a href="#problem">) is static string
  // content — clicking it would append /blog/<slug>/#problem to the URL bar.
  // This delegated handler smooth-scrolls to the section WITHOUT ever writing
  // a fragment into the URL (fragments are never indexed separately by search
  // engines, so removing them costs zero SEO — verified 2026-12). Links whose
  // target id does not exist fall through to default behavior harmlessly.
  const handleArticleClick = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const anchor = (e.target as HTMLElement | null)?.closest('a[href^="#"]');
    if (!anchor) return;
    const id = anchor.getAttribute('href')?.slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  // Get related posts — same category first, then fallback to other categories
  const relatedPosts = useMemo(() => {
    const sameCategory = BLOG_POSTS.filter(
      (p) => p.category === meta.category && p.slug !== meta.slug
    );
    if (sameCategory.length >= 3) return sameCategory.slice(0, 3);

    const otherCategory = BLOG_POSTS.filter(
      (p) => p.category !== meta.category && p.slug !== meta.slug
    );
    return [...sameCategory, ...otherCategory].slice(0, 3);
  }, [meta.category, meta.slug]);

  // ─── Sidebar (owner request: fill the blank right side of article pages) ───
  // Small client-side search over the meta-only list + every article as a
  // compact box for direct access. Meta-only module — no article HTML shipped.
  // BUGFIX (search accuracy): the old raw `includes(query)` match failed on
  // word order and multi-word queries ("restaurant qr", "wifi code"). The
  // shared helper matches EVERY query word across title + description +
  // category + slug in any order. Client-side only — zero SEO impact.
  const [query, setQuery] = useState('');
  const sidebarPosts = filterBlogPosts(
    BLOG_POSTS.filter((p) => p.slug !== meta.slug),
    query
  );

  return (
    <div className="min-h-dvh bg-background">
      <ContentPageHeader />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-[max(5rem,env(safe-area-inset-bottom)+5rem)]">
        {/* Owner request: article left + sidebar right (small search + all-post
            boxes) so the blank space on both sides of the article is used.
            Mobile: sidebar stacks below the article. Same article content, same
            route, same metadata — zero URL/SEO/security change. */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-8 lg:gap-10 items-start">
        <div className="min-w-0 max-w-3xl">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-muted-foreground mb-6" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/blog/" className="hover:text-foreground transition-colors">
            Blog
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground font-medium truncate">{meta.title}</span>
        </nav>

        {/* Article header — TITLE FIRST, then image (Google/Cloudflare blog style) */}
        <header className="mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 dark:bg-primary/15">
              <Icon className="h-5 w-5 text-primary dark:text-foreground" />
            </div>
            <div>
              <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-0 bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground">
                <Tag className="h-2.5 w-2.5 mr-1" />
                {meta.category}
              </Badge>
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-[-0.03em] text-foreground leading-tight mb-3">
            {meta.title}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-4">
            {meta.description}
          </p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {meta.readTime}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {/* Published date (matches JSON-LD datePublished). When the meta
                  carries a real revision date, show it too so the visible
                  dates match schema dateModified. */}
              Published {new Date(meta.publishedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </span>
            {meta.updatedAt && meta.updatedAt !== meta.publishedAt && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Updated {new Date(meta.updatedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
              </span>
            )}
          </div>
        </header>

        {/* Hero image — AFTER title (professional layout) */}
        <figure className="mb-8">
          <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden bg-muted/30">
            <Image
              src={meta.coverImage}
              alt={meta.coverImageAlt}
              fill
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
              priority
            />
          </div>
          <figcaption className="text-center text-xs text-muted-foreground mt-2 italic">
            {meta.coverImageAlt}
          </figcaption>
        </figure>

        {/* Divider */}
        <hr className="border-border/50 mb-8" />

        {/* Article content — premium blog prose styling */}
        <article
          className="blog-prose max-w-none"
          onClick={handleArticleClick}
          dangerouslySetInnerHTML={{ __html: safeContent }}
        />

        {/* Share buttons */}
        <ShareButtons title={meta.title} slug={meta.slug} />

        {/* Divider */}
        <hr className="border-border/50 mt-8 mb-8" />

        {/* Back link */}
        <Link
          href="/blog/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Blog
        </Link>

        {/* Related posts */}
        {relatedPosts.length > 0 && (
          <section className="mt-10" aria-label="Related articles">
            <h2 className="text-lg sm:text-xl font-bold text-foreground mb-4">
              Related Articles
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedPosts.map((relPost) => {
                const RelIcon = relPost.icon;
                return (
                  <Link
                    key={relPost.slug}
                    href={`/blog/${relPost.slug}/`}
                    className="group block rounded-xl border border-border/50 bg-card hover:bg-accent/5 hover:border-primary/20 transition-all overflow-hidden"
                  >
                    {/* Related post cover image */}
                    <div className="relative w-full aspect-[16/9] overflow-hidden bg-muted/30">
                      <Image
                        src={relPost.coverImage}
                        alt={relPost.coverImageAlt}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-300 group-hover:opacity-90"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-3 sm:p-4">
                      <div className="flex items-start gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 dark:bg-primary/15 shrink-0">
                          <RelIcon className="h-3.5 w-3.5 text-primary dark:text-foreground" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-foreground group-hover:text-primary transition-colors leading-tight mb-1 line-clamp-2">
                            {relPost.title}
                          </h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-snug line-clamp-2">
                            {relPost.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
        </div>

        {/* ─── Sidebar: small search + every article as a small box (direct access) ─── */}
        <aside className="lg:sticky lg:top-24 space-y-3" aria-label="Blog search and all articles">
          {/* Search — small, filters the list below instantly */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles…"
              aria-label="Search blog articles"
              className="w-full h-9 rounded-lg border border-border/50 bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40 transition-colors"
            />
          </div>

          {/* All posts — compact boxes with cover thumbnail + title */}
          <nav aria-label="All blog articles">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground">
                All Articles
              </h2>
              <Link
                href="/blog/"
                className="text-[11px] font-medium text-primary hover:text-primary/80 transition-colors no-underline"
              >
                View all
              </Link>
            </div>
            <div className="max-h-[420px] overflow-y-auto custom-scrollbar space-y-2 pr-1 -mr-1">
              {sidebarPosts.map((p) => (
                <Link
                  key={p.slug}
                  href={`/blog/${p.slug}/`}
                  className="group flex items-center gap-2.5 rounded-lg border border-border/50 bg-card p-2 hover:border-primary/25 hover:bg-accent/5 transition-all no-underline"
                >
                  <span className="relative h-11 w-16 shrink-0 rounded-md overflow-hidden bg-muted/30">
                    <Image
                      src={p.coverImage}
                      alt={p.coverImageAlt}
                      fill
                      sizes="64px"
                      className="object-cover"
                      loading="lazy"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2">
                      {p.title}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-muted-foreground">
                      {p.readTime}
                    </span>
                  </span>
                </Link>
              ))}
              {sidebarPosts.length === 0 && (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  No articles match your search.
                </p>
              )}
            </div>
          </nav>
        </aside>
        </div>
      </div>
      <PremiumFooter />
    </div>
  );
}
