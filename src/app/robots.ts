/**
 * Dynamic robots.txt — Next.js App Router auto-generates /robots.txt
 *
 * AI BOT POLICY (verified against 2026 Cloudflare AI Crawl Control docs +
 * ai.robots.txt project):
 *   - ALLOW retrieval/search bots → site gets cited in ChatGPT/Claude/Perplexity/
 *     Gemini/Siri/Copilot/Meta AI answers (high-intent tool-query traffic)
 *   - BLOCK training-only bots → protects original content from model training
 *
 * ⚠️  CLOUDFLARE DASHBOARD OVERRIDE:
 *   Cloudflare's managed AI Crawl Control may override this file at the network
 *   level. After deploy, verify at https://qrendless.pro/robots.txt and in
 *   Cloudflare Dashboard → Zone → Security → Bots → AI Crawl Control.
 *   Flip the same Allow/Block choices there if the managed block persists.
 */

import type { MetadataRoute } from 'next';

// Required for static export (output: 'export') — evaluated at build time only
export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // ─── Default: allow all, block internal paths ───
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },

      // ═══════════════════════════════════════════════════════════════════════
      // 🟢 AI RETRIEVAL/SEARCH BOTS — ALLOW (makes site recommendable)
      // These fetch pages LIVE when a user asks an AI "best free QR code
      // generator" — allowing them = QREndlessPro gets cited with a link.
      // ═══════════════════════════════════════════════════════════════════════

      // ─── OpenAI / ChatGPT ───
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
        userAgent: 'ChatGPT-User',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },

      // ─── Anthropic / Claude ───
      {
        userAgent: 'ClaudeBot',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'Claude-User',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'Claude-SearchBot',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },

      // ─── Perplexity ───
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

      // ─── Google AI (retrieval/grounding) ───
      // NOTE: Google-Extended is now BLOCKED (see below) — Gemini follows
      // Googlebot (allowed via * default), so blocking Google-Extended does
      // NOT remove you from Gemini answers anymore.
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'Google-Agent',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'Google-NotebookLM',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },

      // ─── Google AdSense crawlers (explicit allow — AdSense best practice) ───
      // Mediapartners-Google: AdSense content crawler (determines ad relevance)
      // AdsBot-Google: AdWords/AdSense ad quality checker
      {
        userAgent: 'Mediapartners-Google',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'AdsBot-Google',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'AdsBot-Google-Mobile',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },

      // ─── Microsoft / Copilot ───
      {
        userAgent: 'Bingbot',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },

      // ─── Apple (Siri + Apple Intelligence + Spotlight) ───
      // ⚠️  NEVER block the main Applebot — it powers Siri/Spotlight.
      //    Only Applebot-Extended (training) is blocked below.
      {
        userAgent: 'Applebot',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },

      // ─── Meta AI (Facebook/Instagram/WhatsApp) ───
      {
        userAgent: 'meta-externalagent',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'Meta-ExternalFetcher',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },

      // ─── Other AI search engines ───
      {
        userAgent: 'YouBot',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'MistralAI-User',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'MistralBot',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'DuckAssistBot',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
      {
        userAgent: 'Bravebot',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },

      // ═══════════════════════════════════════════════════════════════════════
      // 🔴 AI TRAINING-ONLY BOTS — BLOCK (protect content from model training)
      // These collect content to TEACH models — no user-facing citation.
      // ═══════════════════════════════════════════════════════════════════════
      {
        userAgent: 'CCBot',
        disallow: '/',
      },
      {
        userAgent: 'Google-Extended',
        disallow: '/',
      },
      {
        userAgent: 'Applebot-Extended',
        disallow: '/',
      },
      {
        userAgent: 'Amazonbot',
        disallow: '/',
      },
      {
        userAgent: 'Bytespider',
        disallow: '/',
      },
      {
        userAgent: 'Webzio-Extended',
        disallow: '/',
      },
      {
        userAgent: 'PanguBot',
        disallow: '/',
      },
      {
        userAgent: 'ImagesiftBot',
        disallow: '/',
      },
      {
        userAgent: 'Diffbot',
        disallow: '/',
      },
      {
        userAgent: 'Omgilibot',
        disallow: '/',
      },
      {
        userAgent: 'Omgili',
        disallow: '/',
      },
      {
        userAgent: 'Timpibot',
        disallow: '/',
      },
      {
        userAgent: 'VelenPublicWebCrawler',
        disallow: '/',
      },
      {
        userAgent: 'iaskspider',
        disallow: '/',
      },
      {
        userAgent: 'CloudflareBrowserRenderingCrawler',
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
