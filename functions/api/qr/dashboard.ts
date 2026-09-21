/**
 * GET /api/qr/dashboard?token=:owner_token — Dashboard Analytics
 * ─────────────────────────────────────────────────────────────────────────────
 * Cloudflare Pages Function
 *
 * Returns aggregate analytics across ALL dynamic QR links owned by a token.
 * This powers the no-login dashboard at /dashboard
 *
 * No login required — uses anonymous owner_token from localStorage.
 *
 * Response includes:
 *   - Total links, total scans, total unique scans
 *   - Active vs expired links
 *   - Scan trend (last 30 days, daily)
 *   - Country breakdown (top 20)
 *   - Device breakdown
 *   - Per-link summary with scan counts
 *   - Recent activity (last 50 scans across all links)
 *   - 90-day countdown for each link
 */

interface Env {
  DB?: D1Database;
}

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

    // ─── Summary stats ─────────────────────────────────────────────────────
    const summary = await context.env.DB.prepare(
      `SELECT
         COUNT(*) as total_links,
         SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_links,
         SUM(CASE WHEN expires_at < datetime('now') THEN 1 ELSE 0 END) as expired_links,
         SUM(scan_count) as total_scans,
         SUM(unique_scan_count) as total_unique_scans
       FROM qr_links WHERE owner_token = ?`
    ).bind(token).first();

    // ─── Per-link summary ──────────────────────────────────────────────────
    const links = await context.env.DB.prepare(
      `SELECT id, destination_url, title, created_at, updated_at, expires_at,
              is_active, scan_count, unique_scan_count
       FROM qr_links
       WHERE owner_token = ?
       ORDER BY created_at DESC`
    ).bind(token).all();

    // ─── Daily scan trend (last 30 days across all links) ──────────────────
    const dailyTrend = await context.env.DB.prepare(
      `SELECT date(s.scanned_at) as date, COUNT(*) as scans, COUNT(DISTINCT s.ip_hash) as unique_scans
       FROM qr_scans s
       INNER JOIN qr_links l ON s.link_id = l.id
       WHERE l.owner_token = ? AND s.scanned_at >= datetime('now', '-30 days')
       GROUP BY date(s.scanned_at)
       ORDER BY date ASC`
    ).bind(token).all();

    // ─── Country breakdown (all links) ─────────────────────────────────────
    const countries = await context.env.DB.prepare(
      `SELECT s.country, COUNT(*) as count
       FROM qr_scans s
       INNER JOIN qr_links l ON s.link_id = l.id
       WHERE l.owner_token = ?
       GROUP BY s.country
       ORDER BY count DESC
       LIMIT 20`
    ).bind(token).all();

    // ─── Device breakdown (all links) ──────────────────────────────────────
    const devices = await context.env.DB.prepare(
      `SELECT s.device_type, COUNT(*) as count
       FROM qr_scans s
       INNER JOIN qr_links l ON s.link_id = l.id
       WHERE l.owner_token = ?
       GROUP BY s.device_type
       ORDER BY count DESC`
    ).bind(token).all();

    // ─── Recent activity (last 50 scans) ───────────────────────────────────
    const recentActivity = await context.env.DB.prepare(
      `SELECT s.link_id, l.title, l.destination_url, s.scanned_at, s.country, s.city,
              s.device_type, s.browser, s.os
       FROM qr_scans s
       INNER JOIN qr_links l ON s.link_id = l.id
       WHERE l.owner_token = ?
       ORDER BY s.scanned_at DESC
       LIMIT 50`
    ).bind(token).all();

    // ─── Calculate 90-day countdown for each link ──────────────────────────
    const linksWithCountdown = (links.results || []).map((link: any) => {
      const expiresAt = new Date(link.expires_at + 'Z').getTime();
      const now = Date.now();
      const daysLeft = Math.max(0, Math.ceil((expiresAt - now) / (24 * 60 * 60 * 1000)));
      return { ...link, days_left: daysLeft };
    });

    return Response.json({
      summary: summary || { total_links: 0, active_links: 0, expired_links: 0, total_scans: 0, total_unique_scans: 0 },
      links: linksWithCountdown,
      daily_trend: dailyTrend.results || [],
      countries: countries.results || [],
      devices: devices.results || [],
      recent_activity: recentActivity.results || [],
    });

  } catch (err) {
    console.error('[api/qr/dashboard] GET failed:', err);
    return Response.json({ error: 'Failed to fetch dashboard data.' }, { status: 500 });
  }
};
