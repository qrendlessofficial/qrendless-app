/**
 * Cloudflare Pages Function — Domain Redirect Middleware
 *
 * This runs at the Cloudflare edge (as a Worker) BEFORE static files are served.
 * It redirects any non-canonical domain (www, pages.dev, etc.) to qrendless.pro.
 *
 * This is the ONLY reliable way to redirect pages.dev → qrendless.pro
 * because:
 * - Next.js middleware doesn't work with static export (output: 'export')
 * - _redirects file only supports path-to-path, not domain-to-domain
 * - Page Rules / Bulk Redirects only work on the qrendless.pro zone
 *
 * Placed in /functions/ directory so Cloudflare Pages deploys it as a Worker.
 */

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);

  if (url.hostname === 'qrendless.pro') {
    return context.next();
  }

  const canonicalUrl = new URL(url.pathname + url.search, 'https://qrendless.pro');
  return Response.redirect(canonicalUrl.toString(), 301);
}
