/**
 * GET /api/qr/share/:id
 * ─────────────────────────────────────────────────────────────────────────────
 * Cloudflare Pages Function — fetches stored QR design state for share links.
 *
 * Security:
 * - ID format validation (alphanumeric, 10-30 chars)
 * - Lazy cleanup of expired records
 * - Generic error messages
 */

interface Env {
  DB?: D1Database;
}

const SHARE_ID_REGEX = /^[A-Za-z0-9]{10,30}$/;

export const onRequestGet: PagesFunction<Env> = async (context) => {
  // ─── Check D1 binding ────────────────────────────────────────────────────
  if (!context.env.DB) {
    return new Response(JSON.stringify({ error: 'Service temporarily unavailable.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    // Extract ID from URL path
    const url = new URL(context.request.url);
    const pathParts = url.pathname.split('/');
    const id = pathParts[pathParts.length - 1];

    // ─── Validate ID format ────────────────────────────────────────────────
    if (!id || !SHARE_ID_REGEX.test(id)) {
      return new Response(JSON.stringify({ error: 'Invalid share link ID.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ─── Fetch from D1 ─────────────────────────────────────────────────────
    const record = await context.env.DB.prepare(
      `SELECT id, state, expires_at FROM qr_share_links WHERE id = ?`
    ).bind(id).first<{ id: string; state: string; expires_at: string | null }>();

    if (!record) {
      return new Response(JSON.stringify({ error: 'Share link not found or expired.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ─── Check expiry ──────────────────────────────────────────────────────
    if (record.expires_at) {
      const expiresAt = new Date(record.expires_at + 'Z').getTime();
      if (expiresAt < Date.now()) {
        // Lazy cleanup: delete expired record
        try {
          await context.env.DB.prepare(
            `DELETE FROM qr_share_links WHERE id = ?`
          ).bind(record.id).run();
        } catch {
          // Ignore delete errors
        }

        return new Response(JSON.stringify({ error: 'Share link has expired.' }), {
          status: 410,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    return new Response(JSON.stringify({
      id: record.id,
      state: record.state,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/qr/share/:id] GET failed:', err);
    return new Response(JSON.stringify({ error: 'Failed to fetch share state.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
