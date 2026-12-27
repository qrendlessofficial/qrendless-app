/**
 * functions/[[path]].ts — catch-all Pages Function
 * ─────────────────────────────────────────────────────────────────────────────
 * SINGLE RESPONSIBILITY: make the Next.js 16 segment-cache "inlined segments"
 * fetch work on static hosting.
 *
 * WHY THIS EXISTS (PERF FIX 2026-12-10 — "site is very lag"):
 *   Next.js 16's client router (segment cache, always-on) has two fetch
 *   flavors in output:"export" mode:
 *     1. Segment files:  GET <route>/__next._tree.txt?_rsc=<hash>  — static
 *        files shipped in out/ (kept by scripts/prune-export.js).
 *     2. Inlined segments: GET <route>/?_rsc=<hash> — the router expects the
 *        route's flight payload (<route>/index.txt) for this URL, but a
 *        static file server can only ever return <route>/index.html here.
 *        Without this function the router receives HTML instead of flight
 *        data, the prefetch entries get rejected/retried every 10 s, and
 *        navigations degrade to full-page (MPA) reloads — the "very lag /
 *        very delay to open any tool" regression reported after the
 *        Dec 9 deploy.
 *
 *   This function rewrites ONLY that exact request shape — same-origin GET,
 *   query contains _rsc, path is a directory route — to its index.txt
 *   payload. Everything else passes straight through to the static asset
 *   layer via ctx.next() (headers, _redirects, security headers all apply
 *   unchanged).
 *
 * ROUTING CONTRACT (must stay in sync with public/_routes.json):
 *   public/_routes.json keeps include ["/*"] — the last-known-good deploy
 *   config — so HTML page requests reach this function. /_next/*, /sw.js,
 *   /images/*, /js/*, /fonts/* etc. are EXCLUDED there and never enter
 *   Functions dispatch (served directly as static assets, zero overhead).
 *   functions/api/* takes precedence over this dynamic catch-all for
 *   /api/* routes (static segments always win over [[path]]).
 *
 * SECURITY: no redirects, no header synthesis, no body rewriting — the
 * response always comes from the ASSETS store, so the Cloudflare Pages
 * _headers file (CSP, HSTS, nosniff, frame options) applies exactly as it
 * does for direct static serving. Only GET is rewritten; every other
 * method (HEAD, POST, …) is untouched.
 */

interface PagesEnv {
  /** Cloudflare Pages built-in binding for the static asset store. */
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

type Ctx = {
  request: Request;
  env: PagesEnv;
  /** Continues the Pages request pipeline (static assets + _headers). */
  next: (input?: Request | string) => Promise<Response>;
};

function rewriteRscUrl(url: URL): string | null {
  // Only directory routes carry an index.txt payload. Page URLs always end
  // with "/" in this project (trailingSlash: true). Anything else (real
  // files, /api/*, external) is not touched.
  if (!url.searchParams.has('_rsc')) return null;
  const pathname = url.pathname;
  if (!pathname.endsWith('/')) return null;
  // Defense in depth: never touch API routes (they are specific functions
  // anyway) and never rewrite anything inside the asset namespace.
  if (pathname.startsWith('/api/') || pathname.startsWith('/_next/')) return null;
  // Strip the query: the ASSETS store is keyed by path; the _rsc cache
  // buster is meaningless for a static file lookup.
  return pathname + 'index.txt';
}

/** GET handler — the only method that needs the inlined-segments rewrite. */
export async function onRequestGet(ctx: Ctx): Promise<Response> {
  try {
    const url = new URL(ctx.request.url);
    const assetPath = rewriteRscUrl(url);
    if (assetPath) {
      const assetUrl = new URL(assetPath, url.origin);
      const assetRequest = new Request(assetUrl.toString(), {
        method: 'GET',
        headers: ctx.request.headers,
      });
      const assetResponse = await ctx.env.ASSETS.fetch(assetRequest);
      // A miss (404) can only happen for a URL that has no static page —
      // the same request would have 404'd in the asset layer too. Return it
      // as-is so the router's failure handling behaves exactly like before.
      return assetResponse;
    }
  } catch {
    // Never let a rewrite hiccup break the request — fall through to the
    // normal pipeline.
  }
  return ctx.next();
}

/** Non-GET methods (HEAD/POST/PUT/DELETE/…) — untouched passthrough. */
export async function onRequest(ctx: Ctx): Promise<Response> {
  return ctx.next();
}
