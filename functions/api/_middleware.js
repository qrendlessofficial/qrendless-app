/**
 * Cloudflare Pages Function — API CORS Enforcer (functions/api/_middleware.js)
 * ─────────────────────────────────────────────────────────────────────────────
 * Runs BEFORE any /api/* endpoint (contact.ts, qr.ts, reply.ts, site-reviews.ts,
 * qr/share.ts, qr/share/[id].ts).
 *
 * PURPOSE: Override Cloudflare Pages' platform-default
 * 'Access-Control-Allow-Origin: *' (which allows ANY cross-origin site to call
 * our API endpoints) with 'https://qrendless.pro' (same-origin only).
 *
 * This is a BELT-AND-SUSPENDERS layer on top of:
 *   - Each endpoint's own Origin check (contact.ts L98, reply.ts L50,
 *     site-reviews.ts L163, qr/share.ts L25 all reject cross-origin POST)
 *   - qr.ts's own CORS_HEADERS (now 'https://qrendless.pro', was '*')
 *
 * The middleware ensures that EVEN IF an endpoint forgets to set ACAO or
 * forgets an Origin check, the response still carries same-origin-only ACAO.
 *
 * ZERO HARM: same-origin requests (qrendless.pro → qrendless.pro/api/*) are
 * not subject to CORS checks, so this does not affect the site's own frontend.
 * Cross-origin requests are blocked at the browser level (ACAO mismatch)
 * before reaching the endpoint logic.
 *
 * NOT an OPTIONS (preflight) interceptor — endpoints handle their own OPTIONS
 * (qr.ts returns 204; others return 405). This middleware only overrides the
 * ACAO header on whatever response the endpoint (or 405 default) returns.
 */

export async function onRequest(context) {
  const response = await context.next();

  // Override Access-Control-Allow-Origin to same-origin only.
  // Cloudflare Pages defaults this to '*' for Function responses that don't
  // set it explicitly. We force 'https://qrendless.pro' so cross-origin sites
  // cannot read API responses (browser CORS check fails for other origins).
  const headers = new Headers(response.headers);
  headers.set('Access-Control-Allow-Origin', 'https://qrendless.pro');

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
