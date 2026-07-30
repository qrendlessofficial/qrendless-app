/**
 * QREndless — Shared Security Utilities
 * ─────────────────────────────────────────────────────────────────────────────
 * Centralized crypto-secure ID generation and HTML/SVG sanitization.
 *
 * All ID generation uses crypto.getRandomValues() with rejection sampling
 * for uniform distribution — no Math.random() anywhere.
 *
 * SVG sanitization removes <script> tags and on* event handlers to prevent
 * XSS when SVGs are embedded via dangerouslySetInnerHTML.
 *
 * HTML sanitization via DOMPurify strips all dangerous elements and attributes
 * while preserving safe HTML (prose content, links, images, etc.).
 */

// ─── Crypto-Secure ID Generation ───────────────────────────────────────────────

/** URL-safe alphabet for ID generation (64 chars = 6 bits per char) */
const ID_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';

/**
 * Generate a cryptographically secure random ID.
 * Uses crypto.getRandomValues() with rejection sampling for uniform distribution.
 * @param length - Number of characters (default 12 = 72 bits of entropy)
 */
export function secureId(length = 12): string {
  return generateSecureString(length);
}

function generateSecureString(length: number): string {
  const max = ID_ALPHABET.length;
  const limit = Math.floor(0x100 / max) * max; // 192
  let result = '';
  const bytes = new Uint8Array(length * 2); // Extra bytes for rejection
  crypto.getRandomValues(bytes);
  let idx = 0;
  while (result.length < length && idx < bytes.length) {
    if (bytes[idx] < limit) {
      result += ID_ALPHABET[bytes[idx] % max];
    }
    idx++;
  }
  // Fallback: if we ran out of bytes (extremely unlikely), generate more
  if (result.length < length) {
    const extra = new Uint8Array(length * 2);
    crypto.getRandomValues(extra);
    let ei = 0;
    while (result.length < length && ei < extra.length) {
      if (extra[ei] < limit) {
        result += ID_ALPHABET[extra[ei] % max];
      }
      ei++;
    }
  }
  return result;
}

/**
 * Generate a timestamped crypto-secure ID.
 * Format: <timestamp-base36>-<8 random chars>
 * Total entropy: ~48 bits from random + timestamp uniqueness.
 */
export function timestampedSecureId(): string {
  return `${Date.now().toString(36)}-${secureId(8)}`;
}

// ─── SVG Sanitization ──────────────────────────────────────────────────────────

/**
 * Sanitize an SVG string for safe insertion into a document.
 * Removes <script> tags, on* event handler attributes, and dangerous
 * external references to prevent XSS when the SVG is embedded via
 * dangerouslySetInnerHTML or innerHTML.
 *
 * @param svg - Raw SVG string
 * @returns Sanitized SVG string safe for DOM insertion
 */
export function sanitizeSVG(svg: string): string {
  return svg
    // Remove <script>…</script> blocks (including multiline)
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    // Remove on* event handler attributes (onclick, onload, onerror, etc.)
    .replace(/\bon\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    // Remove javascript: URLs in href/xlink:href attributes
    .replace(/(href|xlink:href)\s*=\s*(?:"javascript:[^"]*"|'javascript:[^']*')/gi, '$1=""')
    // Remove data: URLs with text/html in href (SVG XSS vector)
    .replace(/(href|xlink:href)\s*=\s*(?:"data:text\/html[^"]*"|'data:text\/html[^']*')/gi, '$1=""');
}

// ─── HTML Sanitization ───────────────────────────────────────────────────────

import DOMPurify from 'isomorphic-dompurify';

/**
 * DOMPurify allowlist — only tags/attrs needed for blog prose content.
 * Everything else (script, iframe, on* handlers, etc.) is stripped.
 */
const DOMPURIFY_ALLOWED_TAGS = [
  'p', 'br', 'strong', 'em', 'a', 'ul', 'ol', 'li',
  'h1', 'h2', 'h3', 'h4', 'blockquote', 'code', 'pre',
  'img', 'table', 'thead', 'tbody', 'tr', 'td', 'th',
];

const DOMPURIFY_ALLOWED_ATTR = ['href', 'src', 'alt', 'title', 'class'];

/**
 * HTML sanitization using DOMPurify with an explicit allowlist.
 * Strips all dangerous elements (script, iframe, object, etc.) and
 * attributes (on* event handlers, javascript: URLs) while preserving
 * safe prose content (paragraphs, links, images, code blocks, tables).
 *
 * Uses isomorphic-dompurify for both SSR and client-side compatibility.
 * Falls back to regex-based stripping ONLY if DOMPurify fails to initialize
 * (e.g. edge runtime without a DOM implementation) — never silently
 * returns unsanitized HTML.
 */
export function sanitizeHtmlSync(html: string): string {
  try {
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS: DOMPURIFY_ALLOWED_TAGS,
      ALLOWED_ATTR: DOMPURIFY_ALLOWED_ATTR,
      // Force return string (not DocumentFragment)
      RETURN_DOM: false,
      RETURN_DOM_FRAGMENT: false,
    });
  } catch {
    // Fallback: regex-based stripping if DOMPurify fails to initialize.
    // This covers edge runtime environments where DOMPurify's DOM
    // implementation isn't available. The regex sanitizer covers the
    // critical XSS vectors but is less thorough than DOMPurify.
    return sanitizeHtmlRegexFallback(html);
  }
}

/**
 * Regex-based HTML sanitization — fallback only when DOMPurify is unavailable.
 * Covers the critical XSS vectors but is less thorough than DOMPurify's
 * full HTML parser. Never used as the primary sanitizer.
 */
function sanitizeHtmlRegexFallback(html: string): string {
  return html
    // Remove <script> tags and content
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    // Remove dangerous tags entirely
    .replace(/<(?:object|embed|applet|iframe|form|input|button|meta|link|base)[^>]*>/gi, '')
    // Remove on* event handlers
    .replace(/\bon\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    // Remove javascript: URLs
    .replace(/(href|src|action)\s*=\s*(?:"javascript:[^"]*"|'javascript:[^']*')/gi, '$1=""')
    // Remove data:text/html URLs
    .replace(/(href|src)\s*=\s*(?:"data:text\/html[^"]*"|'data:text\/html[^']*')/gi, '$1=""');
}
