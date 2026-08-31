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

import DOMPurify from 'dompurify';

/**
 * DOMPurify allowlist — only tags/attrs needed for blog prose content.
 * Everything else (script, iframe, on* handlers, etc.) is stripped.
 */
const DOMPURIFY_ALLOWED_TAGS = [
  'p', 'br', 'strong', 'em', 'a', 'ul', 'ol', 'li',
  'h1', 'h2', 'h3', 'h4', 'blockquote', 'code', 'pre',
  'img', 'table', 'thead', 'tbody', 'tr', 'td', 'th',
  'figure', 'figcaption', 'div', 'span', 'sup', 'sub', 'hr', 'dl', 'dt', 'dd',
  'iframe',
];

const DOMPURIFY_ALLOWED_ATTR = [
  'href', 'src', 'alt', 'title', 'class', 'style',
  'loading', 'allow', 'allowfullscreen', 'frameborder',
  'colspan', 'rowspan', 'width', 'height', 'id',
];

// Allowed iframe source patterns — only trusted video embeds
const ALLOWED_IFRAME_SRC_PATTERNS = [
  /^https:\/\/www\.youtube\.com\/embed\//,
  /^https:\/\/youtube\.com\/embed\//,
  /^https:\/\/www\.youtube-nocookie\.com\/embed\//,
  /^https:\/\/player\.vimeo\.com\/video\//,
];

/**
 * Register a DOMPurify hook that restricts iframe src to allowed patterns.
 * This prevents arbitrary iframe injection (e.g. malicious sites, ads)
 * while permitting trusted YouTube/Vimeo video embeds.
 */
let hookRegistered = false;
function registerIframeSecurityHook(): void {
  if (hookRegistered) return;
  try {
    DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
      if (data.attrName === 'src' && node.nodeName === 'IFRAME') {
        const src = data.attrValue || '';
        const isAllowed = ALLOWED_IFRAME_SRC_PATTERNS.some((p) => p.test(src));
        if (!isAllowed) {
          // Strip the src attribute if it doesn't match allowed patterns
          data.attrValue = '';
          data.keepAttr = false;
        }
      }
    });
    hookRegistered = true;
  } catch {
    // Hook registration failed (unlikely) — iframe still allowed but
    // DOMPurify's other protections remain active.
  }
}

/**
 * HTML sanitization using DOMPurify with an explicit allowlist.
 * Strips all dangerous elements (script, object, etc.) and
 * attributes (on* event handlers, javascript: URLs) while preserving
 * safe prose content (paragraphs, links, images, code blocks, tables,
 * figures, YouTube/Vimeo video embeds).
 *
 * Iframes are allowed ONLY from youtube.com and vimeo.com embed URLs
 * — all other iframe sources are stripped to prevent clickjacking/XSS.
 *
 * Falls back to regex-based stripping ONLY if DOMPurify fails to initialize
 * (e.g. edge runtime without a DOM implementation) — never silently
 * returns unsanitized HTML.
 */
export function sanitizeHtmlSync(html: string): string {
  try {
    registerIframeSecurityHook();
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
 *
 * Iframes are allowed ONLY from youtube.com / youtube-nocookie.com / vimeo.com
 * embed URLs — all other iframe sources are stripped to prevent clickjacking.
 */
function sanitizeHtmlRegexFallback(html: string): string {
  return html
    // Remove <script> tags and content
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    // Remove dangerous tags (but NOT iframe — handled separately below)
    .replace(/<(?:object|embed|applet|form|input|button|meta|link|base)[^>]*>/gi, '')
    // Iframe safety: strip iframes that don't match allowed embed patterns
    .replace(/<iframe\b[^>]*>/gi, (match) => {
      const srcMatch = match.match(/src\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      const src = srcMatch ? (srcMatch[1] || srcMatch[2]) : '';
      const isAllowed = ALLOWED_IFRAME_SRC_PATTERNS.some((p) => p.test(src));
      return isAllowed ? match : '';
    })
    // Remove on* event handlers
    .replace(/\bon\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    // Remove javascript: URLs
    .replace(/(href|src|action)\s*=\s*(?:"javascript:[^"]*"|'javascript:[^']*')/gi, '$1=""')
    // Remove data:text/html URLs
    .replace(/(href|src)\s*=\s*(?:"data:text\/html[^"]*"|'data:text\/html[^']*')/gi, '$1=""');
}
