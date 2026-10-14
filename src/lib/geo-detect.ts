/**
 * Geo-Detection Utility for GDPR Cookie Consent (v2 — race-condition-free)
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * CHANGED (v2): The async `/cdn-cgi/trace` fetch has been DELETED.
 * Geo is now resolved SYNCHRONOUSLY by reading the `qrendless-country`
 * cookie, which is set at the Cloudflare edge by `functions/_middleware.js`
 * BEFORE the HTML reaches the browser. This eliminates the consent race
 * that lost ~94% of GA4 visitors (CF: 500, GA4: 20-30).
 *
 * Fail-closed behavior:
 *   - Cookie missing (Tor, proxy stripping cookies, local dev, non-Cloudflare
 *     hosting) → returns `true` (treat as GDPR) → banner shown → no tracking
 *     without explicit consent. Safe + legal.
 *   - Cookie present + non-GDPR country → returns `false` (auto-accept)
 *   - Cookie present + GDPR country → returns `true` (banner)
 *
 * The legacy `detectIsEU()` async function is kept for backwards compat with
 * `CookieConsentProvider` — but it now resolves synchronously from the cookie
 * (the async wrapper is just API surface). The `getCachedIsEU()` sync
 * function is the preferred way to read geo.
 */

// ─── EU/EEA/UK/CH Country Codes ─────────────────────────────────────────────
// These are the regions where GDPR/ePrivacy requires cookie consent
// before serving personalized ads or setting non-essential tracking cookies.

const GDPR_COUNTRIES = new Set([
  // EU Member States (27)
  'AT', // Austria
  'BE', // Belgium
  'BG', // Bulgaria
  'HR', // Croatia
  'CY', // Cyprus
  'CZ', // Czech Republic
  'DK', // Denmark
  'EE', // Estonia
  'FI', // Finland
  'FR', // France
  'DE', // Germany
  'GR', // Greece
  'HU', // Hungary
  'IE', // Ireland
  'IT', // Italy
  'LV', // Latvia
  'LT', // Lithuania
  'LU', // Luxembourg
  'MT', // Malta
  'NL', // Netherlands
  'PL', // Poland
  'PT', // Portugal
  'RO', // Romania
  'SK', // Slovakia
  'SI', // Slovenia
  'ES', // Spain
  'SE', // Sweden
  // EEA (non-EU)
  'IS', // Iceland
  'LI', // Liechtenstein
  'NO', // Norway
  // UK (post-Brexit, still follows UK GDPR)
  'GB', // United Kingdom
  // Switzerland (not EU/EEA, but follows similar privacy rules)
  'CH', // Switzerland
]);

// ─── Cookie name (set by functions/_middleware.js at the edge) ──────────────
// Used in the regex below — kept as a constant for clarity.
const GEO_COOKIE_REGEX = /qrendless-country=([A-Z]{2})/;

// Legacy localStorage cache key — kept for backwards compat. The cookie is
// now the source of truth, but if a visitor's cookie was somehow stripped
// mid-session, the localStorage cache from a previous visit can fill in.
const GEO_CACHE_KEY = 'qrendless-geo-is-eu';
const GEO_CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

interface GeoCache {
  isEU: boolean;
  timestamp: number;
}

// ─── Sync helpers ────────────────────────────────────────────────────────────

function readCachedGeo(): boolean | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(GEO_CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as GeoCache;
    if (Date.now() - cached.timestamp < GEO_CACHE_TTL) {
      return cached.isEU;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCachedGeo(isEU: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    const cache: GeoCache = { isEU, timestamp: Date.now() };
    localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // localStorage unavailable
  }
}

/**
 * Synchronously reads the visitor's 2-letter country code from the
 * `qrendless-country` cookie (set by the Cloudflare Pages Function
 * `functions/_middleware.js`).
 *
 * @returns The country code (e.g. "IN", "US", "DE") or null if the cookie
 *          is missing (local dev, Tor, proxy stripping cookies, etc.).
 */
export function getCountryFromCookie(): string | null {
  if (typeof document === 'undefined') return null;
  try {
    const match = document.cookie.match(GEO_COOKIE_REGEX);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

/**
 * Synchronous GDPR region check — returns true if the visitor is in
 * EU/EEA/UK/CH, false if not, null if the country is unknown (cookie missing).
 *
 * When null → fail-closed: callers should treat the visitor as GDPR
 * (show the banner, deny consent) for legal safety.
 */
export function isGDPRRegionSync(): boolean | null {
  const country = getCountryFromCookie();
  if (!country) return null;
  return GDPR_COUNTRIES.has(country);
}

// ─── Legacy async API (kept for backwards compat) ──────────────────────────
//
// `detectIsEU()` is still async (the CookieConsentProvider calls it in a
// useEffect for backwards-compat). It now resolves synchronously from the
// cookie — no network fetch. The legacy `/cdn-cgi/trace` fetch has been
// REMOVED (it was the root cause of the GA4 race condition).
//
// Preferred path: use `isGDPRRegionSync()` directly in a useState
// initializer (no useEffect, no async, no race). The CookieConsentProvider
// has been updated to do this.

export async function detectIsEU(): Promise<boolean> {
  // 1. Check the cookie first (synchronous, the new path)
  const country = getCountryFromCookie();
  if (country) {
    const isEU = GDPR_COUNTRIES.has(country);
    writeCachedGeo(isEU);
    return isEU;
  }

  // 2. Fall back to the localStorage cache (only if cookie was stripped
  //    mid-session — extremely rare in production since the CF Function
  //    re-sets the cookie on every request)
  const cached = readCachedGeo();
  if (cached !== null) return cached;

  // 3. Cookie missing AND cache empty — FAIL-CLOSED.
  //    Treat as GDPR region (banner shown, consent denied until user
  //    clicks). This is the legally safe default for:
  //      - Tor exit nodes (Cloudflare marks these as T1 — no cookie set)
  //      - Proxy users with cookie stripping
  //      - Local dev (no CF Function running)
  //      - Any non-Cloudflare host (preview deployments, etc.)
  //    Never track a visitor whose region we don't know.
  const isEU = true;
  writeCachedGeo(isEU);
  return isEU;
}

/**
 * Synchronous check — reads from cache only (no network request).
 * Returns null if not yet detected (need to call detectIsEU first).
 *
 * @deprecated Use `isGDPRRegionSync()` instead — it reads the cookie
 *             directly and is always up-to-date.
 */
export function getCachedIsEU(): boolean | null {
  return readCachedGeo();
}
