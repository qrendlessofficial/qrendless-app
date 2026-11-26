/**
 * Cloudflare Pages Function — POST /api/crash/resolve
 * ═══════════════════════════════════════════════════════════════════════════
 * Admin endpoint (Authorization: Bearer ADMIN_TOKEN).
 *
 * Body: { "fingerprint": "<16-hex>", "status": "resolved" | "open" }
 *
 * NOTE: "regressed" is never set manually — the ingest pipeline flips
 * resolved → regressed automatically when a fixed bug reappears.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { jsonResponse, requireAdmin, rejectCrossOrigin, type CrashEnv } from './_lib/admin';

export const onRequestPost: PagesFunction<CrashEnv> = async ({ request, env }) => {
  if (rejectCrossOrigin(request)) return jsonResponse({ error: 'Forbidden' }, 403);
  if (!requireAdmin(request, env)) return jsonResponse({ error: 'Forbidden' }, 403);
  if (!env.DB) return jsonResponse({ error: 'Database not configured' }, 503);

  try {
    const body = await request.json().catch(() => null) as { fingerprint?: string; status?: string } | null;
    const fingerprint = (body?.fingerprint || '').trim();
    const status = (body?.status || '').trim();

    if (!/^[0-9a-f]{16}$/.test(fingerprint)) {
      return jsonResponse({ error: 'Invalid fingerprint' }, 400);
    }
    if (status !== 'resolved' && status !== 'open') {
      return jsonResponse({ error: 'status must be "resolved" or "open"' }, 400);
    }

    const result = await env.DB.prepare(
      `UPDATE crash_issues SET status = ?1 WHERE fingerprint = ?2`
    ).bind(status, fingerprint).run();

    if (!result.meta || result.meta.changes === 0) {
      return jsonResponse({ error: 'Issue not found' }, 404);
    }
    return jsonResponse({ success: true, fingerprint, status }, 200);
  } catch (err) {
    console.error('[api/crash/resolve] POST failed:', err);
    return jsonResponse({ error: 'Failed to update issue' }, 500);
  }
};
