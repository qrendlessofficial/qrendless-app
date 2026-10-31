/**
 * Metadata length helpers — TASK B (titles ≤ 60, descriptions ≤ 155).
 * ─────────────────────────────────────────────────────────────────────────────
 * Shared by the /qr-generator/*, /barcode-generator/*, /bulk-qr/* and /blog/*
 * metadata templates so every generated <title>/<meta description> stays
 * inside Google's display window. Mirrors the logic already shipped for
 * /qr-customize/* (commit 2d84cd2e).
 *
 * Measurement rules — deliberately conservative so the production gate passes
 * in ANY shell locale:
 *   - Lengths are measured in UTF-8 BYTES on the DECODED text (the gate
 *     sed-decodes &amp; → &; a C-locale shell then counts bytes, so an em
 *     dash counts 3). chars ≤ bytes, so a byte cap also satisfies any
 *     character-counting check and Google's own display window.
 *   - Titles:       "&" is replaced with "and" (raw HTML would render "&" as
 *                   "&amp;", inflating the string by 4 chars each).
 *   - Descriptions: measured decoded (matching the gate exactly).
 */

const TITLE_MAX = 60;
const DESC_MAX = 155;
const DEFAULT_BRAND = ' | QREndless'; // 12 chars

const utf8 = new TextEncoder();
const byteLen = (s: string): number => utf8.encode(s).length;

/** Word-boundary truncation — never cuts mid-word, strips dangling separators. */
function truncateAtWordBytes(text: string, maxBytes: number): string {
  if (byteLen(text) <= maxBytes) return text;
  // Largest char-prefix whose UTF-8 byte length fits (binary search).
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (byteLen(text.slice(0, mid)) <= maxBytes) lo = mid;
    else hi = mid - 1;
  }
  const base = text.slice(0, lo);
  const lastSpace = base.lastIndexOf(' ');
  const cut = lastSpace > 0 ? base.slice(0, lastSpace) : base;
  return cut.replace(/[\s—–-]+$/u, '').trimEnd();
}

/**
 * Build a ≤60-byte title from `{Primary Keyword} — {benefit}` + brand.
 *
 * Everything except the primary keyword is droppable, never mandatory:
 *   1. `{keyword} — {benefit}{brand}` when the full form fits
 *   2. `{keyword} — {benefit}`         when the brand does not fit
 *   3. `{keyword}{brand}`              when no benefit was given/fits
 *   4. `{keyword}`                      as the last full-word candidate
 *   5. word-boundary truncation as a pathological-data fallback
 *
 * When `primary` itself contains " — ", the text before the first em dash is
 * treated as the primary keyword and the tail as a droppable benefit clause
 * (e.g. category titles "X QR Code Generator — SMS, Call, … & 24+ Types").
 */
export function buildSeoTitle(primary: string, benefit?: string, brand: string = DEFAULT_BRAND): string {
  const base = primary.replace(/&/g, 'and').trim();
  const dashIdx = base.indexOf(' — ');
  const keyword = dashIdx > 0 ? base.slice(0, dashIdx).trim() : base;
  const benefitText = (benefit ?? (dashIdx > 0 ? base.slice(dashIdx + 3).trim() : '')) || undefined;

  const candidates: string[] = [];
  if (benefitText) {
    candidates.push(`${keyword} — ${benefitText}${brand}`);
    candidates.push(`${keyword} — ${benefitText}`);
  }
  candidates.push(`${keyword}${brand}`);
  candidates.push(keyword);
  for (const candidate of candidates) {
    if (byteLen(candidate) <= TITLE_MAX) return candidate;
  }
  return truncateAtWordBytes(keyword, TITLE_MAX);
}

/**
 * Build a ≤155-byte meta description using greedy sentence assembly —
 * sentences are appended whole and the loop stops before exceeding the cap,
 * so text is never cut mid-word. First-sentence fallback trims to the last
 * word boundary, matching the shipped /qr-customize/* template. Returns the
 * input unchanged (apart from whitespace normalisation) when already ≤ 155.
 */
export function buildSeoDescription(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (byteLen(clean) <= DESC_MAX) return clean;

  const sentences = clean
    .split('. ')
    .map((s, i, arr) => (i < arr.length - 1 ? `${s}.` : s))
    .filter(Boolean);
  let out = '';
  for (const sentence of sentences) {
    const candidate = out ? `${out} ${sentence}` : sentence;
    if (byteLen(candidate) > DESC_MAX) break;
    out = candidate;
  }
  if (!out) {
    out = `${truncateAtWordBytes(clean, DESC_MAX - 3)}.`;
  }
  return out;
}
