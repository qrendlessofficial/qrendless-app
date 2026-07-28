export const runtime = 'edge';

/**
 * POST /api/contact
 * ─────────────────────────────────────────────────────────────────────────────
 * Saves contact form submissions to the database.
 *
 * Uses the same Prisma + SQLite infrastructure as the Share Link feature
 * (see /api/qr/share). In production on Cloudflare, the PrismaD1 adapter
 * automatically routes writes to Cloudflare D1.
 *
 * Security hardening:
 * - Zod schema validation for all input (name min 2, email valid, message min 10)
 * - Generic error messages (no information leakage)
 * - Rate limiting via middleware.ts
 * - CORS/CSRF via middleware.ts
 * - No personal data shared with third parties
 *
 * Request body:  { "name": "...", "email": "...", "message": "..." }
 * Response:      { "success": true } or { "error": "..." }
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { logger } from '@/lib/logger';

// Node.js runtime required for Prisma Client (same as /api/qr/share)
export const runtime = 'nodejs';

// ─── Zod Schema ─────────────────────────────────────────────────────────────

const ContactSchema = z.object({
  name: z.string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(100, 'Name is too long.'),
  email: z.string()
    .trim()
    .email('Please provide a valid email address.')
    .max(254, 'Email is too long.'),
  message: z.string()
    .trim()
    .min(10, 'Message must be at least 10 characters.')
    .max(5000, 'Message is too long (max 5000 characters).'),
});

// ─── POST Handler ───────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid request body.' },
        { status: 400 }
      );
    }

    // Strict Zod validation
    const parsed = ContactSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstError?.message || 'Invalid input.' },
        { status: 400 }
      );
    }

    const { name, email, message } = parsed.data;

    // Save to database via Prisma (SQLite local / D1 in Cloudflare production)
    const db = await getDb();
    await db.contactSubmission.create({
      data: { name, email, message },
    });

    logger.info('[api/contact] Submission saved:', { name, email: email.substring(0, 3) + '***' });

    return NextResponse.json({ success: true });

  } catch (err) {
    // Generic error — no internal details leaked
    logger.error('[api/contact] POST failed:', err);
    return NextResponse.json(
      { error: 'Failed to send message. Please try again or email us at support@qrendless.pro' },
      { status: 500 }
    );
  }
}

// Other methods not supported
export async function GET() {
  return NextResponse.json(
    { error: 'Use POST to submit a contact message.' },
    { status: 405 }
  );
}
