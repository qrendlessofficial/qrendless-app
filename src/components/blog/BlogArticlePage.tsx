'use client';

/**
 * QREndless — Blog Article Page Component
 * ─────────────────────────────────────────────────────────────────────────────
 * Displays a single blog article with full content, hero image, and in-content images.
 * Renders within the main SPA shell via the /blog/[slug] route.
 *
 * Security: HTML content is sanitized via DOMPurify before rendering
 * with dangerouslySetInnerHTML, stripping all dangerous elements and
 * attributes while preserving safe prose content.
 */

import { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { getBlogPost, BLOG_POSTS } from '@/lib/blog-data';
import { sanitizeHtmlSync } from '@/lib/secure-utils';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Clock, Calendar, Tag, ChevronRight } from 'lucide-react';
import { notFound } from 'next/navigation';

interface BlogArticlePageProps {
  slug: string;
}

export default function BlogArticlePage({ slug }: BlogArticlePageProps) {
  const post = getBlogPost(slug);

  if (!post) {
    notFound();
  }

  const Icon = post.icon;

  // Sanitize HTML content to prevent XSS — strips scripts, event handlers,
  // and dangerous elements while preserving safe prose content.
  const safeContent = useMemo(() => sanitizeHtmlSync(post.content), [post.content]);

  // Get related posts (same category, excluding current)
  const relatedPosts = BLOG_POSTS.filter((p) => p.category === post.category && p.slug !== post.slug).slice(0, 2);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-muted-foreground mb-6" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/blog" className="hover:text-foreground transition-colors">
            Blog
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground font-medium truncate">{post.title}</span>
        </nav>

        {/* Hero image */}
        <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden mb-6 bg-muted/30">
          <Image
            src={post.coverImage}
            alt={post.coverImageAlt}
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
            priority
          />
        </div>

        {/* Article header */}
        <header className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 dark:bg-primary/15">
              <Icon className="h-5 w-5 text-primary dark:text-foreground" />
            </div>
            <div>
              <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-0 bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground">
                <Tag className="h-2.5 w-2.5 mr-1" />
                {post.category}
              </Badge>
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-foreground leading-tight mb-3">
            {post.title}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-4">
            {post.description}
          </p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {post.readTime}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
        </header>

        {/* Divider */}
        <hr className="border-border/50 mb-8" />

        {/* In-content image */}
        <figure className="mb-8">
          <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden bg-muted/30">
            <Image
              src={post.contentImage}
              alt={post.contentImageAlt}
              fill
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
              loading="lazy"
            />
          </div>
          <figcaption className="text-center text-xs text-muted-foreground mt-2 italic">
            {post.contentImageAlt}
          </figcaption>
        </figure>

        {/* Article content — premium blog prose styling */}
        <article
          className="blog-prose max-w-none"
          dangerouslySetInnerHTML={{ __html: safeContent }}
        />

        {/* Divider */}
        <hr className="border-border/50 mt-10 mb-8" />

        {/* Back link */}
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Blog
        </Link>

        {/* Related posts */}
        {relatedPosts.length > 0 && (
          <section className="mt-10">
            <h2 className="text-lg sm:text-xl font-bold text-foreground mb-4">
              Related Articles
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {relatedPosts.map((relPost) => {
                const RelIcon = relPost.icon;
                return (
                  <Link
                    key={relPost.slug}
                    href={`/blog/${relPost.slug}`}
                    className="group block rounded-xl border border-border/50 bg-card hover:bg-accent/5 hover:border-primary/20 transition-all overflow-hidden"
                  >
                    {/* Related post cover image */}
                    <div className="relative w-full aspect-[16/9] overflow-hidden bg-muted/30">
                      <Image
                        src={relPost.coverImage}
                        alt={relPost.coverImageAlt}
                        fill
                        sizes="(max-width: 640px) 100vw, 50vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-4">
                      <div className="flex items-start gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 dark:bg-primary/15 shrink-0">
                          <RelIcon className="h-4 w-4 text-primary dark:text-foreground" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors leading-tight mb-1">
                            {relPost.title}
                          </h3>
                          <p className="text-[11px] text-muted-foreground leading-snug line-clamp-2">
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
    </div>
  );
}
