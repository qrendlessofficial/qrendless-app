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
// 2026-12 expansion: Calculator / Generator / Image / PDF category posts.
// These are SERVER-ONLY content modules (same contract as blog-post-content).
import { CALCULATOR_POSTS_CONTENT } from './blog-posts-extra/calculator-posts';
import { GENERATOR_POSTS_CONTENT } from './blog-posts-extra/generator-posts';
import { IMAGE_POSTS_CONTENT } from './blog-posts-extra/image-posts';
import { PDF_POSTS_CONTENT } from './blog-posts-extra/pdf-posts';
import {
  BLOG_POSTS_META,
  type BlogPostMeta,
} from './blog-data-meta';

export type BlogPost = BlogPostMeta & { content: string };

// Combined content map — original QR/Barcode corpus plus the new category
// modules. Lookup order is irrelevant: slugs are unique across all modules.
const ALL_POST_CONTENT: Record<string, string> = {
  ...BLOG_POST_CONTENT,
  ...CALCULATOR_POSTS_CONTENT,
  ...GENERATOR_POSTS_CONTENT,
  ...IMAGE_POSTS_CONTENT,
  ...PDF_POSTS_CONTENT,
};

export const BLOG_POSTS: BlogPost[] = BLOG_POSTS_META.map((m) => ({
  ...m,
  content: ALL_POST_CONTENT[m.slug] ?? '',
}));

// Re-exported for backward compatibility with existing importers.
export {
  BLOG_CATEGORIES,
  QR_CATEGORIES,
  BARCODE_CATEGORIES,
  CALCULATOR_CATEGORIES,
  GENERATOR_CATEGORIES,
  IMAGE_CATEGORIES,
  PDF_CATEGORIES,
} from './blog-data-meta';

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
