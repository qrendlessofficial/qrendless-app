/**
 * GET /r/:id — Dynamic QR Redirect + Scan Tracking
 * ─────────────────────────────────────────────────────────────────────────────
 * Cloudflare Pages Function
 *
 * When someone scans a dynamic QR code, it hits this endpoint.
 * The function:
 *   1. Looks up the destination URL from D1
 *   2. Logs the scan (country, city, device, browser, OS, timestamp)
 *   3. Increments scan_count on the qr_links record
 *   4. Redirects (302) to the destination URL
 *
 * Geo data comes from Cloudflare's built-in headers (free, no API needed):
 *   - CF-IPCountry, CF-IPCity, CF-IPRegion, CF-IPLatitude, CF-IPLongitude
 *   - CF-IPTimezone
 *
 * Device info is parsed from the User-Agent header.
 *
 * Security:
 *   - ID format validation (alphanumeric, 6-30 chars)
 *   - IP is SHA-256 hashed (privacy-safe, GDPR compliant)
 *   - Rate limiting via Cloudflare (built-in DDoS protection)
 *   - 90-day auto-expiry on links + scans
 */

interface Env {
  DB?: D1Database;
}

const LINK_ID_REGEX = /^[A-Za-z0-9]{6,30}$/;

/** Parse User-Agent into device type, browser, OS */
function parseUserAgent(ua: string): { device: string; browser: string; os: string } {
  const device = /Mobile|Android|iPhone/i.test(ua) ? 'Mobile'
    : /iPad|Tablet/i.test(ua) ? 'Tablet'
    : 'Desktop';

  const browser = /Edg/i.test(ua) ? 'Edge'
    : /Chrome/i.test(ua) && !/Edg/i.test(ua) ? 'Chrome'
    : /Firefox/i.test(ua) ? 'Firefox'
    : /Safari/i.test(ua) && !/Chrome/i.test(ua) ? 'Safari'
    : /Opera|OPR/i.test(ua) ? 'Opera'
    : 'Other';

  const os = /Windows/i.test(ua) ? 'Windows'
    : /Mac OS|MacOS/i.test(ua) ? 'macOS'
    : /Android/i.test(ua) ? 'Android'
    : /iPhone|iPad|iPod/i.test(ua) ? 'iOS'
    : /Linux/i.test(ua) ? 'Linux'
    : 'Other';

  return { device, browser, os };
}

/** Hash IP for privacy (SHA-256, truncated) */
async function hashIP(ip: string): Promise<string> {
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(ip + 'qrendless-salt-v1');
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return 'unknown';
  }
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  // ─── Check D1 binding ────────────────────────────────────────────────────
  if (!env.DB) {
    return new Response('Service temporarily unavailable.', { status: 503 });
  }

  try {
    // Extract ID from URL path
    const url = new URL(request.url);
    const pathParts = url.pathname.split('/');
    const id = pathParts[pathParts.length - 1];

    // ─── Validate ID format ────────────────────────────────────────────────
    if (!id || !LINK_ID_REGEX.test(id)) {
      return new Response('Invalid QR code link.', { status: 400 });
    }

    // ─── Fetch link from D1 ────────────────────────────────────────────────
    const link = await env.DB.prepare(
      `SELECT id, destination_url, is_active, expires_at FROM qr_links WHERE id = ?`
    ).bind(id).first<{ id: string; destination_url: string; is_active: number; expires_at: string | null }>();

    if (!link) {
      return new Response('QR code link not found.', { status: 404 });
    }

    // ─── Check if link is active ───────────────────────────────────────────
    if (!link.is_active) {
      return new Response('This QR code has been deactivated.', { status: 410 });
    }

    // ─── Check expiry (90-day cycle) ───────────────────────────────────────
    if (link.expires_at) {
      const expiresAt = new Date(link.expires_at + 'Z').getTime();
      if (expiresAt < Date.now()) {
        return new Response('This QR code has expired.', { status: 410 });
      }
    }

    // ─── Collect scan data from Cloudflare headers ─────────────────────────
    const headers = request.headers;
    const cf = context as any; // Cloudflare context has cf object

    const country = headers.get('CF-IPCountry') || cf?.request?.cf?.country || 'Unknown';
    const city = headers.get('CF-IPCity') || cf?.request?.cf?.city || null;
    const region = headers.get('CF-IPRegion') || cf?.request?.cf?.region || null;
    const latitude = cf?.request?.cf?.latitude?.toString() || null;
    const longitude = cf?.request?.cf?.longitude?.toString() || null;
    const timezone = headers.get('CF-IPTimezone') || cf?.request?.cf?.timezone || null;

    const userAgent = headers.get('User-Agent') || '';
    const { device, browser, os } = parseUserAgent(userAgent);
    const referrer = headers.get('Referer') || null;

    // Hash IP for unique visitor tracking (privacy-safe)
    const clientIP = headers.get('CF-Connecting-IP') || headers.get('X-Forwarded-For') || '';
    const ipHash = await hashIP(clientIP);

    // ─── Check if this is a unique scan (first time this IP hash sees this link) ──
    const existingScan = await env.DB.prepare(
      `SELECT id FROM qr_scans WHERE link_id = ? AND ip_hash = ? LIMIT 1`
    ).bind(id, ipHash).first();

    const isUnique = existingScan ? 0 : 1;

    // ─── Log the scan to D1 ────────────────────────────────────────────────
    const scanId = crypto.randomUUID().replace(/-/g, '').substring(0, 21);
    await env.DB.prepare(
      `INSERT INTO qr_scans (id, link_id, scanned_at, country, city, region, latitude, longitude, timezone, device_type, browser, os, referrer, ip_hash, is_unique)
       VALUES (?, ?, datetime('now'), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(scanId, id, country, city, region, latitude, longitude, timezone, device, browser, os, referrer, ipHash, isUnique).run();

    // ─── Increment scan count on the link ──────────────────────────────────
    await env.DB.prepare(
      `UPDATE qr_links SET scan_count = scan_count + 1, unique_scan_count = unique_scan_count + ? WHERE id = ?`
    ).bind(isUnique, id).run();

    // ─── Redirect to destination URL ───────────────────────────────────────
    return Response.redirect(link.destination_url, 302);

  } catch (err) {
    console.error('[r/:id] Redirect failed:', err);
    return new Response('An error occurred while processing your request.', { status: 500 });
  }
};
