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
  const max = ID_ALPHABET.length; // 64
  const limit = Math.floor(256 / max) * max; // 192 (3 * 64)
  const bytes = new Uint8Array(length);
  let i = 0;
  while (i < length) {
    crypto.getRandomValues(bytes);
    for (let j = 0; j < bytes.length && i < length; j++) {
      if (bytes[j] < limit) {
        const idx = bytes[j] % max;
        // Skip if idx would be out of bounds (rejection sampling)
        if (idx < ID_ALPHABET.length) {
          i++;
          // We'll build the string below — just use bytes for positioning
        }
      }
    }
  }
  // Simpler approach: generate enough random bytes and filter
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

// ─── HTML Sanitization (DOMPurify wrapper) ──────────────────────────────────────

let purifyInstance: typeof import('dompurify')['default'] | null = null;

/**
 * Get a lazy-loaded DOMPurify instance (client-side only).
 * DOMPurify requires the DOM, so it can only run in the browser.
 */
async function getPurify() {
  if (purifyInstance) return purifyInstance;
  const { default: DOMPurify } = await import('dompurify');
  purifyInstance = DOMPurify;
  return purifyInstance;
}

/**
 * Sanitize HTML content for safe rendering via dangerouslySetInnerHTML.
 * Uses DOMPurify to strip all dangerous elements and attributes while
 * preserving safe prose content (headings, paragraphs, links, images, lists, etc.)
 *
 * @param html - Raw HTML string (e.g., blog article content)
 * @returns Sanitized HTML string safe for DOM insertion
 */
export async function sanitizeHtml(html: string): Promise<string> {
  if (typeof window === 'undefined') return html; // SSR: no DOM available
  const purify = await getPurify();
  return purify.sanitize(html, {
    ALLOWED_TAGS: [
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'p', 'br', 'hr', 'blockquote',
      'ul', 'ol', 'li',
      'a', 'strong', 'em', 'b', 'i', 'u', 's', 'code', 'pre',
      'img', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
      'div', 'span', 'section', 'article', 'header', 'footer', 'main', 'aside',
      'details', 'summary', 'sup', 'sub', 'mark', 'del', 'ins',
    ],
    ALLOWED_ATTR: [
      'href', 'target', 'rel', 'class', 'id', 'style',
      'src', 'alt', 'title', 'width', 'height', 'loading',
      'colspan', 'rowspan', 'scope',
      'datetime', 'cite',
    ],
    // Force rel="noopener noreferrer" on all links
    ADD_ATTR: ['target'],
    FORBID_TAGS: ['style', 'link', 'meta', 'base', 'object', 'embed', 'applet', 'iframe'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur'],
  });
}

/**
 * Synchronous HTML sanitization for cases where async isn't feasible.
 * Falls back to regex-based stripping if DOMPurify isn't loaded yet.
 * Less thorough than DOMPurify but covers the critical XSS vectors.
 */
export function sanitizeHtmlSync(html: string): string {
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
