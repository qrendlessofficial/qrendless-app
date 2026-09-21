/**
 * QREndlessPro — URL Detection (with bare domain support)
 * ─────────────────────────────────────────────────────────────────────────────
 * Detects URLs in two forms:
 *   1. Protocol URLs: https://example.com, http://example.com
 *   2. Bare domains:  www.example.com, example.com, example.co.in
 *
 * Avoids false positives on:
 *   - "Mon-Sat" (dash-separated words)
 *   - Version numbers: "v1.2.3"
 *   - Decimal numbers: "3.14", "99.99"
 *   - File extensions: "photo.jpg", "doc.pdf"
 *   - Email addresses (those are handled by email detection)
 *   - Common abbreviations: "e.g.", "i.e.", "vs."
 */

// ─── Types ───────────────────────────────────────────────────────────────────

export interface UrlDetection {
  /** The matched URL string (as user typed it) */
  raw: string;
  /** The href to use (with https:// prepended for bare domains) */
  href: string;
  /** Display label (user's original text, shortened if needed) */
  display: string;
}

// ─── Common TLDs ─────────────────────────────────────────────────────────────

/**
 * List of common TLDs for bare-domain detection.
 * We don't need the full IANA list — just the ones non-technical users
 * will actually type. Country-code TLDs with common second-level patterns
 * are also included (co.uk, co.in, com.au, etc.)
 */
const COMMON_TLDS = new Set([
  // Generic
  'com', 'org', 'net', 'edu', 'gov', 'mil', 'io', 'co', 'ai', 'app',
  'dev', 'me', 'tv', 'info', 'biz', 'xyz', 'site', 'online', 'store',
  'shop', 'tech', 'design', 'studio', 'live', 'pro', 'cloud',
  // Country code (common ones)
  'in', 'uk', 'us', 'ca', 'au', 'de', 'fr', 'jp', 'cn', 'br', 'mx',
  'es', 'it', 'nl', 'se', 'no', 'dk', 'ch', 'at', 'be', 'pl', 'kr',
  'sg', 'hk', 'tw', 'nz', 'za', 'ae', 'sa', 'eg', 'ng', 'ke', 'pk',
  'bd', 'lk', 'my', 'ph', 'th', 'vn', 'id', 'tr', 'il', 'ru', 'ua',
]);

/**
 * Common second-level + ccTLD patterns: co.uk, co.in, com.au, etc.
 */
const SLD_PATTERNS = new Set([
  'co.uk', 'co.in', 'co.nz', 'co.za', 'co.jp', 'co.ke',
  'com.au', 'com.br', 'com.mx', 'com.sg', 'com.hk', 'com.my', 'com.ph',
  'com.tr', 'com.ar', 'com.pk', 'com.ng', 'com.eg',
  'org.uk', 'org.in', 'org.au',
  'ac.uk', 'ac.in', 'edu.in', 'edu.au',
]);

// ─── Regex Patterns ──────────────────────────────────────────────────────────

/** Protocol URL: https://... or http://... */
const PROTOCOL_URL_REGEX = /https?:\/\/[^\s<>"']+/g;

/**
 * Bare domain with www: www.example.com, www.example.co.uk
 * Pattern: www. + domain parts + valid TLD
 */
const WWW_DOMAIN_REGEX = /www\.([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}/g;

/**
 * Bare domain without www: example.com, example.co.in
 * Must start at word boundary and have valid TLD.
 * We validate the TLD after matching to avoid false positives.
 */
const BARE_DOMAIN_REGEX = /\b([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+([a-zA-Z]{2,})\b/g;

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Extract the effective TLD (including second-level like co.uk) from a domain
 */
function extractEffectiveTLD(domain: string): string {
  const parts = domain.split('.');
  if (parts.length < 2) return '';

  // Check for SLD patterns (co.uk, co.in, etc.)
  if (parts.length >= 3) {
    const sld = parts.slice(-2).join('.');
    if (SLD_PATTERNS.has(sld)) {
      return sld;
    }
  }

  // Return just the last part as TLD
  return parts[parts.length - 1];
}

/**
 * Check if a bare domain match is a real domain (not a false positive).
 * Returns the cleaned domain string, or null if it's a false positive.
 */
function validateBareDomain(match: string, line: string, matchStart: number): string | null {
  const lower = match.toLowerCase();

  // Skip email addresses (if preceded by @)
  if (matchStart > 0 && line[matchStart - 1] === '@') return null;

  // Skip common abbreviations: "e.g.", "i.e.", "vs."
  if (/^(e\.g|i\.e|vs|etc|cf|al)\.$/i.test(match)) return null;

  // Skip file extensions: photo.jpg, doc.pdf, style.css
  const beforeMatch = line.substring(0, matchStart).trimEnd();
  if (/\.\w+$/.test(beforeMatch)) return null;
  if (/\b(?:photo|image|doc|file|style|script|font|video|audio)\s*$/i.test(beforeMatch)) return null;

  // Skip version-like patterns: v1.2.3
  if (/\bv\d+$/.test(beforeMatch)) return null;

  // Validate TLD
  const tld = extractEffectiveTLD(lower);
  if (!tld) return null;

  // For simple TLDs (2-3 chars), check against our known set
  if (tld.length <= 3 && !COMMON_TLDS.has(tld)) return null;

  // For longer TLDs (4+ chars like .shop, .online), also check
  if (tld.length > 3 && !COMMON_TLDS.has(tld)) {
    // Allow common longer TLDs even if not in our set
    // but require at least 2 domain parts before the TLD
    const parts = lower.split('.');
    if (parts.length < 3) return null;
  }

  // Must have at least one dot and content on both sides
  const parts = lower.split('.');
  if (parts.length < 2) return null;
  if (parts.some(p => p.length === 0)) return null;

  return match;
}

/**
 * Shorten a URL for display
 */
function shortenUrl(url: string, maxLength: number = 35): string {
  let display = url.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
  if (display.length > maxLength) {
    display = display.substring(0, maxLength - 3) + '...';
  }
  return display;
}

// ─── Main Detection Function ─────────────────────────────────────────────────

/**
 * Detect URLs in a line of text.
 * Handles both protocol URLs (https://...) and bare domains (example.com).
 *
 * Returns all URLs found, or empty array if none.
 */
export function detectUrls(line: string): UrlDetection[] {
  const results: UrlDetection[] = [];
  const matchedRanges: Array<[number, number]> = [];

  // 1. Protocol URLs (highest priority — no ambiguity)
  PROTOCOL_URL_REGEX.lastIndex = 0;
  let match;
  while ((match = PROTOCOL_URL_REGEX.exec(line)) !== null) {
    const raw = match[0];
    const start = match.index;
    const end = start + raw.length;

    results.push({
      raw,
      href: raw,
      display: shortenUrl(raw),
    });
    matchedRanges.push([start, end]);
  }

  // 2. www. domains (without protocol)
  WWW_DOMAIN_REGEX.lastIndex = 0;
  while ((match = WWW_DOMAIN_REGEX.exec(line)) !== null) {
    const raw = match[0];
    const start = match.index;
    const end = start + raw.length;

    // Skip if overlapping with an already-matched protocol URL
    if (matchedRanges.some(([s, e]) => start < e && end > s)) continue;

    results.push({
      raw,
      href: `https://${raw}`,
      display: shortenUrl(raw),
    });
    matchedRanges.push([start, end]);
  }

  // 3. Bare domains (without www or protocol)
  BARE_DOMAIN_REGEX.lastIndex = 0;
  while ((match = BARE_DOMAIN_REGEX.exec(line)) !== null) {
    const raw = match[0];
    const start = match.index;
    const end = start + raw.length;

    // Skip if overlapping with an already-matched URL
    if (matchedRanges.some(([s, e]) => start < e && end > s)) continue;

    // Validate against false positives
    const validDomain = validateBareDomain(raw, line, start);
    if (!validDomain) continue;

    results.push({
      raw: validDomain,
      href: `https://${validDomain}`,
      display: shortenUrl(validDomain),
    });
    matchedRanges.push([start, end]);
  }

  return results;
}

/**
 * Quick check: does this line contain a URL?
 */
export function hasUrl(line: string): boolean {
  return detectUrls(line).length > 0;
}
