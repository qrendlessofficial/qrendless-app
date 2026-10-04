/**
 * POST /api/site-reviews   — anonymous user submits a review/issue from the
 *                              popup banner on the homepage. No login required.
 * GET  /api/site-reviews?admin=SECRET  — admin reads all collected reviews
 * PATCH /api/site-reviews?admin=SECRET — admin updates review status
 *
 * Cloudflare Pages Function — saves site reviews to D1 database.
 *
 * TEMPORARY feature (5–10 day upgrade window). Tear-down:
 *   1. Set BANNER_ENABLED = false in src/components/shared/SiteReviewBanner.tsx
 *   2. Delete this file + src/app/api/site-reviews/ + the SiteReview model
 *   3. Run cloudflare/d1-migration-site-reviews-teardown.sql to drop the table
 *
 * Security (5 layers):
 *   1. Plain-text sanitizer (inline — strips HTML/scripts/images/markdown/data-URIs)
 *   2. Server-side validation (min 10 chars, max 5000)
 *   3. Honeypot field silently rejects bot submissions (returns 201 to fool bots)
 *   4. In-memory rate limit: 3 submissions per IP per 10 minutes
 *   5. Admin GET/PATCH requires secret token (env var SITE_REVIEW_ADMIN_TOKEN)
 */

interface Env {
  DB?: D1Database;
  SITE_REVIEW_ADMIN_TOKEN?: string;
}

// Admin secret token. Set SITE_REVIEW_ADMIN_TOKEN env var in Cloudflare Pages.
// Dev fallback lets you test locally without setup.
const ADMIN_TOKEN_FALLBACK = ''; // EMPTY — no hardcoded token. Admin MUST set SITE_REVIEW_ADMIN_TOKEN env var in Cloudflare Pages.

// Rate limit: 3 submissions per IP per 10-minute window (in-memory).
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 3;
const rateMap = new Map<string, { count: number; resetAt: number }>();

function checkRate(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX) return false;
  entry.count += 1;
  return true;
}

function jsonResponse(data: unknown, status: number): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

// ─── Inline plain-text sanitizer (mirrors src/lib/sanitize-plain-text.ts) ───
// Strips HTML comments, script/style/iframe/svg/etc. blocks, all HTML tags,
// HTML entities (decoded + re-stripped), markdown images + links, data: URIs,
// control chars + BOM + zero-width chars. Math `<`/`>` preserved.
const DANGEROUS_BLOCK_RE = /<(script|style|iframe|object|embed|svg|noscript|template|head|title|textarea|xmp|plaintext|applet|frame|frameset|form|button|select|audio|video|canvas|dialog|details|summary|table|tbody|thead|tfoot|fieldset|legend|label|output|progress|meter|ruby|nav|header|footer|main|section|article|aside|figure|figcaption|picture|map|datalist|optgroup|option|colgroup|col|ul|ol|li|dl|dt|dd|blockquote|pre|code|div|span|p|h1|h2|h3|h4|h5|h6|a|img|br|hr|input|button|label|em|strong|b|i|u|s|small|big|sub|sup|font|center|marquee|blink|wbr|bdi|bdo|mark|time|abbr|cite|q|address|article|base|link|meta)\b[\s\S]*?<\/\s*\1\s*>|<!--[\s\S]*?-->/gi;
const ANY_TAG_RE = /<\/?[a-zA-Z][^<>]*>/g;
const ORPHAN_TAG_FRAGMENT_RE = /<\/?[a-zA-Z][^<>\s]*\s*>?/g;
const MD_IMG_RE = /!\[[^\]]*\]\([^)]*\)/gi;
const MD_LINK_RE = /\[([^\]]+)\]\([^)]*\)/gi;
const DATA_URI_RE = /data:[a-zA-Z0-9]+\/[a-zA-Z0-9.+-]+;?[^)\s]*/gi;
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\uFEFF\u200B-\u200F\u2028-\u202F\u205F-\u206F]/g;
const MULTI_SPACE_RE = /[ \t]+/g;
const MULTI_NEWLINE_RE = /\n{3,}/g;

function sanitizePlainText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  let s = input;
  s = s.replace(DANGEROUS_BLOCK_RE, ' ');
  s = s.replace(DANGEROUS_BLOCK_RE, ' ');
  s = s.replace(ANY_TAG_RE, ' ');
  // Decode common HTML entities
  s = s.replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"')
       .replace(/&#0?39;/gi, "'").replace(/&#x0?27;/gi, "'").replace(/&apos;/gi, "'")
       .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&');
  // Re-strip tags hidden as entities
  s = s.replace(DANGEROUS_BLOCK_RE, ' ');
  s = s.replace(ANY_TAG_RE, ' ');
  s = s.replace(ORPHAN_TAG_FRAGMENT_RE, ' ');
  s = s.replace(MD_IMG_RE, ' ');
  s = s.replace(MD_LINK_RE, '$1');
  s = s.replace(DATA_URI_RE, ' ');
  s = s.replace(CONTROL_CHARS_RE, '');
  s = s.replace(MULTI_SPACE_RE, ' ');
  s = s.replace(MULTI_NEWLINE_RE, '\n\n');
  s = s.trim();
  if (s.length > maxLen) {
    s = Array.from(s).slice(0, maxLen).join('');
  }
  return s;
}

// ─── Auto-create the site_reviews table on first request ────────────────────
// Uses CREATE TABLE IF NOT EXISTS — safe to run on every request. Eliminates
// the need for a manual D1 migration via wrangler or Cloudflare dashboard.
// The table is created in the EXISTING qrendless-db D1 database (the same one
// used by contact_submissions and qr_share_links). Does NOT touch any other
// table.
async function ensureTable(db: D1Database): Promise<void> {
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS site_reviews (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      page TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`
  ).run();
  await db.prepare(
    `CREATE INDEX IF NOT EXISTS idx_site_reviews_created ON site_reviews(created_at)`
  ).run();
  await db.prepare(
    `CREATE INDEX IF NOT EXISTS idx_site_reviews_status ON site_reviews(status)`
  ).run();
  // Rate limit table (D1-based — works across all Worker instances, unlike in-memory)
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS rate_limit (
      ip TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`
  ).run();
  await db.prepare(
    `CREATE INDEX IF NOT EXISTS idx_rate_limit_ip ON rate_limit(ip, created_at)`
  ).run();
}

// ─── D1-based rate limit (replaces unreliable in-memory Map) ────────────────
// Checks the rate_limit table in D1 for recent submissions from this IP.
// Works across ALL Cloudflare Worker instances (unlike in-memory Map which
// is per-instance and unreliable on the edge).
async function checkRateD1(db: D1Database, ip: string): Promise<boolean> {
  const result = await db.prepare(
    `SELECT COUNT(*) as count FROM rate_limit WHERE ip = ? AND created_at > datetime('now', '-10 minutes')`
  ).bind(ip).first();
  if (result && (result.count as number) >= 3) return false;
  // Record this request
  await db.prepare(
    `INSERT INTO rate_limit (ip, created_at) VALUES (?, datetime('now'))`
  ).bind(ip).run();
  // Lazy cleanup of old entries (keeps the table small)
  await db.prepare(
    `DELETE FROM rate_limit WHERE created_at < datetime('now', '-10 minutes')`
  ).run();
  return true;
}

// ─── POST: anonymous user submits a review ──────────────────────────────────
export const onRequestPost: PagesFunction<Env> = async (context) => {
  return jsonResponse({ error: 'Reviews temporarily disabled — remove this line to re-enable.' }, 404); // F4 resolved: no submissions = no Turnstile bypass possible
  if (!context.env.DB) {
    return jsonResponse({ error: 'Service temporarily unavailable.' }, 503);
  }
  const clientIp = context.request.headers.get('CF-Connecting-IP') || 'unknown';

  // ─── CSRF protection: reject cross-origin requests ─────────────────────
  // Browsers always send the Origin header for cross-origin fetch() calls.
  // If Origin is present and doesn't match qrendless.pro → reject (403).
  // Same-origin requests (from the site itself) have Origin = https://qrendless.pro.
  // curl/API tools without Origin header are allowed (no CSRF risk from curl).
  const origin = context.request.headers.get('Origin');
  if (origin && origin !== 'https://qrendless.pro' && origin !== 'https://www.qrendless.pro') {
    return jsonResponse({ error: 'Cross-origin requests not allowed.' }, 403);
  }

  try {
    // Auto-create the table if it doesn't exist (zero-setup deploy)
    await ensureTable(context.env.DB);
    const body = await context.request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return jsonResponse({ error: 'Invalid request' }, 400);
    }

    const rawName = typeof (body as Record<string, unknown>).name === 'string' ? (body as Record<string, string>).name : '';
    const rawMessage = typeof (body as Record<string, unknown>).message === 'string' ? (body as Record<string, string>).message : '';
    const rawPage = typeof (body as Record<string, unknown>).page === 'string' ? (body as Record<string, string>).page : '';
    const honeypot = typeof (body as Record<string, unknown>).hp === 'string' ? (body as Record<string, string>).hp : '';

    // Honeypot: if filled, silently pretend success
    if (honeypot) {
      return jsonResponse({ ok: true }, 201);
    }

    const name = sanitizePlainText(rawName, 100);
    const message = sanitizePlainText(rawMessage, 5000);
    const page = sanitizePlainText(rawPage, 500);

    if (message.length < 10) {
      return jsonResponse({ error: 'Please write at least 10 characters so we can help.' }, 400);
    }
    if (message.length > 5000) {
      return jsonResponse({ error: 'Message too long (max 5000 chars).' }, 400);
    }

    // D1-based rate limit (works across all Worker instances)
    if (!(await checkRateD1(context.env.DB, clientIp))) {
      return jsonResponse({ error: 'Too many submissions. Please wait 10 minutes and try again.' }, 429);
    }

    await context.env.DB.prepare(
      `INSERT INTO site_reviews (id, name, message, page, status, created_at)
       VALUES (?, ?, ?, ?, 'new', datetime('now'))`
    ).bind(crypto.randomUUID(), name, message, page).run();

    return jsonResponse({ ok: true }, 201);
  } catch (err) {
    return jsonResponse({ error: 'Server error. Please try again later.' }, 500);
  }
};

// ─── GET: admin reads all reviews (newest first) ────────────────────────────
export const onRequestGet: PagesFunction<Env> = async (context) => {
  if (!context.env.DB) {
    return jsonResponse({ error: 'Service temporarily unavailable.' }, 503);
  }
  const url = new URL(context.request.url);
  const token = url.searchParams.get('admin');
  const expectedToken = context.env.SITE_REVIEW_ADMIN_TOKEN || ADMIN_TOKEN_FALLBACK;
  if (!expectedToken) {
    return jsonResponse({ error: 'Admin token not configured. Set SITE_REVIEW_ADMIN_TOKEN env var in Cloudflare Pages dashboard → Settings → Environment variables.' }, 503);
  }
  if (!token || token !== expectedToken) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }
  try {
    // Auto-create the table if it doesn't exist (zero-setup deploy)
    await ensureTable(context.env.DB);
    const result = await context.env.DB.prepare(
      `SELECT id, name, message, page, status, created_at FROM site_reviews
       ORDER BY created_at DESC LIMIT 500`
    ).all();
    const reviews = result.results || [];
    const newCount = reviews.filter((r: Record<string, unknown>) => r.status === 'new').length;
    return jsonResponse({ total: reviews.length, newCount, reviews }, 200);
  } catch (err) {
    return jsonResponse({ error: 'Server error.' }, 500);
  }
};

// ─── PATCH: admin updates review status ────────────────────────────────────
export const onRequestPatch: PagesFunction<Env> = async (context) => {
  if (!context.env.DB) {
    return jsonResponse({ error: 'Service temporarily unavailable.' }, 503);
  }
  const url = new URL(context.request.url);
  const token = url.searchParams.get('admin');
  const expectedToken = context.env.SITE_REVIEW_ADMIN_TOKEN || ADMIN_TOKEN_FALLBACK;
  if (!expectedToken) {
    return jsonResponse({ error: 'Admin token not configured. Set SITE_REVIEW_ADMIN_TOKEN env var in Cloudflare Pages dashboard → Settings → Environment variables.' }, 503);
  }
  if (!token || token !== expectedToken) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }
  try {
    // Auto-create the table if it doesn't exist (zero-setup deploy)
    await ensureTable(context.env.DB);
    const body = await context.request.json().catch(() => null);
    if (!body || typeof (body as Record<string, unknown>).id !== 'string' || typeof (body as Record<string, unknown>).status !== 'string') {
      return jsonResponse({ error: 'Invalid request' }, 400);
    }
    const validStatuses = ['new', 'read', 'resolved'];
    const status = (body as Record<string, string>).status;
    if (!validStatuses.includes(status)) {
      return jsonResponse({ error: 'Invalid status' }, 400);
    }
    const id = sanitizePlainText((body as Record<string, string>).id, 100);
    await context.env.DB.prepare(
      `UPDATE site_reviews SET status = ? WHERE id = ?`
    ).bind(status, id).run();
    return jsonResponse({ ok: true, review: { id, status } }, 200);
  } catch (err) {
    return jsonResponse({ error: 'Server error.' }, 500);
  }
};
