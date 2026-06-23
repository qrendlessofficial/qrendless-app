/**
 * GET /api/qr/share/[id]
 * ─────────────────────────────────────────────────────────────────────────────
 * Fetches the stored compressed design state for a Customize QR share link
 * (audit edge case 11).
 *
 * Response:  { "id": "<id>", "state": "<compressed-lz-string>" }
 *   404 if the ID doesn't exist.
 *
 * The receiver decompresses the state on the client with LZ-String and
 * applies it to the customize store.
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Missing id.' }, { status: 400 });
    }

    const record = await db.qrShareLink.findUnique({
      where: { id },
      select: { id: true, state: true, expiresAt: true },
    });

    if (!record) {
      return NextResponse.json(
        { error: 'Share link not found or expired.' },
        { status: 404 }
      );
    }

    // Honor expiry if set.
    if (record.expiresAt && record.expiresAt.getTime() < Date.now()) {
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
    console.error('[api/qr/share/[id]] GET failed:', err);
    return NextResponse.json(
      { error: 'Failed to fetch share state.' },
      { status: 500 }
    );
  }
}
