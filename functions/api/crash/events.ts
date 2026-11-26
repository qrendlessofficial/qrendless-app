/**
 * Cloudflare Pages Function — GET /api/crash/events
 * ═══════════════════════════════════════════════════════════════════════════
 * Admin endpoint (Authorization: Bearer ADMIN_TOKEN). Raw drill-down.
 *
 *   ?fingerprint=<fp>   → last 10 sampled raw events for one issue
 *                         (inline payload JSON; blob-backed events return their key)
 *   ?blob=<r2-key>      → fetch one archived payload from R2 (CRASH_BUCKET)
 *
 * Read-only. Blob keys are validated (must start with "crashes/") so the
 * endpoint can never be abused as a generic bucket reader.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { jsonResponse, requireAdmin, rejectCrossOrigin, type CrashEnv } from './_lib/admin';

export const onRequestGet: PagesFunction<CrashEnv> = async ({ request, env }) => {
  if (rejectCrossOrigin(request)) return jsonResponse({ error: 'Forbidden' }, 403);
  if (!requireAdmin(request, env)) return jsonResponse({ error: 'Forbidden' }, 403);

  const url = new URL(request.url);
  const fingerprint = (url.searchParams.get('fingerprint') || '').trim();
  const blobKey = (url.searchParams.get('blob') || '').trim();

  // ─── R2 archive fetch ─────────────────────────────────────────────────────
  if (blobKey) {
    if (!/^crashes\/[0-9]{4}\/[0-9]{2}\/[0-9]{2}\/[0-9a-f]{16}\/[\w]+\.json$/.test(blobKey)) {
      return jsonResponse({ error: 'Invalid blob key' }, 400);
    }
    if (!env.CRASH_BUCKET) return jsonResponse({ error: 'Archive not configured' }, 503);
    try {
      const obj = await env.CRASH_BUCKET.get(blobKey);
      if (!obj) return jsonResponse({ error: 'Archive expired or not found' }, 404);
      const text = await obj.text();
      return new Response(text, {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      });
    } catch (err) {
      console.error('[api/crash/events] blob fetch failed:', err);
      return jsonResponse({ error: 'Archive fetch failed' }, 500);
    }
  }

  // ─── Event list for one issue ─────────────────────────────────────────────
  if (!/^[0-9a-f]{16}$/.test(fingerprint)) {
    return jsonResponse({ error: 'Provide ?fingerprint=<16-hex> or ?blob=<key>' }, 400);
  }
  if (!env.DB) return jsonResponse({ events: [] }, 200);

  try {
    const events = await env.DB.prepare(
      `SELECT id, payload, blob_key, created_at FROM crash_events
       WHERE fingerprint = ?1 ORDER BY created_at DESC LIMIT 10`
    ).bind(fingerprint).all<{ id: string; payload: string | null; blob_key: string | null; created_at: number }>();

    return jsonResponse({ events: events.results || [] }, 200);
  } catch (err) {
    console.error('[api/crash/events] GET failed:', err);
    return jsonResponse({ events: [] }, 200);
  }
};
