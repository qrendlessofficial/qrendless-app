/**
 * Site Review Banner API — TEMPORARY (5–10 day upgrade window)
 * ─────────────────────────────────────────────────────────────────────────────
 * POST /api/site-reviews   — anonymous user submits a review/issue from the
 *                              popup banner on the homepage. No login required.
 * GET  /api/site-reviews?admin=SECRET  — admin reads all collected reviews
 *                                          sorted newest-first.
 * PATCH /api/site-reviews?admin=SECRET — admin updates review status
 *                                          (new → read → resolved)
 *
 * Storage: standalone `SiteReview` table (no relations). After the upgrade
 * window, drop the table + delete this route — zero trace.
 *
 * Security:
 *  - Server-side validation (min 10 chars, max 5000)
 *  - Honeypot field silently rejects bot submissions
 *  - In-memory rate limit: 3 submissions per IP per 10 minutes
 *  - Admin GET/PATCH requires secret token (env var SITE_REVIEW_ADMIN_TOKEN)
 *  - No CORS headers (same-origin only — Next.js default)
 *  - No personal data shared with third parties
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

// Admin secret token. Set SITE_REVIEW_ADMIN_TOKEN env var in production.
// Dev fallback lets you test locally without setup.
const ADMIN_TOKEN = process.env.SITE_REVIEW_ADMIN_TOKEN || 'dev-admin-token-change-me';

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
  if (fwd) return fwd.split(',')[0]!.trim();
  return 'unknown';
}

// ─── POST: anonymous user submits a review ──────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    // Coerce + bound all inputs defensively
    const name =
      typeof body.name === 'string' ? body.name.trim().slice(0, 100) : '';
    const message =
      typeof body.message === 'string' ? body.message.trim() : '';
    const page =
      typeof body.page === 'string' ? body.page.slice(0, 500) : '';
    const honeypot =
      typeof body.hp === 'string' ? body.hp : '';

    // Honeypot: if filled, silently pretend success (don't tell the bot it failed)
    if (honeypot) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    // Validate message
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

    // Save to DB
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
    if (!token || token !== ADMIN_TOKEN) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json().catch(() => null);
    if (!body || typeof body.id !== 'string' || typeof body.status !== 'string') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }
    const validStatuses = ['new', 'read', 'resolved'];
    if (!validStatuses.includes(body.status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }
    const db = await getDb();
    const updated = await db.siteReview.update({
      where: { id: body.id },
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
