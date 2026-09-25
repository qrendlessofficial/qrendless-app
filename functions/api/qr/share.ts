/**
 * POST /api/qr/share
 * ─────────────────────────────────────────────────────────────────────────────
 * Cloudflare Pages Function — creates short share links for QR designs.
 *
 * When the LZ-String-compressed design state exceeds the safe URL length
 * (~8KB), the client POSTs it here. We store it in D1 and return a short ID.
 *
 * Security:
 * - Cryptographically secure IDs via crypto.randomUUID()
 * - 30-day automatic expiry
 * - Generic error messages
 * - Malicious pattern detection
 */

interface Env {
  DB?: D1Database;
}

const MAX_STATE_BYTES = 256 * 1024; // 256KB
const SHARE_EXPIRY_DAYS = 30;

export const onRequestPost: PagesFunction<Env> = async (context) => {
  // ─── CSRF protection: reject cross-origin requests ─────────────────────
  const origin = context.request.headers.get('Origin');
  if (origin && origin !== 'https://qrendless.pro' && origin !== 'https://www.qrendless.pro') {
    return new Response(JSON.stringify({ error: 'Cross-origin requests not allowed.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // ─── Check D1 binding ────────────────────────────────────────────────────
  if (!context.env.DB) {
    return new Response(JSON.stringify({ error: 'Service temporarily unavailable.' }), {
      status: 503,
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

    const { state } = body as { state: string };

    // ─── Validation ────────────────────────────────────────────────────────
    if (!state || typeof state !== 'string' || state.length === 0) {
      return new Response(JSON.stringify({ error: 'State must not be empty.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (state.length > MAX_STATE_BYTES) {
      return new Response(JSON.stringify({ error: 'Payload too large.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Check for malicious patterns
    const lowerState = state.toLowerCase();
    const maliciousPatterns = ['<script', 'javascript:', 'onerror=', 'onload=', 'onclick=', '<iframe', '<object', '<embed'];
    if (maliciousPatterns.some((p) => lowerState.includes(p))) {
      return new Response(JSON.stringify({ error: 'Invalid payload content.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ─── Generate secure ID ────────────────────────────────────────────────
    const shareId = crypto.randomUUID().replace(/-/g, '').substring(0, 21);

    // ─── Save to D1 ────────────────────────────────────────────────────────
    const expiresAt = new Date(Date.now() + SHARE_EXPIRY_DAYS * 24 * 60 * 60 * 1000)
      .toISOString().replace('T', ' ').substring(0, 19);

    await context.env.DB.prepare(
      `INSERT INTO qr_share_links (id, state, created_at, expires_at) VALUES (?, ?, datetime('now'), ?)`
    ).bind(shareId, state, expiresAt).run();

    return new Response(JSON.stringify({
      id: shareId,
      url: `/?s=${shareId}`,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/qr/share] POST failed:', err);
    return new Response(JSON.stringify({ error: 'Failed to store share state.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const onRequestGet: PagesFunction = async () => {
  return new Response(JSON.stringify({ error: 'Use GET /api/qr/share/:id to fetch a specific share.' }), {
    status: 405,
    headers: { 'Content-Type': 'application/json' },
  });
};
