/**
 * Cloudflare Pages Function — POST /api/crash/cleanup
 * ═══════════════════════════════════════════════════════════════════════════
 * Admin endpoint (Authorization: Bearer ADMIN_TOKEN).
 *
 * Manual trigger of the retention job (also runs lazily on 2% of ingests and
 * can be wired to a Cloudflare cron trigger later — one endpoint, three ways
 * to run):
 *   - deletes raw events older than 7 days
 *   - deletes their R2 archives
 *   - keeps crash_issues forever (tiny, permanent issue list)
 *
 * Also sweeps ORPHAN R2 archives: a blob whose best-effort delete failed
 * during the 7-day event sweep would otherwise linger forever — the bounded
 * listing here deletes any archive older than BLOB_TTL_MS (90 days), so the
 * bucket can never grow without bound either.
 *
 * Bounded: ≤500 events + ≤500 object keys per invocation — repeat calls
 * until { remaining: 0 }.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { jsonResponse, requireAdmin, rejectCrossOrigin, type CrashEnv } from './_lib/admin';
import { EVENT_TTL_MS, BLOB_TTL_MS } from '../../../src/lib/crash/pipeline';

export const onRequestPost: PagesFunction<CrashEnv> = async ({ request, env }) => {
  if (rejectCrossOrigin(request)) return jsonResponse({ error: 'Forbidden' }, 403);
  if (!requireAdmin(request, env)) return jsonResponse({ error: 'Forbidden' }, 403);
  if (!env.DB) return jsonResponse({ error: 'Database not configured' }, 503);

  try {
    const cutoff = Date.now() - EVENT_TTL_MS;

    const old = await env.DB.prepare(
      `SELECT id, blob_key FROM crash_events WHERE created_at < ?1 LIMIT 500`
    ).bind(cutoff).all<{ id: string; blob_key: string | null }>();
    const rows = old.results || [];

    let deletedBlobs = 0;
    if (rows.length) {
      const ids = rows.map((r) => r.id);
      const placeholders = ids.map(() => '?').join(',');
      await env.DB.prepare(
        `DELETE FROM crash_events WHERE id IN (${placeholders})`
      ).bind(...ids).run();

      if (env.CRASH_BUCKET) {
        for (const row of rows) {
          if (row.blob_key) {
            try {
              await env.CRASH_BUCKET.delete(row.blob_key);
              deletedBlobs++;
            } catch { /* best-effort */ }
          }
        }
      }
    }

    // ─── Orphan archive sweep (R2 objects older than BLOB_TTL_MS = 90d) ────
    let deletedOrphans = 0;
    if (env.CRASH_BUCKET) {
      try {
        const listing = await env.CRASH_BUCKET.list({ prefix: 'crashes/', limit: 500 });
        const orphanCutoff = Date.now() - BLOB_TTL_MS;
        const orphanKeys = (listing.objects || [])
          .filter((o) => o.uploaded && new Date(o.uploaded).getTime() < orphanCutoff)
          .map((o) => o.key);
        for (const key of orphanKeys) {
          try {
            await env.CRASH_BUCKET.delete(key);
            deletedOrphans++;
          } catch { /* best-effort — retried on the next cleanup call */ }
        }
      } catch (err) {
        console.error('[api/crash/cleanup] orphan archive sweep failed:', err);
      }
    }

    const remaining = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM crash_events WHERE created_at < ?1`
    ).bind(cutoff).first<{ n: number }>();

    return jsonResponse({
      success: true,
      deletedEvents: rows.length,
      deletedBlobs,
      deletedOrphans,
      remaining: remaining?.n ?? 0,
    }, 200);
  } catch (err) {
    console.error('[api/crash/cleanup] POST failed:', err);
    return jsonResponse({ error: 'Cleanup failed' }, 500);
  }
};
