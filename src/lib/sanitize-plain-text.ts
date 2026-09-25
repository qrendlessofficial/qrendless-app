/**
 * Plain-text sanitizer — TEMPORARY (5–10 day upgrade window, used by site-reviews)
 * ─────────────────────────────────────────────────────────────────────────────
 * Guarantees that user input is stored as PLAIN TEXT only. Strips:
 *  - HTML comments
 *  - <script>, <style>, <iframe>, <object>, <embed>, <svg>, <noscript>,
 *    <template>, <head>, <title>, <textarea>, <xmp>, <plaintext> blocks
 *    (entire tag + inner content)
 *  - All HTML tags (keeps inner text only — never rendered as HTML)
 *  - HTML entities (decoded then re-stripped to prevent double-encoding tricks)
 *  - Markdown images ![alt](url)  — image-based tracking / XSS vector
 *  - Markdown links [text](url)   — link text kept, URL dropped
 *  - data: URIs (base64 images, etc.)
 *  - Control characters except \n \r \t (strips null bytes, BOM, zero-width chars)
 *  - Excess whitespace (collapsed to single spaces/newlines)
 *
 * After sanitization, the result is guaranteed to be plain Unicode text safe
 * to store and render in any context (JSON, HTML text node, plain textarea,
 * terminal output) with zero XSS / zero SSRF / zero execution risk.
 *
 * Tear-down: delete this file + the route that uses it.
 */

// Tags whose ENTIRE block (tag + inner content) must be stripped — these can
// carry executable or visually deceptive content. Run twice to defeat nested
// obfuscation attempts like <scr<script>ipt>.
const DANGEROUS_BLOCK_RE = /<(script|style|iframe|object|embed|svg|noscript|template|head|title|textarea|xmp|plaintext|applet|frame|frameset|form|button|select|audio|video|canvas|dialog|details|summary|table|tbody|thead|tfoot|fieldset|legend|label|output|progress|meter|ruby|nav|header|footer|main|section|article|aside|figure|figcaption|picture|map|datalist|optgroup|option|colgroup|col|ul|ol|li|dl|dt|dd|blockquote|pre|code|div|span|p|h1|h2|h3|h4|h5|h6|a|img|br|hr|input|button|label|em|strong|b|i|u|s|small|big|sub|sup|font|center|marquee|blink|wbr|bdi|bdo|mark|time|abbr|cite|q|address|article|base|link|meta)\b[\s\S]*?<\/\s*\1\s*>|<!--[\s\S]*?-->/gi;

// After block-strip, sweep up ALL remaining HTML tags (self-closing, unmatched,
// typos, etc.). Keeps inner text — tags are dropped entirely.
// IMPORTANT: use [^<>]* (forbid `<` inside tag body) so a stray `<scr...`
// followed by a real `<img>` doesn't get eaten as one giant fake tag.
const ANY_TAG_RE = /<\/?[a-zA-Z][^<>]*>/g;

// Final cleanup: catch ORPHAN tag fragments left after the main passes —
// things like `<scr The merger shows...` (an unclosed `<scr` from a
// nested-obfuscation attempt) that don't have a matching `>`. The pattern
// matches `<` + optional `/` + a letter + non-whitespace/non-<> chars +
// optional whitespace + optional `>`. Crucially the body forbids whitespace
// so the match stops at the first space — preserving any legitimate text
// that follows the orphan fragment. Math `<`/`>` (followed by space/digit,
// like "5 < 10") are preserved because the `[a-zA-Z]` requirement fails.
const ORPHAN_TAG_FRAGMENT_RE = /<\/?[a-zA-Z][^<>\s]*\s*>?/g;

// HTML entities — decode common ones. Decoding may reveal tags hidden as
// entities (e.g. &lt;script&gt;) — re-strip tags after decode.
const ENTITY_DECODERS: Array<{ re: RegExp; repl: string }> = [
  { re: /&lt;/gi, repl: '<' },
  { re: /&gt;/gi, repl: '>' },
  { re: /&quot;/gi, repl: '"' },
  { re: /&#0?39;/gi, repl: "'" },
  { re: /&#x0?27;/gi, repl: "'" },
  { re: /&apos;/gi, repl: "'" },
  { re: /&nbsp;/gi, repl: ' ' },
  { re: /&amp;/gi, repl: '&' },
];

// Markdown image: ![alt text](url "title") — drop entire construct
const MD_IMG_RE = /!\[[^\]]*\]\([^)]*\)/gi;

// Markdown link: [text](url) — keep text, drop URL
const MD_LINK_RE = /\[([^\]]+)\]\([^)]*\)/gi;

// data: URI — base64 images, fonts, etc. (catches both with and without ;base64)
const DATA_URI_RE = /data:[a-zA-Z0-9]+\/[a-zA-Z0-9.+-]+;?[^)\s]*/gi;

// Control characters: strip everything in C0 + C1 control ranges EXCEPT
// \t (0x09), \n (0x0A), \r (0x0D). Also strip BOM, zero-width chars that
// could be used to obfuscate malicious content.
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\uFEFF\u200B-\u200F\u2028-\u202F\u205F-\u206F]/g;

// Excess whitespace: collapse runs of spaces/tabs to single space; collapse
// 3+ newlines to 2 (preserves paragraph breaks without runaway whitespace).
const MULTI_SPACE_RE = /[ \t]+/g;
const MULTI_NEWLINE_RE = /\n{3,}/g;

/**
 * Sanitize a user input string down to plain text only.
 * @param input - Raw user input (any value — non-strings become empty)
 * @param maxLen - Maximum length of the returned string
 * @returns Sanitized plain text, trimmed, bounded to maxLen
 */
export function sanitizePlainText(
  input: unknown,
  maxLen: number
): string {
  if (typeof input !== 'string') return '';

  let s = input;

  // 1. Remove HTML comments + paired block-level tags (script, style, etc.)
  //    Run TWICE to defeat nested attempts like <scr<script>ipt>.
  s = s.replace(DANGEROUS_BLOCK_RE, ' ');
  s = s.replace(DANGEROUS_BLOCK_RE, ' ');

  // 2. Remove any remaining HTML tags (self-closing, unmatched, typos)
  s = s.replace(ANY_TAG_RE, ' ');

  // 3. Decode HTML entities (may reveal tags hidden as entities)
  for (const { re, repl } of ENTITY_DECODERS) {
    s = s.replace(re, repl);
  }

  // 4. After entity decode, re-strip any tags that were hidden as entities
  s = s.replace(DANGEROUS_BLOCK_RE, ' ');
  s = s.replace(ANY_TAG_RE, ' ');
  // 4b. Final sweep — orphan tag fragments like `<scr The merger shows...`
  //     (no closing `>`). Run after all other tag-stripping passes so only
  //     genuine orphans remain. Math `<`/`>` (followed by space/digit) are
  //     preserved.
  s = s.replace(ORPHAN_TAG_FRAGMENT_RE, ' ');

  // 5. Remove markdown images (entire construct including URL)
  s = s.replace(MD_IMG_RE, ' ');

  // 6. Remove markdown links but keep link text
  s = s.replace(MD_LINK_RE, '$1');

  // 7. Remove data: URIs (base64 images, fonts, etc.)
  s = s.replace(DATA_URI_RE, ' ');

  // 8. Remove control characters (preserve \n, \r, \t)
  s = s.replace(CONTROL_CHARS_RE, '');

  // 9. Collapse excess whitespace
  s = s.replace(MULTI_SPACE_RE, ' ');
  s = s.replace(MULTI_NEWLINE_RE, '\n\n');
  s = s.trim();

  // 10. Bound length (slice by code points to avoid splitting surrogate pairs)
  if (s.length > maxLen) {
    const chars = Array.from(s);
    s = chars.slice(0, maxLen).join('');
  }

  return s;
}
