/**
 * Cloudflare Pages Function — CSP Violation Collector (master prompt P1.2)
 * ─────────────────────────────────────────────────────────────────────────────
 * Receives Content-Security-Policy-Report-Only violation reports that browsers
 * POST to /api/csp-report (the Report-Only Trusted Types header in
 * public/_headers points here via report-uri).
 *
 * Guarantees (master prompt P1.2):
 *   - APPEND-ONLY: this endpoint never mutates state. It emits ONE structured
 *     log line per accepted report (visible in Pages real-time logs /
 *     `wrangler pages deployment tail`). No KV, no D1, no storage binding.
 *   - RATE-LIMITED: 10 reports / minute / client IP (in-memory sliding window,
 *     per-isolate — a best-effort backstop against report storms, not an
 *     audit ledger).
 *   - PRIVACY: query strings are STRIPPED from every URL field before logging
 *     (tool pages carry QR payloads in ?url=... — they must never reach the
 *     log). `script-sample` is dropped entirely: it can embed user-controlled
 *     text. source-file:line identifies the sink without it.
 *   - SILENT: always answers 204 (or 405) without leaking internals, so a
 *     broken collector can never break a page.
 *
 * Volume expectation: TT Report-Only fires once per dangerous-sink use in
 * Chromium. The 283 dangerouslySetInnerHTML JSON-LD writes WILL report — they
 * are known-inert (build-time constants rendered as application/ld+json,
 * which CSP does not govern) and are explicitly whitelisted in the P1.2
 * remediation plan. The rate limiter bounds per-IP cost while real,
 * user-input-fed sinks are found and fixed.
 */

const RATE_LIMIT = 10;            // max reports per window per IP
const RATE_WINDOW_MS = 60 * 1000; // 1-minute sliding window
const MAX_BODY_BYTES = 8 * 1024;  // reject absurd bodies early

/** Sliding-window rate limiter (per-isolate, best-effort). */
const buckets = new Map();

function rateLimited(ip) {
  const now = Date.now();
  let list = buckets.get(ip);
  if (!list) {
    list = [];
    buckets.set(ip, list);
  }
  while (list.length && now - list[0] > RATE_WINDOW_MS) list.shift();
  if (list.length >= RATE_LIMIT) return true;
  list.push(now);
  // Opportunistic map cleanup so long-lived isolates stay bounded.
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (!v.length || now - v[v.length - 1] > RATE_WINDOW_MS) buckets.delete(k);
    }
  }
  return false;
}

/**
 * Strip query strings + fragments from a URL-ish report field.
 * Absolute URLs keep origin+path only; relative refs resolve against the
 * site origin so "blocked-uri": "inline" style values still pass through.
 */
function cleanUrl(raw) {
  if (typeof raw !== 'string' || !raw) return undefined;
  try {
    const u = new URL(raw, 'https://qrendless.pro');
    return u.origin + u.pathname;
  } catch {
    return String(raw).split('?')[0];
  }
}

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  if (url.pathname !== '/api/csp-report') return context.next();

  const noStore = { 'Cache-Control': 'no-store' };

  if (request.method !== 'POST') {
    return new Response(null, {
      status: request.method === 'OPTIONS' ? 204 : 405,
      headers: { Allow: 'POST', ...noStore },
    });
  }

  // Same-origin only: browsers attach Origin on any non-GET; a mismatched
  // Origin means the POST did not come from this site — drop without logging.
  const origin = request.headers.get('origin');
  if (origin) {
    try {
      if (new URL(origin).host !== url.host) {
        return new Response(null, { status: 204, headers: noStore });
      }
    } catch {
      return new Response(null, { status: 204, headers: noStore });
    }
  }

  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (rateLimited(ip)) {
    return new Response(null, { status: 204, headers: noStore });
  }

  let report = null;
  try {
    const raw = await request.text();
    if (raw.length <= MAX_BODY_BYTES) {
      const parsed = JSON.parse(raw);
      // report-uri delivers the legacy { "csp-report": {...} } shape;
      // report-to delivers the field at top level. Accept both.
      report = parsed && (parsed['csp-report'] || parsed);
    }
  } catch {
    // Malformed body — fall through, still answer 204.
  }

  if (report && typeof report === 'object') {
    const entry = {
      ts: new Date().toISOString(),
      directive: report['effective-directive'] || report['violated-directive'],
      disposition: report.disposition,
      blocked: cleanUrl(report['blocked-uri']),
      document: cleanUrl(report['document-uri']),
      source: cleanUrl(report['source-file']),
      line: report['line-number'],
      col: report['column-number'],
      statusCode: report['status-code'],
      ua: (request.headers.get('user-agent') || '').slice(0, 120),
      // script-sample intentionally omitted (user-controlled text risk).
    };
    console.log('[csp-report] ' + JSON.stringify(entry));
  }

  return new Response(null, { status: 204, headers: noStore });
}
