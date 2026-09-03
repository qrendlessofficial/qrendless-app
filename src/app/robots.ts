/**
 * Dynamic robots.txt — Next.js App Router auto-generates /robots.txt
 *
 * Replaces the static /public/robots.txt. Next.js serves this at /robots.txt
 * automatically when this file exists in src/app/.
 *
 * Allows all crawlers, blocks internal paths, and links to the dynamic sitemap.
 */

import type { MetadataRoute } from 'next';

// Required for static export (output: 'export') — evaluated at build time only
export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      // ─── AI RETRIEVAL/SEARCH BOTS — ALLOW (makes site recommendable) ───
      // These bots fetch pages LIVE when a user asks ChatGPT/Perplexity/Claude
      // "best free QR code generator" — allowing them means QREndlessPro can be
      // cited with a link in AI answers. Blocking = competitors win.
      {
        userAgent: 'GPTBot',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'OAI-SearchBot',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'ClaudeBot',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'Claude-Web',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'PerplexityBot',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'Perplexity-User',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'Google-Extended',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      // ─── AI TRAINING-ONLY BOTS — BLOCK (protect content from model training) ───
      // These collect content to TEACH models — no user-facing citation benefit.
      // Blocking them protects original text/images from "becoming" part of a model.
      {
        userAgent: 'CCBot',
        disallow: '/',
      },
      {
        userAgent: 'Bytespider',
        disallow: '/',
      },
      {
        userAgent: 'Amazonbot',
        disallow: '/',
      },
      {
        userAgent: 'Applebot-Extended',
        disallow: '/',
      },
      {
        userAgent: 'meta-externalagent',
        disallow: '/',
      },
      // ─── Social media crawlers — full access for link previews ───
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
