/**
 * Dynamic robots.txt — Next.js App Router auto-generates /robots.txt
 *
 * Replaces the static /public/robots.txt. Next.js serves this at /robots.txt
 * automatically when this file exists in src/app/.
 *
 * Allows all crawlers, blocks internal paths, and links to the dynamic sitemap.
 */

import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      // Social media crawlers — full access for link previews
      {
        userAgent: 'Twitterbot',
        allow: '/',
      },
      {
        userAgent: 'facebookexternalhit',
        allow: '/',
      },
      {
        userAgent: 'LinkedInBot',
        allow: '/',
      },
    ],
    sitemap: 'https://qrendless.pro/sitemap.xml',
  };
}
