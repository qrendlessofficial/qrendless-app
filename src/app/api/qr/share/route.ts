export const runtime = 'edge';

/**
 * POST /api/qr/share
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side short-link fallback for the Customize QR "Share Design Link"
 * feature.
 *
 * When the LZ-String-compressed design state exceeds the safe URL length
 * (~8KB), the client POSTs it here. We store it in the DB and return a short
 * ID. The client then builds a URL like `/?s=<id>` and the receiver fetches
 * the design state from /api/qr/share/[id].
 *
 * Security hardening (v3):
 * - Zod schema validation (no raw type casts)
 * - Cryptographically secure IDs via nanoid (not predictable CUIDs)
 * - 30-day automatic expiry (prevents infinite DB growth)
 * - Generic error messages (no size leakage)
 * - Rate limiting + CORS/CSRF via middleware.ts
 *
 * Request body:  { "state": "<compressed-lz-string>" }
 * Response:      { "id": "<nanoid>", "url": "/?s=<nanoid>" }
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { nanoid } from 'nanoid';
import { getDb } from '@/lib/db';
import { logger } from '@/lib/logger';

// Cloudflare Edge compatibility: Prisma Client requires the Node.js runtime
// because it uses the libquery native engine. On Cloudflare Pages,
// @cloudflare/next-on-pages provides a Node.js compatibility layer for
// routes that use runtime = 'nodejs'. The scan route uses runtime = 'edge'
// because it only needs WASM-based image processing (no database).
export const runtime = 'nodejs';

// ─── Constants ──────────────────────────────────────────────────────────────
const MAX_STATE_BYTES = 256 * 1024; // 256KB — plenty for any QR design state
const SHARE_EXPIRY_DAYS = 30; // Auto-expire after 30 days

// ─── Zod Schema ─────────────────────────────────────────────────────────────
const ShareCreateSchema = z.object({
  state: z.string()
    .min(1, 'State must not be empty.')
    .max(MAX_STATE_BYTES, 'Payload too large.'),
});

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
    const parsed = ShareCreateSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstError?.message || 'Invalid payload.' },
        { status: 400 }
      );
    }

    // Validate the compressed state doesn't contain obviously malicious content.
    // The state is LZ-String compressed, so we check for known dangerous patterns
    // in the compressed form as a best-effort server-side defense.
    const stateValue = parsed.data.state;
    const lowerState = stateValue.toLowerCase();
    const maliciousPatterns = ['<script', 'javascript:', 'onerror=', 'onload=', 'onclick=', '<iframe', '<object', '<embed'];
    if (maliciousPatterns.some((p) => lowerState.includes(p))) {
      return NextResponse.json(
        { error: 'Invalid payload content.' },
        { status: 400 }
      );
    }

    // Generate cryptographically secure ID (not predictable CUID)
    const shareId = nanoid(21);

    // Set 30-day expiry to prevent infinite DB growth
    const expiresAt = new Date(Date.now() + SHARE_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    const db = await getDb();
    const record = await db.qrShareLink.create({
      data: {
        id: shareId,
        state: parsed.data.state,
        expiresAt,
      },
      select: { id: true },
    });

    return NextResponse.json({
      id: record.id,
      url: `/?s=${record.id}`,
    });
  } catch (err) {
    // Generic error — no internal details or exact size leaked
    logger.error('[api/qr/share] POST failed:', err);
    return NextResponse.json(
      { error: 'Failed to store share state.' },
      { status: 500 }
    );
  }
}

export async function GET() {
  // Listing all shares is intentionally not supported — privacy.
  return NextResponse.json(
    { error: 'Use GET /api/qr/share/[id] to fetch a specific share.' },
    { status: 405 }
  );
}
