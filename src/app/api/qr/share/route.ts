/**
 * POST /api/qr/share
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side short-link fallback for the Customize QR "Share Design Link"
 * feature (audit edge case 11).
 *
 * When the LZ-String-compressed design state exceeds the safe URL length
 * (~8KB), the client POSTs it here. We store it in the DB and return a short
 * ID. The client then builds a URL like `/?s=<id>` and the receiver fetches
 * the design state from /api/qr/share/[id].
 *
 * Request body:  { "state": "<compressed-lz-string>" }
 * Response:      { "id": "<short-id>", "url": "/?s=<short-id>" }
 *
 * The stored state never expires by default (the audit doesn't require
 * expiry). Size is capped at 256KB to prevent abuse.
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

const MAX_STATE_BYTES = 256 * 1024; // 256KB — plenty for any QR design state

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body.state !== 'string') {
      return NextResponse.json(
        { error: 'Missing "state" field in request body.' },
        { status: 400 }
      );
    }

    const state: string = body.state;
    if (state.length > MAX_STATE_BYTES) {
      return NextResponse.json(
        { error: `State too large: ${state.length} bytes (max ${MAX_STATE_BYTES}).` },
        { status: 413 }
      );
    }
    if (state.length === 0) {
      return NextResponse.json(
        { error: 'State must not be empty.' },
        { status: 400 }
      );
    }

    const record = await db.qrShareLink.create({
      data: { state },
      select: { id: true },
    });

    return NextResponse.json({
      id: record.id,
      url: `/?s=${record.id}`,
    });
  } catch (err) {
    console.error('[api/qr/share] POST failed:', err);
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
