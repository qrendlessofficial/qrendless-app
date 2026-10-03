/**
 * POST /api/reply
 * ─────────────────────────────────────────────────────────────────────────────
 * Cloudflare Pages Function — sends reply emails from support@qrendless.pro
 * to users who submitted the contact form.
 *
 * Calls the Email Worker (which has send_email binding) to send the reply.
 *
 * Security:
 * - Input validation (to, replyMessage)
 * - Rate limiting (max 10 replies per minute per IP)
 * - Reply length limit (5000 chars)
 * - Email format validation
 * - No third-party services
 */

interface Env {
  EMAIL_WORKER_URL?: string;
  EMAIL_SECRET?: string;
}

// Simple in-memory rate limiter (resets on Worker restart, which is fine)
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

export const onRequestPost: PagesFunction<Env> = async (context) => {
  // C1 SECURITY FIX: This endpoint is dead code (no caller in src/) but was
  // exploitable as an open email relay. Disabled to prevent abuse.
  return new Response(JSON.stringify({ error: 'Not Found' }), {
    status: 404,
    headers: { 'Content-Type': 'application/json' },
  });

  // eslint-disable-next-line no-unreachable
  // ─── CSRF protection: reject cross-origin requests ─────────────────────
  const origin = context.request.headers.get('Origin');
  if (origin && origin !== 'https://qrendless.pro' && origin !== 'https://www.qrendless.pro') {
    return new Response(JSON.stringify({ error: 'Cross-origin requests not allowed.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // ─── Rate limiting ────────────────────────────────────────────────────────
  const ip = context.request.headers.get('CF-Connecting-IP') || 'unknown';
  if (isRateLimited(ip)) {
    return new Response(JSON.stringify({ error: 'Too many requests. Please wait a moment.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await context.request.json().catch(() => null);
    if (!body) {
      return new Response(JSON.stringify({ error: 'Invalid request body.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { to, toName, replyMessage, originalMessage } = body as Record<string, string>;

    // ─── Validation ────────────────────────────────────────────────────────
    const errors: string[] = [];
    if (!to || typeof to !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.trim())) {
      errors.push('Please provide a valid recipient email address.');
    }
    if (!replyMessage || typeof replyMessage !== 'string' || replyMessage.trim().length < 2 || replyMessage.trim().length > 5000) {
      errors.push('Reply message must be between 2 and 5000 characters.');
    }

    if (errors.length > 0) {
      return new Response(JSON.stringify({ error: errors[0] }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ─── Call Email Worker to send reply ──────────────────────────────────
    const workerUrl = context.env.EMAIL_WORKER_URL || 'https://qrendless-email-worker.qrendless-official.workers.dev';

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (context.env.EMAIL_SECRET) {
      headers['X-Email-Secret'] = context.env.EMAIL_SECRET;
    }

    const workerRes = await fetch(workerUrl, {
      method: 'POST',
      headers,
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
      return new Response(JSON.stringify({ error: 'Failed to send reply. Please try again.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/reply] POST failed:', err);
    return new Response(JSON.stringify({ error: 'Failed to send reply. Please try again.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
