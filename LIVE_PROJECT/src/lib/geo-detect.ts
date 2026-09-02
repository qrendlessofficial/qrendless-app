/**
 * Geo-Detection Utility for GDPR Cookie Consent
 *
 * Uses Cloudflare's /cdn-cgi/trace endpoint to detect the visitor's country.
 * This is FREE and built into all Cloudflare Pages deployments.
 *
 * For EU/EEA/UK/CH visitors → Cookie consent banner shown (GDPR applies)
 * For all other visitors   → No banner needed (no cookie consent law)
 *
 * This is the same approach used by iLovePDF, Smallpdf, and other major tool sites.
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
  // UK (post-Brexit, still follows GDPR)
  'GB', // United Kingdom
  // Switzerland (not EU/EEA, but follows similar privacy rules)
  'CH', // Switzerland
]);

// ─── Cache ───────────────────────────────────────────────────────────────────

const GEO_CACHE_KEY = 'qrendless-geo-is-eu';
const GEO_CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

interface GeoCache {
  isEU: boolean;
  timestamp: number;
}

function readCachedGeo(): boolean | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(GEO_CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as GeoCache;
    // Use cached result for up to 24 hours
    if (Date.now() - cached.timestamp < GEO_CACHE_TTL) {
      return cached.isEU;
    }
    return null; // expired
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

// ─── Cloudflare Trace Parser ─────────────────────────────────────────────────

/**
 * Fetches the visitor's country code from Cloudflare's /cdn-cgi/trace endpoint.
 * This endpoint is available on ALL Cloudflare deployments at no cost.
 *
 * Response format:
 *   fl=xxxh=xxxip=xxx...
 *   loc=IN  ← this is the country code
 *   ...
 */
async function fetchCountryFromCloudflare(): Promise<string | null> {
  try {
    const response = await fetch('/cdn-cgi/trace');
    if (!response.ok) return null;
    const text = await response.text();
    // Find the loc= line
    const locMatch = text.match(/^loc=(\w{2})$/m);
    return locMatch ? locMatch[1] : null;
  } catch {
    return null;
  }
}

// ─── Main Export ─────────────────────────────────────────────────────────────

/**
 * Detects whether the current visitor is in a GDPR region (EU/EEA/UK/CH).
 *
 * Resolution order:
 * 1. Check localStorage cache (valid for 24 hours)
 * 2. Fetch from Cloudflare /cdn-cgi/trace
 * 3. If fetch fails (local dev, non-Cloudflare), default to false (non-EU)
 *    so that no banner is shown during development
 *
 * @returns Promise<boolean> - true if visitor is in GDPR region
 */
export async function detectIsEU(): Promise<boolean> {
  // 1. Check cache first
  const cached = readCachedGeo();
  if (cached !== null) return cached;

  // 2. Fetch from Cloudflare
  const country = await fetchCountryFromCloudflare();

  if (country) {
    const isEU = GDPR_COUNTRIES.has(country);
    writeCachedGeo(isEU);
    return isEU;
  }

  // 3. Fallback: If we can't detect (local dev, non-Cloudflare hosting),
  //    default to non-EU so no banner shows during development.
  //    In production on Cloudflare Pages, this should never happen.
  const isEU = false;
  writeCachedGeo(isEU);
  return isEU;
}

/**
 * Synchronous check — reads from cache only (no network request).
 * Returns null if not yet detected (need to call detectIsEU first).
 */
export function getCachedIsEU(): boolean | null {
  return readCachedGeo();
}
