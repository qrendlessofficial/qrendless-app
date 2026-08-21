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
import { CATEGORY_SEO_DATA } from '@/lib/category-seo-config';
import { getAllTypeSlugs } from '@/lib/type-seo-config';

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
  // All 38 real categories (ids 1-38) get their own indexable URL
  // These target "{category} QR code generator" keywords
  for (const cat of CATEGORY_SEO_DATA) {
    entries.push({
      url: `${BASE_URL}/qr-generator/${cat.slug}/`,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: 0.8,
    });
  }

  // QR Generator TYPE routes — AUTO from type-seo-config.ts
  // All 1,320+ unique QR types get their own indexable URL
  // These target long-tail keywords like "WhatsApp QR code generator",
  // "UPI payment QR code", "WiFi QR code generator", etc.
  // This multiplies SEO surface from 39 URLs to 1,359+ URLs.
  for (const { category, type } of getAllTypeSlugs()) {
    entries.push({
      url: `${BASE_URL}/qr-generator/${category}/${type}/`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.6,
    });
  }

  // QR Customize category routes — AUTO from category-seo-config.ts
  // All 38 categories get their own indexable Customize URL
  // These target "custom {category} QR code" + "branded {category} QR code"
  // keywords. SEO multiplies the Customize tool from 1 URL to 39 URLs.
  for (const cat of CATEGORY_SEO_DATA) {
    entries.push({
      url: `${BASE_URL}/qr-customize/${cat.slug}/`,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: 0.7,
    });
  }

  // QR Customize TYPE routes — AUTO from type-seo-config.ts
  // All 1,320 unique QR types get their own indexable Customize URL
  // These target "custom {type} QR code" + "branded {type} QR code" keywords.
  for (const { category, type } of getAllTypeSlugs()) {
    entries.push({
      url: `${BASE_URL}/qr-customize/${category}/${type}/`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.5,
    });
  }

  // Bulk QR category routes — AUTO from category-seo-config.ts
  // All 38 categories get their own indexable Bulk QR URL
  // These target "bulk {category} QR code" + "batch {category} QR code"
  // keywords. SEO multiplies the Bulk QR tool from 1 URL to 39 URLs.
  for (const cat of CATEGORY_SEO_DATA) {
    entries.push({
      url: `${BASE_URL}/bulk-qr/${cat.slug}/`,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: 0.7,
    });
  }

  // Bulk QR TYPE routes — AUTO from type-seo-config.ts
  // All 1,320 unique QR types get their own indexable Bulk QR URL
  // These target "bulk {type} QR code" + "batch {type} QR code" keywords.
  for (const { category, type } of getAllTypeSlugs()) {
    entries.push({
      url: `${BASE_URL}/bulk-qr/${category}/${type}/`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.5,
    });
  }

  // Utility/legal pages — included for AdSense policy compliance.
  // Although these pages are noindex, Google still needs to discover them
  // via sitemap.xml to verify policy pages exist for AdSense approval.
  // The noindex directive prevents them from appearing in search results,
  // but inclusion in sitemap.xml helps Google find and validate them.
  for (const route of UTILITY_ROUTES) {
    entries.push({
      url: `${BASE_URL}${route.path}`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: route.priority as 0.4,
    });
  }

  return entries;
}
