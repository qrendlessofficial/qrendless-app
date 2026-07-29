/**
 * QREndlessPro — Dynamic Sitemap Generator
 * ─────────────────────────────────────────────────────────────────────────────
 * Uses the Next.js Metadata API to auto-generate /sitemap.xml at build time.
 * Every tool page is included so Google can discover and index all pages.
 *
 * To add a new tool: simply add an entry to the `tools` array below.
 * Next.js will regenerate the sitemap automatically on the next build.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { MetadataRoute } from 'next';
import { BLOG_POSTS } from '@/lib/blog-data';

const BASE_URL = 'https://qrendless.pro';

// Tool pages — each gets its own sitemap entry with priority 0.8
// The homepage gets priority 1.0 by default
const tools: { path: string; changefreq: 'weekly' | 'monthly'; priority: number }[] = [
  { path: '/qr-generator', changefreq: 'weekly', priority: 0.8 },
  { path: '/qr-scanner', changefreq: 'weekly', priority: 0.8 },
  { path: '/qr-enhancer', changefreq: 'weekly', priority: 0.8 },
  { path: '/qr-decoder', changefreq: 'weekly', priority: 0.8 },
  { path: '/qr-customize', changefreq: 'weekly', priority: 0.8 },
  { path: '/bulk-qr', changefreq: 'weekly', priority: 0.8 },
  { path: '/qr-restyle', changefreq: 'weekly', priority: 0.8 },
  { path: '/qr-template-generator', changefreq: 'weekly', priority: 0.8 },
  { path: '/qr-encrypt', changefreq: 'weekly', priority: 0.8 },
];

// Legal pages — required for AdSense approval, each gets priority 0.5
const legalPages: { path: string; changefreq: 'monthly'; priority: number }[] = [
  { path: '/privacy', changefreq: 'monthly', priority: 0.5 },
  { path: '/terms', changefreq: 'monthly', priority: 0.5 },
  { path: '/about', changefreq: 'monthly', priority: 0.5 },
  { path: '/contact', changefreq: 'monthly', priority: 0.5 },
  { path: '/disclaimer', changefreq: 'monthly', priority: 0.5 },
  { path: '/dmca', changefreq: 'monthly', priority: 0.5 },
  { path: '/cookies', changefreq: 'monthly', priority: 0.5 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  // Homepage entry — highest priority
  const homepage: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
  ];

  // Tool page entries
  const toolPages: MetadataRoute.Sitemap = tools.map((tool) => ({
    url: `${BASE_URL}${tool.path}`,
    lastModified: now,
    changeFrequency: tool.changefreq,
    priority: tool.priority,
  }));

  // Blog page entries
  const blogPages: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/blog`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    ...BLOG_POSTS.map((post) => ({
      url: `${BASE_URL}/blog/${post.slug}`,
      lastModified: post.publishedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ];

  // Legal page entries
  const legalPageEntries: MetadataRoute.Sitemap = legalPages.map((legal) => ({
    url: `${BASE_URL}${legal.path}`,
    lastModified: now,
    changeFrequency: legal.changefreq,
    priority: legal.priority,
  }));

  return [...homepage, ...toolPages, ...legalPageEntries, ...blogPages];
}
