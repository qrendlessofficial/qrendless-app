/**
 * Cloudflare Pages Function — Geo Cookie Setter (root-level middleware)
 * ─────────────────────────────────────────────────────────────────────────────
 * Runs at the Cloudflare edge BEFORE any HTML is served to the browser.
 * Sets the `qrendless-country` cookie (2-letter country code, e.g. "IN", "US")
 * from `request.cf.country` (Cloudflare's free geo data) so the client-side
 * GA consent script can grant consent SYNCHRONOUSLY before gtag.js loads.
 *
 * This eliminates the GA4 tracking race condition where the first page_view
 * of first-time visitors fired with consent=denied (because the async
 * /cdn-cgi/trace fetch hadn't returned yet) → GA4 dropped ~94% of visitors.
 *
 * Architecture note: This project uses `output: 'export'` (static export),
 * so Next.js middleware CANNOT be used (it requires server runtime).
 * Cloudflare Pages Functions are the correct mechanism — they run at the
 * edge without a Node server, alongside the static assets.
 *
 * Cookie spec:
 *   - 30-day TTL (matches Cloudflare's geo data refresh cycle)
 *   - SameSite=Lax (allows top-level navigations, blocks cross-site sends)
 *   - Secure (HTTPS only — Cloudflare enforces this)
 *   - NOT HttpOnly (ga-consent-default.js needs to read it client-side)
 *   - Path=/ (applies to all routes)
 *
 * Privacy:
 *   The cookie contains only a 2-letter country code (no PII). It's not
 *   a tracking cookie — it's a region indicator that tells the consent
 *   script which legal regime applies. Even if blocked, the site fails
 *   closed (GDPR-default = banner shown).
 */

// EU/EEA/UK/CH — regions where GDPR/ePrivacy requires explicit consent.
// NOTE: The cookie is always client-readable (NOT HttpOnly) because
// `ga-consent-default.js` and `CookieConsentProvider` need to read it
// synchronously in the browser to decide consent. The GDPR country list
// itself is duplicated in those files (cannot share code between Cloudflare
// Pages Functions and client bundles).
//
// We don't need to track isEU here — the client does that. This middleware
// only sets the country code cookie; the consent decision happens client-side.

export async function onRequest(context) {
  const { request, next } = context;

  // ── Extract country code from Cloudflare's request.cf object (preferred)
  // OR fall back to the cf-ipcountry header (set by some Cloudflare configs).
  // Both are populated by Cloudflare at the edge — zero network cost.
  let country = '';
  try {
    country =
      (request.cf && request.cf.country) ||
      request.headers.get('cf-ipcountry') ||
      '';
  } catch {
    country = '';
  }

  // ── No country (local dev, non-Cloudflare hosting, Tor exit, etc.)
  // Pass through — the client-side script will fail-closed (show banner).
  // XX = Cloudflare's "unknown" marker, T1 = "Tor exit node"
  if (!country || country === 'XX' || country === 'T1') {
    return next();
  }

  // ── If the incoming request already has the correct cookie set,
  // skip the Set-Cookie header (saves ~80 bytes per response).
  try {
    const incomingCookie = request.headers.get('cookie') || '';
    const match = incomingCookie.match(/qrendless-country=([A-Z]{2})/);
    if (match && match[1] === country) {
      return next();
    }
  } catch {
    // Cookie parse failed — proceed to set fresh cookie
  }

  // ── Get the response from the next handler (static asset / API route)
  const response = await next();

  // ── Append the Set-Cookie header to the response
  // We use append (not set) so existing Set-Cookie headers (if any) survive.
  const headers = new Headers(response.headers);
  const cookieValue = `qrendless-country=${country}; Path=/; Max-Age=2592000; SameSite=Lax; Secure`;
  headers.append('Set-Cookie', cookieValue);

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
