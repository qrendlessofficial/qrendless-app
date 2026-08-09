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
import { BASE_URL, TOOL_ROUTES, UTILITY_ROUTES } from '@/lib/route-config';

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

  // Utility pages — AUTO from route-config.ts
  for (const util of UTILITY_ROUTES) {
    entries.push({
      url: `${BASE_URL}${util.path}`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: util.priority as 0.5,
    });
  }

  return entries;
}
