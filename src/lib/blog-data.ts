/**
 * Blog Data — SERVER-SIDE COMBINING MODULE (audit H-3 refactor).
 * ─────────────────────────────────────────────────────────────────────────────
 * Public API is UNCHANGED for server consumers (sitemap.ts, sitemap-page,
 * blog/[slug]/page.tsx): BLOG_POSTS (full posts incl. content), getBlogPost,
 * BLOG_CATEGORIES, QR_CATEGORIES, BARCODE_CATEGORIES.
 *
 * PHYSICAL LAYOUT (performance refactor, 2025-10-25):
 *   ./blog-data-meta.ts     → metadata only (CLIENT-SAFE, ~41 KB)
 *   ./blog-post-content.ts  → full HTML content (~1 MB, SERVER-ONLY)
 *   this module             → combines both for server consumers.
 *
 * Client components must import '@/lib/blog-data-meta' instead of this file:
 * importing the full array here used to ship ~233 KB gz of article HTML to
 * the browser on /blog and every /blog/[slug] page just to render one post.
 */

import { BLOG_POST_CONTENT } from './blog-post-content';
import {
  BLOG_POSTS_META,
  type BlogPostMeta,
} from './blog-data-meta';

export type BlogPost = BlogPostMeta & { content: string };

export const BLOG_POSTS: BlogPost[] = BLOG_POSTS_META.map((m) => ({
  ...m,
  content: BLOG_POST_CONTENT[m.slug] ?? '',
}));

// Re-exported for backward compatibility with existing importers.
export {
  BLOG_CATEGORIES,
  QR_CATEGORIES,
  BARCODE_CATEGORIES,
} from './blog-data-meta';

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
