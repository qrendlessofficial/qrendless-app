export const dynamic = 'force-static';

/**


 * POST /api/reply
 * ─────────────────────────────────────────────────────────────────────────────
 * Next.js API Route — sends reply draft to admin Gmail via Email Worker
 *
 * This mirrors the Cloudflare Pages Function (functions/api/reply.ts) for
 * local development. In production, the Pages Function handles this.
 *
 * Security:
 * - Input validation (to, replyMessage)
 * - Rate limiting (max 10 replies per minute per IP)
 * - Reply length limit (5000 chars)
 * - Email format validation
 * - No third-party services
 */

import { NextRequest, NextResponse } from 'next/server';

// Simple in-memory rate limiter
const replyTimestamps = new Map<string, number[]>();
const MAX_REPLIES_PER_MINUTE = 10;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = replyTimestamps.get(ip) || [];
  const recent = timestamps.filter((t) => now - t < 60_000);

  if (recent.length >= MAX_REPLIES_PER_MINUTE) {
    return true;
  }

  recent.push(now);
  replyTimestamps.set(ip, recent);
  return false;
}

export async function POST(request: NextRequest) {
  // Rate limiting
  const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid request body.' },
        { status: 400 }
      );
    }

    const { to, toName, replyMessage, originalMessage } = body as Record<string, string>;

    // Validation
    const errors: string[] = [];
    if (!to || typeof to !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.trim())) {
      errors.push('Please provide a valid recipient email address.');
    }
    if (!replyMessage || typeof replyMessage !== 'string' || replyMessage.trim().length < 2 || replyMessage.trim().length > 5000) {
      errors.push('Reply message must be between 2 and 5000 characters.');
    }

    if (errors.length > 0) {
      return NextResponse.json(
        { error: errors[0] },
        { status: 400 }
      );
    }

    // Call Email Worker
    const workerUrl = process.env.EMAIL_WORKER_URL || 'https://qrendless-email-worker.qrendless-official.workers.dev';

    const workerRes = await fetch(workerUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'reply',
        to: to.trim(),
        toName: (toName || 'User').trim(),
        replyMessage: replyMessage.trim(),
        originalMessage: (originalMessage || '').trim(),
      }),
    });

    if (!workerRes.ok) {
      const errData = await workerRes.json().catch(() => ({ error: 'Unknown error' })) as Record<string, string>;
      console.error('[api/reply] Worker error:', errData);
      return NextResponse.json(
        { error: 'Failed to send reply draft. Please try again.' },
        { status: 500 }
      );
    }

    const result = await workerRes.json().catch(() => ({})) as Record<string, unknown>;
    return NextResponse.json({
      success: true,
      version: result.version || 'unknown',
    });
  } catch (err) {
    console.error('[api/reply] POST failed:', err);
    return NextResponse.json(
      { error: 'Failed to send reply draft. Please try again.' },
      { status: 500 }
    );
  }
}
