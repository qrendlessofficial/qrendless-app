/**
 * Cloudflare Pages Function — GET /api/crash/issues
 * ═══════════════════════════════════════════════════════════════════════════
 * Admin endpoint (Authorization: Bearer ADMIN_TOKEN).
 *
 * Returns the grouped issue list + live stats for the /admin/crashes.html
 * dashboard. One D1 row per unique bug; repeats only ever increment count.
 *
 * Query params:
 *   status = active (default) | open | resolved | regressed | all
 *   limit  = 1..500 (default 200)
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { jsonResponse, requireAdmin, rejectCrossOrigin, type CrashEnv } from './_lib/admin';

interface IssueRow {
  fingerprint: string;
  message: string;
  url: string | null;
  type: string;
  severity: string;
  os: string | null;
  os_version: string | null;
  browser: string | null;
  browser_version: string | null;
  device: string | null;
  screen: string | null;
  language: string | null;
  release: string | null;
  count: number;
  sample_count: number;
  first_seen: number;
  last_seen: number;
  status: string;
  last_blob_key: string | null;
}

const VALID_STATUS = ['active', 'open', 'resolved', 'regressed', 'all'];

export const onRequestGet: PagesFunction<CrashEnv> = async ({ request, env }) => {
  if (rejectCrossOrigin(request)) return jsonResponse({ error: 'Forbidden' }, 403);
  if (!requireAdmin(request, env)) return jsonResponse({ error: 'Forbidden' }, 403);
  if (!env.DB) return jsonResponse({ issues: [], stats: emptyStats() }, 200);

  try {
    const url = new URL(request.url);
    const statusParam = (url.searchParams.get('status') || 'active').toLowerCase();
    const status = VALID_STATUS.includes(statusParam) ? statusParam : 'active';
    const limitRaw = parseInt(url.searchParams.get('limit') || '200', 10);
    const limit = isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 500) : 200;

    // ─── Issue list (parameterized — no string-concatenated SQL) ────────────
    let listSql = `SELECT * FROM crash_issues WHERE 1=1`;
    const binds: string[] = [];
    if (status === 'active') {
      listSql += ` AND status IN ('open','regressed')`;
    } else if (status !== 'all') {
      listSql += ` AND status = ?1`; // value from the VALID_STATUS whitelist
      binds.push(status);
    }
    listSql += ` ORDER BY CASE WHEN status = 'regressed' THEN 0 ELSE 1 END, last_seen DESC LIMIT ${limit}`;

    const issues = await env.DB.prepare(listSql).bind(...binds).all<IssueRow>();

    // ─── Stats (single pass, tiny table) ────────────────────────────────────
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const [byStatus, crashes24h, byOs, byBrowser, byDevice] = await Promise.all([
      env.DB.prepare(
        `SELECT status, COUNT(*) AS issues, COALESCE(SUM(count),0) AS crashes FROM crash_issues GROUP BY status`
      ).all<{ status: string; issues: number; crashes: number }>(),
      env.DB.prepare(
        `SELECT COALESCE(SUM(count),0) AS crashes FROM crash_issues WHERE last_seen > ?1`
      ).bind(dayAgo).first<{ crashes: number }>(),
      env.DB.prepare(
        `SELECT COALESCE(os,'Unknown') AS label, COALESCE(SUM(count),0) AS crashes FROM crash_issues GROUP BY os ORDER BY crashes DESC LIMIT 6`
      ).all<{ label: string; crashes: number }>(),
      env.DB.prepare(
        `SELECT COALESCE(browser,'Unknown') AS label, COALESCE(SUM(count),0) AS crashes FROM crash_issues GROUP BY browser ORDER BY crashes DESC LIMIT 6`
      ).all<{ label: string; crashes: number }>(),
      env.DB.prepare(
        `SELECT COALESCE(device,'Unknown') AS label, COALESCE(SUM(count),0) AS crashes FROM crash_issues GROUP BY device ORDER BY crashes DESC LIMIT 4`
      ).all<{ label: string; crashes: number }>(),
    ]);

    const stats = {
      byStatus: byStatus.results || [],
      crashes24h: crashes24h?.crashes ?? 0,
      byOs: byOs.results || [],
      byBrowser: byBrowser.results || [],
      byDevice: byDevice.results || [],
    };

    return jsonResponse({ issues: issues.results || [], stats }, 200);
  } catch (err) {
    console.error('[api/crash/issues] GET failed:', err);
    return jsonResponse({ issues: [], stats: emptyStats() }, 200);
  }
};

function emptyStats() {
  return { byStatus: [], crashes24h: 0, byOs: [], byBrowser: [], byDevice: [] };
}
