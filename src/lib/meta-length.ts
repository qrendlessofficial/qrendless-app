/**
 * Metadata length helpers — TASK B (titles ≤ 60, descriptions ≤ 155).
 * ─────────────────────────────────────────────────────────────────────────────
 * Shared by the /qr-generator/* and /barcode-generator/* metadata templates so
 * every generated <title>/<meta description> stays inside Google's display
 * window. Mirrors the logic already shipped for /qr-customize/* (commit 2d84cd2e).
 *
 * Measurement rules (match the production gate, which decodes &amp; back to &):
 *   - Titles:       raw JS length after replacing "&" with "and" — raw HTML
 *                   renders "&" as "&amp;" (+4 chars each), so titles avoid "&".
 *   - Descriptions: measured on the HTML-escaped form (each "&" counts 5).
 *                   Escaped ≤ 155 ⇒ decoded ≤ 155, so this is conservative.
 */

const TITLE_MAX = 60;
const DESC_MAX = 155;
const BRAND = ' | QREndless'; // 12 chars

/** Word-boundary truncation — never cuts mid-word, strips dangling separators. */
function truncateAtWord(text: string, max: number): string {
  if (text.length <= max) return text;
  const slice = text.slice(0, max + 1);
  const lastSpace = slice.lastIndexOf(' ');
  const base = lastSpace > 0 ? text.slice(0, lastSpace) : text.slice(0, max);
  return base.replace(/[\s—–-]+$/u, '').trimEnd();
}

/**
 * Build a ≤60-char title from `{Primary Keyword} — {benefit}` + brand.
 *
 * Everything except the primary keyword is droppable, never mandatory:
 *   1. `{keyword} — {benefit} | QREndless` when the full form fits ≤ 60
 *   2. `{keyword} — {benefit}`             when the brand does not fit
 *   3. `{keyword} | QREndless`             when no benefit was given/fits
 *   4. `{keyword}`                          as the last full-word candidate
 *   5. word-boundary truncation as a pathological-data fallback
 *
 * When `primary` itself contains " — ", the text before the first em dash is
 * treated as the primary keyword and the tail as a droppable benefit clause
 * (e.g. category titles "X QR Code Generator — SMS, Call, … & 24+ Types").
 */
export function buildSeoTitle(primary: string, benefit?: string): string {
  const base = primary.replace(/&/g, 'and').trim();
  const dashIdx = base.indexOf(' — ');
  const keyword = dashIdx > 0 ? base.slice(0, dashIdx).trim() : base;
  const benefitText = (benefit ?? (dashIdx > 0 ? base.slice(dashIdx + 3).trim() : '')) || undefined;

  const candidates: string[] = [];
  if (benefitText) {
    candidates.push(`${keyword} — ${benefitText}${BRAND}`);
    candidates.push(`${keyword} — ${benefitText}`);
  }
  candidates.push(`${keyword}${BRAND}`);
  candidates.push(keyword);
  for (const candidate of candidates) {
    if (candidate.length <= TITLE_MAX) return candidate;
  }
  return truncateAtWord(keyword, TITLE_MAX);
}

/**
 * Build a ≤155-char meta description using greedy sentence assembly —
 * sentences are appended whole and the loop stops before exceeding the cap,
 * so text is never cut mid-word. First-sentence fallback trims to the last
 * word boundary, matching the shipped /qr-customize/* template. Returns the
 * input unchanged (apart from whitespace normalisation) when already ≤ 155.
 */
export function buildSeoDescription(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const escapedLen = (s: string) => s.replace(/&/g, '&amp;').length;
  if (escapedLen(clean) <= DESC_MAX) return clean;

  const sentences = clean
    .split('. ')
    .map((s, i, arr) => (i < arr.length - 1 ? `${s}.` : s))
    .filter(Boolean);
  let out = '';
  for (const sentence of sentences) {
    const candidate = out ? `${out} ${sentence}` : sentence;
    if (escapedLen(candidate) > DESC_MAX) break;
    out = candidate;
  }
  if (!out) {
    out = `${clean.slice(0, DESC_MAX - 3).replace(/\s+\S*$/, '').trimEnd()}.`;
  }
  return out;
}
