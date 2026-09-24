export const dynamic = 'force-static';
export const dynamicParams = false;

// Required for static export with output: 'export': dynamic routes must
// declare generateStaticParams. Returns a single placeholder path so
// Next.js can statically render one entry at build time. Production
// traffic for real IDs is served by the Cloudflare Pages Function at
// functions/api/qr/share/[id].ts (with D1 access).
export function generateStaticParams() {
  return [{ params: { id: 'placeholder' } }];
}


/**


 * GET /api/qr/share/[id]
 * ─────────────────────────────────────────────────────────────────────────────
 * Fetches the stored compressed design state for a Customize QR share link.
 *
 * Security hardening (v3):
 * - ID format validation (nanoid: alphanumeric, 21 chars)
 * - Lazy cleanup of expired records on read
 * - Generic error messages (no information leakage)
 * - Rate limiting via middleware.ts
 *
 * Response:  { "id": "<id>", "state": "<compressed-lz-string>" }
 *   404 if the ID doesn't exist.
 *   410 if the share link has expired.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { logger } from '@/lib/logger';

// ─── ID Validation ──────────────────────────────────────────────────────────
// nanoid(21) generates URL-safe alphanumeric strings: A-Za-z0-9_-
const SHARE_ID_REGEX = /^[A-Za-z0-9_-]{10,30}$/;

const ShareIdSchema = z.object({
  id: z.string().regex(SHARE_ID_REGEX, 'Invalid share link ID format.'),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Validate ID format before hitting the database
    const parsed = ShareIdSchema.safeParse({ id });
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid share link ID.' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const record = await db.qrShareLink.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, state: true, expiresAt: true },
    });

    if (!record) {
      return NextResponse.json(
        { error: 'Share link not found or expired.' },
        { status: 404 }
      );
    }

    // Honor expiry if set
    if (record.expiresAt && record.expiresAt.getTime() < Date.now()) {
      // Lazy cleanup: delete expired record to keep DB small
      try {
        await db.qrShareLink.delete({ where: { id: record.id } });
      } catch {
        // Ignore delete errors (record may have been deleted by concurrent request)
      }

      return NextResponse.json(
        { error: 'Share link has expired.' },
        { status: 410 }
      );
    }

    return NextResponse.json({
      id: record.id,
      state: record.state,
    });
  } catch (err) {
    logger.error('[api/qr/share/[id]] GET failed:', err);
    return NextResponse.json(
      { error: 'Failed to fetch share state.' },
      { status: 500 }
    );
  }
}
