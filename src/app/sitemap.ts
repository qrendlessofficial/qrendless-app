/**
 * Dynamic Sitemap — Next.js App Router auto-generates /sitemap.xml
 *
 * Everything is AUTO-DISCOVERED from shared configs:
 * - Tool routes → from route-config.ts (add new tool there → appears here)
 * - Blog posts → from blog-data.ts (add new post there → appears here)
 * - Utility pages → from route-config.ts
 *
 * No manual XML editing needed. Ever.
 */

import type { MetadataRoute } from 'next';
import { BLOG_POSTS } from '@/lib/blog-data';
import { BASE_URL, TOOL_ROUTES } from '@/lib/route-config';
import { CATEGORY_SEO_DATA } from '@/lib/category-seo-config';

// Required for static export (output: 'export') — evaluated at build time only
export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const today = new Date().toISOString().split('T')[0];

  // Home page — highest priority (trailing slash for consistency with canonical)
  const entries: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/`,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
  ];

  // Tool routes — AUTO from route-config.ts
  for (const tool of TOOL_ROUTES) {
    entries.push({
      url: `${BASE_URL}${tool.path}`,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: tool.priority as 0.9,
    });
  }

  // Blog index
  entries.push({
    url: `${BASE_URL}/blog/`,
    lastModified: today,
    changeFrequency: 'daily',
    priority: 0.8,
  });

  // Blog posts — AUTO from blog-data.ts
  for (const post of BLOG_POSTS) {
    entries.push({
      url: `${BASE_URL}/blog/${post.slug}/`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.7,
    });
  }

  // QR Generator category routes — AUTO from category-seo-config.ts
  // Phase 1 pilot: payment, wifi, business (3 URLs)
  // Phase 3 will extend to all 38 categories × 3 tools (114 URLs)
  for (const cat of CATEGORY_SEO_DATA) {
    entries.push({
      url: `${BASE_URL}/qr-generator/${cat.slug}/`,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: 0.8,
    });
  }

  // NOTE: Utility/legal pages (about, contact, privacy, terms, disclaimer,
  // cookies, sitemap-page) are excluded from sitemap.xml because they are
  // set to noindex — including noindex URLs in sitemap.xml sends conflicting
  // signals to Google. Users discover them via footer links instead.

  return entries;
}
