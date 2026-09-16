'use client';

/**
 * QREndless — Blog Page Component
 * ─────────────────────────────────────────────────────────────────────────────
 * Displays a grid of blog articles with category filtering and cover images.
 * Renders within the main SPA shell via the /blog route.
 */

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { BLOG_POSTS, BLOG_CATEGORIES } from '@/lib/blog-data';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Clock, Calendar, Tag } from 'lucide-react';
import PremiumFooter from '@/components/shared/PremiumFooter';
import dynamic from 'next/dynamic';
const AdSenseFooter = dynamic(() => import('@/components/qr/AdSenseFooter'));

export default function BlogPage() {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const filteredPosts = activeCategory
    ? BLOG_POSTS.filter((p) => p.category === activeCategory)
    : BLOG_POSTS;

  return (
    <div className="min-h-dvh bg-background">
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
        <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to shadow-lg shadow-primary/20 -mx-4 sm:mx-0 mb-8 sm:mb-10">
          <div className="px-4 sm:px-8 py-8 sm:py-12 text-center">
            <h1 className="text-white font-extrabold text-2xl sm:text-3xl lg:text-4xl tracking-tight mb-2">
              Blog & Resources
            </h1>
            <p className="text-white/90 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
              Guides, tutorials, and best practices for QR codes — from fundamentals to advanced security and design techniques.
            </p>
          </div>
        </div>

        {/* Category filters */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8 sm:mb-10">
          <button
            onClick={() => setActiveCategory(null)}
            className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all min-h-[36px] border ${
              activeCategory === null
                ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                : 'bg-card text-muted-foreground hover:text-foreground hover:bg-muted border-border/50'
            }`}
          >
            All Posts
          </button>
          {BLOG_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat === activeCategory ? null : cat)}
              className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all min-h-[36px] border ${
                activeCategory === cat
                  ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                  : 'bg-card text-muted-foreground hover:text-foreground hover:bg-muted border-border/50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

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
            <p className="text-sm">No articles found in this category.</p>
          </div>
        )}
      </div>
      <AdSenseFooter />
      <PremiumFooter />
    </div>
  );
}
