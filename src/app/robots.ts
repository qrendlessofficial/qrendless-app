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
        disallow: ['/api/', '/admin/'],
      },

      // ═══════════════════════════════════════════════════════════════════════
      // 🟢 AI RETRIEVAL/SEARCH BOTS — ALLOW (makes site recommendable)
      // These fetch pages LIVE when a user asks an AI "best free QR code
      // generator" — allowing them = QREndless gets cited with a link.
      // ═══════════════════════════════════════════════════════════════════════

      // ─── OpenAI / ChatGPT ───
      {
        userAgent: 'GPTBot',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: 'OAI-SearchBot',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: 'ChatGPT-User',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },

      // ─── Anthropic / Claude ───
      {
        userAgent: 'ClaudeBot',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: 'Claude-User',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: 'Claude-SearchBot',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },

      // ─── Perplexity ───
      {
        userAgent: 'PerplexityBot',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: 'Perplexity-User',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },

      // ─── Google AI (retrieval/grounding) ───
      // NOTE: Google-Extended is now BLOCKED (see below) — Gemini follows
      // Googlebot (allowed via * default), so blocking Google-Extended does
      // NOT remove you from Gemini answers anymore.
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: 'Google-Agent',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: 'Google-NotebookLM',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },

      // ─── Google AdSense crawlers (explicit allow — AdSense best practice) ───
      // Mediapartners-Google: AdSense content crawler (determines ad relevance)
      // AdsBot-Google: AdWords/AdSense ad quality checker
      {
        userAgent: 'Mediapartners-Google',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: 'AdsBot-Google',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: 'AdsBot-Google-Mobile',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },

      // ─── Microsoft / Copilot ───
      {
        userAgent: 'Bingbot',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },

      // ─── Apple (Siri + Apple Intelligence + Spotlight) ───
      // ⚠️  NEVER block the main Applebot — it powers Siri/Spotlight.
      //    Only Applebot-Extended (training) is blocked below.
      {
        userAgent: 'Applebot',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },

      // ─── Meta AI (Facebook/Instagram/WhatsApp) ───
      {
        userAgent: 'meta-externalagent',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: 'Meta-ExternalFetcher',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },

      // ─── Other AI search engines ───
      {
        userAgent: 'YouBot',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: 'MistralAI-User',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: 'MistralBot',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: 'DuckAssistBot',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: 'Bravebot',
        allow: '/',
        disallow: ['/api/', '/admin/'],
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
