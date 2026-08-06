/**
 * Dynamic Sitemap — Next.js App Router auto-generates /sitemap.xml
 *
 * This replaces the static /public/sitemap.xml. Next.js automatically
 * serves this at /sitemap.xml when this file exists in src/app/.
 *
 * Benefits over static sitemap:
 * - Blog posts are sourced from blog-data.ts — always up-to-date
 * - Tool routes are defined once — no manual sync needed
 * - lastmod uses current date for tool pages
 * - Add new routes here and they appear immediately
 */

import type { MetadataRoute } from 'next';
import { BLOG_POSTS } from '@/lib/blog-data';

const BASE_URL = 'https://qrendless.pro';

// Tool routes with high priority (the 6 QR tools)
const TOOL_ROUTES = [
  { path: '/qr-generator', priority: 0.9 as const },
  { path: '/bulk-qr', priority: 0.9 as const },
  { path: '/qr-customize', priority: 0.9 as const },
  { path: '/qr-scanner', priority: 0.9 as const },
  { path: '/qr-enhancer', priority: 0.9 as const },
  { path: '/qr-decoder', priority: 0.9 as const },
];

// Static utility pages with lower priority
const UTILITY_ROUTES = [
  { path: '/about', priority: 0.5 as const },
  { path: '/contact', priority: 0.5 as const },
  { path: '/privacy', priority: 0.4 as const },
  { path: '/terms', priority: 0.4 as const },
  { path: '/disclaimer', priority: 0.4 as const },
  { path: '/cookies', priority: 0.4 as const },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const today = new Date().toISOString().split('T')[0];

  // Home page — highest priority
  const entries: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
  ];

  // Tool routes
  for (const tool of TOOL_ROUTES) {
    entries.push({
      url: `${BASE_URL}${tool.path}`,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: tool.priority,
    });
  }

  // Blog index
  entries.push({
    url: `${BASE_URL}/blog`,
    lastModified: today,
    changeFrequency: 'daily',
    priority: 0.8,
  });

  // Blog posts — sourced from blog-data.ts so they're always current
  for (const post of BLOG_POSTS) {
    entries.push({
      url: `${BASE_URL}/blog/${post.slug}`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.7,
    });
  }

  // Utility pages
  for (const util of UTILITY_ROUTES) {
    entries.push({
      url: `${BASE_URL}${util.path}`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: util.priority,
    });
  }

  return entries;
}
