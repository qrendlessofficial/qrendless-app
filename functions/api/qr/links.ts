/**
 * POST /api/qr/links — Create a Dynamic QR Link
 * ─────────────────────────────────────────────────────────────────────────────
 * Cloudflare Pages Function
 *
 * Creates a new dynamic QR link that can be tracked + redirected.
 * The QR code encodes: https://qrendless.pro/r/:id
 * After printing, the destination_url can be changed via PUT /api/qr/links/:id
 *
 * No login required — uses anonymous owner_token stored in localStorage.
 *
 * Request body:
 *   { destination_url: string, title?: string, owner_token: string }
 *
 * Response:
 *   { id: string, short_url: string, destination_url: string }
 *
 * 90-day auto-expiry built into the schema.
 */

interface Env {
  DB?: D1Database;
}

const MAX_URL_LENGTH = 2048;

export const onRequestPost: PagesFunction<Env> = async (context) => {
  if (!context.env.DB) {
    return Response.json({ error: 'Service temporarily unavailable.' }, { status: 503 });
  }

  try {
    const body = await context.request.json().catch(() => null);
    if (!body) {
      return Response.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    const { destination_url, title, owner_token } = body as {
      destination_url: string;
      title?: string;
      owner_token: string;
    };

    // ─── Validation ────────────────────────────────────────────────────────
    if (!destination_url || typeof destination_url !== 'string') {
      return Response.json({ error: 'destination_url is required.' }, { status: 400 });
    }

    if (!owner_token || typeof owner_token !== 'string' || owner_token.length < 10) {
      return Response.json({ error: 'owner_token is required.' }, { status: 400 });
    }

    if (destination_url.length > MAX_URL_LENGTH) {
      return Response.json({ error: 'URL too long.' }, { status: 400 });
    }

    // Validate URL format
    try {
      const urlObj = new URL(destination_url);
      if (!['http:', 'https:'].includes(urlObj.protocol)) {
        return Response.json({ error: 'Only http/https URLs are allowed.' }, { status: 400 });
      }
    } catch {
      return Response.json({ error: 'Invalid URL format.' }, { status: 400 });
    }

    // ─── Generate short ID ─────────────────────────────────────────────────
    const id = crypto.randomUUID().replace(/-/g, '').substring(0, 8);

    // ─── Insert into D1 ────────────────────────────────────────────────────
    await context.env.DB.prepare(
      `INSERT INTO qr_links (id, destination_url, title, owner_token, created_at, updated_at, expires_at, is_active, scan_count, unique_scan_count)
       VALUES (?, ?, ?, ?, datetime('now'), datetime('now'), datetime('now', '+90 days'), 1, 0, 0)`
    ).bind(id, destination_url, title || null, owner_token).run();

    return Response.json({
      id,
      short_url: `https://qrendless.pro/r/${id}`,
      destination_url,
      expires_at: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    });

  } catch (err) {
    console.error('[api/qr/links] POST failed:', err);
    return Response.json({ error: 'Failed to create link.' }, { status: 500 });
  }
};

/**
 * GET /api/qr/links?token=:owner_token — List all links for an owner
 */
export const onRequestGet: PagesFunction<Env> = async (context) => {
  if (!context.env.DB) {
    return Response.json({ error: 'Service temporarily unavailable.' }, { status: 503 });
  }

  try {
    const url = new URL(context.request.url);
    const token = url.searchParams.get('token');

    if (!token || token.length < 10) {
      return Response.json({ error: 'Token is required.' }, { status: 400 });
    }

    const links = await context.env.DB.prepare(
      `SELECT id, destination_url, title, created_at, updated_at, expires_at, is_active, scan_count, unique_scan_count
       FROM qr_links
       WHERE owner_token = ?
       ORDER BY created_at DESC`
    ).bind(token).all();

    return Response.json({ links: links.results || [] });

  } catch (err) {
    console.error('[api/qr/links] GET failed:', err);
    return Response.json({ error: 'Failed to fetch links.' }, { status: 500 });
  }
};
