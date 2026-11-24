/**
 * Dynamic robots.txt — Next.js App Router auto-generates /robots.txt
 *
 * AI BOT POLICY (verified against 2026 Cloudflare AI Crawl Control docs +
 * ai.robots.txt project):
 *   - ALLOW retrieval/search bots → site gets cited in ChatGPT/Claude/Perplexity/
 *     Gemini/Siri/Copilot/Meta AI answers (high-intent tool-query traffic)
 *   - BLOCK training-only bots → protects original content from model training
 *
 * ⚠️  SECURITY: /admin/ is intentionally NOT listed in this file. A robots.txt
 *   Disallow is a PUBLIC advertisement of a hidden path — every human, bot and
 *   AI reading this file would learn the admin dashboard URL. Malicious bots
 *   ignore robots.txt anyway, so the line gave zero protection while leaking
 *   the path. Invisibility is instead enforced by:
 *     - X-Robots-Tag: noindex, nofollow, noarchive on /admin/* (public/_headers,
 *       applied at the CDN edge — cannot be stripped by page tampering)
 *     - <meta name="robots" content="noindex"> in the dashboard HTML
 *     - Bearer-token auth on every admin API (no data without the key)
 *     - 404-grade obscurity: nothing on the site links to /admin/*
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
        disallow: ['/api/'],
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
        disallow: ['/api/'],
      },
      {
        userAgent: 'OAI-SearchBot',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'ChatGPT-User',
        allow: '/',
        disallow: ['/api/'],
      },

      // ─── Anthropic / Claude ───
      {
        userAgent: 'ClaudeBot',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'Claude-User',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'Claude-SearchBot',
        allow: '/',
        disallow: ['/api/'],
      },

      // ─── Perplexity ───
      {
        userAgent: 'PerplexityBot',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'Perplexity-User',
        allow: '/',
        disallow: ['/api/'],
      },

      // ─── Google AI (retrieval/grounding) ───
      // NOTE: Google-Extended is now BLOCKED (see below) — Gemini follows
      // Googlebot (allowed via * default), so blocking Google-Extended does
      // NOT remove you from Gemini answers anymore.
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'Google-Agent',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'Google-NotebookLM',
        allow: '/',
        disallow: ['/api/'],
      },

      // ─── Google AdSense crawlers (explicit allow — AdSense best practice) ───
      // Mediapartners-Google: AdSense content crawler (determines ad relevance)
      // AdsBot-Google: AdWords/AdSense ad quality checker
      {
        userAgent: 'Mediapartners-Google',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'AdsBot-Google',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'AdsBot-Google-Mobile',
        allow: '/',
        disallow: ['/api/'],
      },

      // ─── Microsoft / Copilot ───
      {
        userAgent: 'Bingbot',
        allow: '/',
        disallow: ['/api/'],
      },

      // ─── Apple (Siri + Apple Intelligence + Spotlight) ───
      // ⚠️  NEVER block the main Applebot — it powers Siri/Spotlight.
      //    Only Applebot-Extended (training) is blocked below.
      {
        userAgent: 'Applebot',
        allow: '/',
        disallow: ['/api/'],
      },

      // ─── Meta AI (Facebook/Instagram/WhatsApp) ───
      {
        userAgent: 'meta-externalagent',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'Meta-ExternalFetcher',
        allow: '/',
        disallow: ['/api/'],
      },

      // ─── Other AI search engines ───
      {
        userAgent: 'YouBot',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'MistralAI-User',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'MistralBot',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'DuckAssistBot',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'Bravebot',
        allow: '/',
        disallow: ['/api/'],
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
