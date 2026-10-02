export const dynamic = 'force-static';

/**
 * Site Review Banner API — TEMPORARY (5–10 day upgrade window)
 * ─────────────────────────────────────────────────────────────────────────────
 * POST /api/site-reviews   — anonymous user submits a review/issue from the
 *                              popup banner on the homepage. No login required.
 *                              All input is sanitized to plain text only.
 * GET  /api/site-reviews?admin=SECRET  — admin reads all collected reviews
 *                                          sorted newest-first.
 * PATCH /api/site-reviews?admin=SECRET — admin updates review status
 *                                          (new → read → resolved)
 *
 * Storage: standalone `SiteReview` table (no relations). After the upgrade
 * window, drop the table + delete this route — zero trace.
 *
 * Security (defense in depth — 5 layers):
 *  1. Plain-text sanitizer (src/lib/sanitize-plain-text.ts)
 *     Strips HTML comments, <script>/<style>/<iframe>/<svg>/etc. blocks,
 *     all HTML tags, HTML entities (decoded + re-stripped), markdown images
 *     and links, data: URIs (base64), control chars + BOM + zero-width chars.
 *     Result is guaranteed plain Unicode text — safe to store/render anywhere.
 *  2. Server-side validation (min 10 chars, max 5000)
 *  3. Honeypot field silently rejects bot submissions (returns 201 to fool bots)
 *  4. In-memory rate limit: 3 submissions per IP per 10 minutes
 *  5. Admin GET/PATCH requires secret token (env var SITE_REVIEW_ADMIN_TOKEN)
 *  - No CORS headers (same-origin only — Next.js default)
 *  - Prisma parameterizes all SQL (no injection risk)
 *  - No personal data shared with third parties
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { sanitizePlainText } from '@/lib/sanitize-plain-text';

// Admin secret token. Set SITE_REVIEW_ADMIN_TOKEN env var in production.
// L6 SECURITY FIX: Removed 'dev-admin-token-change-me' default — footgun
// even though this route is force-static. Now returns 503 if env var is unset.
const ADMIN_TOKEN = process.env.SITE_REVIEW_ADMIN_TOKEN || '';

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

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) {
    const first = fwd.split(',')[0];
    return first ? first.trim() : 'unknown';
  }
  return 'unknown';
}

// ─── POST: anonymous user submits a review ──────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    // ─── Sanitize ALL user input to plain text only ────────────────────────
    // Order matters: sanitize first, THEN validate length/content. This guarantees
    // nothing executable or image-based ever reaches the database.
    const rawName = typeof body.name === 'string' ? body.name : '';
    const rawMessage = typeof body.message === 'string' ? body.message : '';
    const rawPage = typeof body.page === 'string' ? body.page : '';
    const honeypot = typeof body.hp === 'string' ? body.hp : '';

    const name = sanitizePlainText(rawName, 100);
    const message = sanitizePlainText(rawMessage, 5000);
    const page = sanitizePlainText(rawPage, 500);

    // Honeypot: if filled, silently pretend success (don't tell the bot it failed)
    if (honeypot) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    // Validate sanitized message length
    if (message.length < 10) {
      return NextResponse.json(
        { error: 'Please write at least 10 characters so we can help.' },
        { status: 400 }
      );
    }
    if (message.length > 5000) {
      return NextResponse.json(
        { error: 'Message too long (max 5000 chars).' },
        { status: 400 }
      );
    }

    // Rate limit
    const ip = getClientIp(req);
    if (!checkRate(ip)) {
      return NextResponse.json(
        { error: 'Too many submissions. Please wait 10 minutes and try again.' },
        { status: 429 }
      );
    }

    // Save to DB — guaranteed plain text at this point
    const db = await getDb();
    await db.siteReview.create({
      data: { name, message, page },
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error('[site-reviews] POST error:', err);
    return NextResponse.json(
      { error: 'Server error. Please try again later.' },
      { status: 500 }
    );
  }
}

// ─── GET: admin reads all reviews (newest first) ────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const token = url.searchParams.get('admin');
    // L6 SECURITY FIX: 503 if admin token is not configured
    if (!ADMIN_TOKEN) {
      return new Response('Server not configured', { status: 503 });
    }
    if (!token || token !== ADMIN_TOKEN) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const db = await getDb();
    const reviews = await db.siteReview.findMany({
      orderBy: { createdAt: 'desc' },
      take: 500, // cap to last 500 to keep response small
      select: {
        id: true,
        name: true,
        message: true,
        page: true,
        status: true,
        createdAt: true,
        // honeypot intentionally excluded from response (no value to admin)
      },
    });
    const newCount = reviews.filter((r) => r.status === 'new').length;
    return NextResponse.json({
      total: reviews.length,
      newCount,
      reviews,
    });
  } catch (err) {
    console.error('[site-reviews] GET error:', err);
    return NextResponse.json(
      { error: 'Server error.' },
      { status: 500 }
    );
  }
}

// ─── PATCH: admin updates review status (new → read → resolved) ─────────────
export async function PATCH(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const token = url.searchParams.get('admin');
    // L6 SECURITY FIX: 503 if admin token is not configured
    if (!ADMIN_TOKEN) {
      return new Response('Server not configured', { status: 503 });
    }
    if (!token || token !== ADMIN_TOKEN) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json().catch(() => null);
    if (!body || typeof body.id !== 'string' || typeof body.status !== 'string') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }
    // Sanitize the id field too (defensive — should be a CUID, but no harm)
    const id = sanitizePlainText(body.id, 100);
    const validStatuses = ['new', 'read', 'resolved'];
    if (!validStatuses.includes(body.status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }
    const db = await getDb();
    const updated = await db.siteReview.update({
      where: { id },
      data: { status: body.status },
      select: { id: true, status: true },
    });
    return NextResponse.json({ ok: true, review: updated });
  } catch (err) {
    console.error('[site-reviews] PATCH error:', err);
    return NextResponse.json(
      { error: 'Server error.' },
      { status: 500 }
    );
  }
}
