/**
 * QREndless Crash Monitor — Local Dev Mirror (sandbox only)
 * ═══════════════════════════════════════════════════════════════════════════
 * Bun mini-service on port 3030 that mirrors the PRODUCTION Cloudflare Pages
 * Functions (functions/api/crash/*) 1:1 for sandbox E2E testing:
 *
 *   production                 →  this mirror
 *   Cloudflare D1 (SQLite)     →  bun:sqlite (same SQL schema, same statements)
 *   Cloudflare R2 bucket       →  filesystem blob store ./data/blobs/<key>
 *   SITE_CRASH_MONITOR /       →  dedicated key first (same name as production),
 *   ADMIN_TOKEN (Pages env)       then CRASH_ADMIN_KEY env (default: qrendless-admin-dev)
 *   Pages rate limit 30/min    →  120/min (dev-friendly)
 *
 * All crash-processing rules (validation, PII scrubbing, capping,
 * fingerprinting, severity) come from the SAME shared module the production
 * functions use: functions/api/crash/_lib/pipeline.ts — zero drift.
 *
 * The browser reaches this service through the sandbox gateway using relative
 * URLs with ?XTransformPort=3030 (see src/lib/crash/capture.ts + admin page).
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { Database } from 'bun:sqlite';
import { rmSync, readdirSync, statSync, type Stats } from 'node:fs';
import {
  MAX_BODY_BYTES,
  EVENT_INLINE_LIMIT,
  MAX_EVENTS_PER_FP_PER_DAY,
  CLEANUP_SAMPLE_RATE,
  EVENT_TTL_MS,
  BLOB_TTL_MS,
  extractEvents,
  validateAndSanitize,
  computeFingerprint,
  parseUserAgent,
  type SanitizedCrash,
} from '../../src/lib/crash/pipeline';

const PORT = 3030;
const ADMIN_KEY =
  process.env.SITE_CRASH_MONITOR ||
  process.env['SITE CRASH MONITOR'] ||
  process.env.CRASH_ADMIN_KEY ||
  'qrendless-admin-dev';
const RATE_LIMIT = 120;
const RATE_WINDOW_MS = 60 * 1000;

const DATA_DIR = new URL('./data/', import.meta.url).pathname;
const BLOB_DIR = DATA_DIR + 'blobs/';
await Bun.$`mkdir -p ${BLOB_DIR}`.quiet();

// ─── Database (schema = d1-migrations/0002_crash_monitor.sql, byte-identical) ─
const db = new Database(DATA_DIR + 'crash.db', { create: true });
db.exec('PRAGMA journal_mode = WAL;');
const migrationSql = await Bun.file(
  new URL('../../d1-migrations/0002_crash_monitor.sql', import.meta.url)
).text();
db.exec(migrationSql);

// ─── Rate limiter ───────────────────────────────────────────────────────────
const buckets = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  let list = buckets.get(ip);
  if (!list) { list = []; buckets.set(ip, list); }
  while (list.length && now - list[0] > RATE_WINDOW_MS) list.shift();
  if (list.length >= RATE_LIMIT) return true;
  list.push(now);
  return false;
}

// ─── Helpers ────────────────────────────────────────────────────────────────
function randomId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => (b % 36).toString(36)).join('').padEnd(21, '0').slice(0, 21);
}

function blobKeyFor(fp: string, id: string, now: Date): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `crashes/${y}/${m}/${d}/${fp}/${id}.json`;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    },
  });
}

function silent204(): Response {
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}

function checkAdmin(req: Request): boolean {
  const auth = req.headers.get('Authorization') || '';
  const token = auth.replace(/^Bearer\s+/i, '');
  return token.length === ADMIN_KEY.length && token === ADMIN_KEY;
}

function blobPath(key: string): string {
  // key validated by caller; sandbox R2-mirror root
  return BLOB_DIR + key.replaceAll('..', '_');
}

// ─── Per-event processing (mirrors functions/api/crash/ingest.ts exactly) ──
async function processOne(crash: SanitizedCrash, fingerprint: string, now: number): Promise<void> {
  db.query(
    `INSERT INTO crash_issues (
       fingerprint, message, url, type, severity, os, os_version,
       browser, browser_version, device, screen, language, release,
       count, sample_count, first_seen, last_seen, status, last_blob_key
     ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, 1, 0, ?14, ?14, 'open', NULL)
     ON CONFLICT(fingerprint) DO UPDATE SET
       count = count + 1,
       last_seen = excluded.last_seen,
       status = CASE WHEN crash_issues.status = 'resolved' THEN 'regressed' ELSE crash_issues.status END`
  ).run(
    fingerprint, crash.message, crash.url, crash.type, crash.severity,
    crash.context.os, crash.context.osVersion,
    crash.context.browser, crash.context.browserVersion,
    crash.context.device, crash.context.screen, crash.context.language,
    crash.release, now,
  );

  const dayAgo = now - 24 * 60 * 60 * 1000;
  const sample = db.query(
    `SELECT COUNT(*) AS n FROM crash_events WHERE fingerprint = ?1 AND created_at > ?2`
  ).get(fingerprint, dayAgo) as { n: number } | null;

  if (sample && sample.n < MAX_EVENTS_PER_FP_PER_DAY) {
    const id = randomId();
    const payloadJson = JSON.stringify(crash);

    let blobKey: string | null = null;
    let inlinePayload: string | null = payloadJson;

    if (payloadJson.length > EVENT_INLINE_LIMIT) {
      blobKey = blobKeyFor(fingerprint, id, new Date(now));
      try {
        await Bun.write(blobPath(blobKey), payloadJson);
        inlinePayload = null;
      } catch {
        blobKey = null;
        inlinePayload = payloadJson.slice(0, EVENT_INLINE_LIMIT);
      }
    }

    db.query(
      `INSERT INTO crash_events (id, fingerprint, payload, blob_key, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5)`
    ).run(id, fingerprint, inlinePayload, blobKey, now);

    if (blobKey) {
      db.query(`UPDATE crash_issues SET last_blob_key = ?1, sample_count = sample_count + 1 WHERE fingerprint = ?2`)
        .run(blobKey, fingerprint);
    } else {
      db.query(`UPDATE crash_issues SET sample_count = sample_count + 1 WHERE fingerprint = ?1`)
        .run(fingerprint);
    }
  }
}

// ─── Ingest pipeline (mirrors functions/api/crash/ingest.ts exactly) ────────
async function handleIngest(req: Request): Promise<Response> {
  const ip = req.headers.get('cf-connecting-ip') || 'dev-local';
  if (rateLimited(ip)) return silent204();

  let body: unknown = null;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) return silent204();
    body = JSON.parse(raw);
  } catch {
    return silent204();
  }

  const events = extractEvents(body);
  if (!events.length) return silent204();

  const uaContext = parseUserAgent(req.headers.get('user-agent') || '');
  const now = Date.now();

  try {
    for (const raw of events) {
      const crash: SanitizedCrash | null = validateAndSanitize(raw, uaContext);
      if (!crash) continue;
      const fingerprint = await computeFingerprint(crash.message, crash.stack);
      await processOne(crash, fingerprint, now);
    }

    if (Math.random() < CLEANUP_SAMPLE_RATE) sweepExpired();
  } catch (err) {
    console.error('[crash-service] ingest failed:', err);
  }

  return silent204();
}

// ─── Retention sweep (same bounded semantics as production) ─────────────────
function sweepExpired(): { deletedEvents: number; deletedBlobs: number; deletedOrphans: number } {
  const cutoff = Date.now() - EVENT_TTL_MS;
  const rows = db.query(
    `SELECT id, blob_key FROM crash_events WHERE created_at < ?1 LIMIT 500`
  ).all(cutoff) as Array<{ id: string; blob_key: string | null }>;

  let deletedBlobs = 0;
  if (rows.length) {
    const ids = rows.map((r) => r.id);
    const placeholders = ids.map(() => '?').join(',');
    db.query(`DELETE FROM crash_events WHERE id IN (${placeholders})`).run(...ids);
    for (const row of rows) {
      if (row.blob_key) {
        try {
          rmSync(blobPath(row.blob_key), { force: true });
          deletedBlobs++;
        } catch { /* best-effort */ }
      }
    }
  }
  return { deletedEvents: rows.length, deletedBlobs, deletedOrphans: sweepOrphanBlobs() };
}

/** Parity with production cleanup: delete archive files older than 90d. */
function sweepOrphanBlobs(): number {
  let deletedOrphans = 0;
  try {
    const orphanCutoffMs = Date.now() - BLOB_TTL_MS;
    const walk = (dir: string) => {
      let entries: string[] = [];
      try { entries = readdirSync(dir); } catch { return; }
      for (const e of entries) {
        const p = dir.replace(/\/$/, '') + '/' + e;
        let st: Stats;
        try { st = statSync(p); } catch { continue; }
        if (st.isDirectory()) { walk(p); continue; }
        if (st.mtimeMs < orphanCutoffMs) {
          try { rmSync(p, { force: true }); deletedOrphans++; } catch { /* best-effort */ }
        }
      }
    };
    walk(BLOB_DIR);
  } catch (err) {
    console.error('[crash-service] orphan blob sweep failed:', err);
  }
  return deletedOrphans;
}

// ─── Admin endpoints ────────────────────────────────────────────────────────
function handleIssues(req: Request): Response {
  const url = new URL(req.url);
  const statusParam = (url.searchParams.get('status') || 'active').toLowerCase();
  const limitRaw = parseInt(url.searchParams.get('limit') || '200', 10);
  const limit = isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 500) : 200;

  let listSql = `SELECT * FROM crash_issues`;
  if (statusParam === 'active') listSql += ` WHERE status IN ('open','regressed')`;
  else if (['open', 'resolved', 'regressed'].includes(statusParam)) listSql += ` WHERE status = '${statusParam}'`;
  else if (statusParam !== 'all') return json({ error: 'Invalid status' }, 400);
  listSql += ` ORDER BY CASE WHEN status = 'regressed' THEN 0 ELSE 1 END, last_seen DESC LIMIT ${limit}`;

  const issues = db.query(listSql).all();
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;

  const stats = {
    byStatus: db.query(
      `SELECT status, COUNT(*) AS issues, COALESCE(SUM(count),0) AS crashes FROM crash_issues GROUP BY status`
    ).all(),
    crashes24h: (db.query(
      `SELECT COALESCE(SUM(count),0) AS crashes FROM crash_issues WHERE last_seen > ?1`
    ).get(dayAgo) as { crashes: number }).crashes,
    byOs: db.query(
      `SELECT COALESCE(os,'Unknown') AS label, COALESCE(SUM(count),0) AS crashes FROM crash_issues GROUP BY os ORDER BY crashes DESC LIMIT 6`
    ).all(),
    byBrowser: db.query(
      `SELECT COALESCE(browser,'Unknown') AS label, COALESCE(SUM(count),0) AS crashes FROM crash_issues GROUP BY browser ORDER BY crashes DESC LIMIT 6`
    ).all(),
    byDevice: db.query(
      `SELECT COALESCE(device,'Unknown') AS label, COALESCE(SUM(count),0) AS crashes FROM crash_issues GROUP BY device ORDER BY crashes DESC LIMIT 4`
    ).all(),
  };

  return json({ issues, stats });
}

async function handleEvents(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const blobKey = (url.searchParams.get('blob') || '').trim();

  if (blobKey) {
    if (!/^crashes\/[0-9]{4}\/[0-9]{2}\/[0-9]{2}\/[0-9a-f]{16}\/[\w]+\.json$/.test(blobKey)) {
      return json({ error: 'Invalid blob key' }, 400);
    }
    const file = Bun.file(blobPath(blobKey));
    if (!(await file.exists())) return json({ error: 'Archive expired or not found' }, 404);
    return new Response(await file.text(), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }

  const fingerprint = (url.searchParams.get('fingerprint') || '').trim();
  if (!/^[0-9a-f]{16}$/.test(fingerprint)) {
    return json({ error: 'Provide ?fingerprint=<16-hex> or ?blob=<key>' }, 400);
  }
  const events = db.query(
    `SELECT id, payload, blob_key, created_at FROM crash_events
     WHERE fingerprint = ?1 ORDER BY created_at DESC LIMIT 10`
  ).all(fingerprint);
  return json({ events });
}

function handleResolve(req: Request): Response {
  return (async () => {
    const body = await req.json().catch(() => null) as { fingerprint?: string; status?: string } | null;
    const fingerprint = (body?.fingerprint || '').trim();
    const status = (body?.status || '').trim();
    if (!/^[0-9a-f]{16}$/.test(fingerprint)) return json({ error: 'Invalid fingerprint' }, 400);
    if (status !== 'resolved' && status !== 'open') return json({ error: 'status must be "resolved" or "open"' }, 400);
    const res = db.query(`UPDATE crash_issues SET status = ?1 WHERE fingerprint = ?2`).run(status, fingerprint);
    if (!res.changes) return json({ error: 'Issue not found' }, 404);
    return json({ success: true, fingerprint, status });
  })();
}

// ─── Server ─────────────────────────────────────────────────────────────────
// Sandbox-only static serving: the admin dashboard + a browser-bundled copy of
// the REAL capture agent (src/lib/crash/capture.ts) so full E2E can run in a
// real browser against this mirror even when the sandbox gateway's
// XTransformPort layer is inert. Production is untouched — Cloudflare Pages
// serves /admin/crashes.html statically and runs functions/api/crash/*.
const PUBLIC_ADMIN_DIR = new URL('../../public/admin/', import.meta.url).pathname;

async function serveAdminFile(name: string, contentType: string): Promise<Response> {
  const file = Bun.file(PUBLIC_ADMIN_DIR + name);
  if (!(await file.exists())) return json({ error: 'Not found' }, 404);
  return new Response(await file.text(), {
    status: 200,
    headers: { 'Content-Type': contentType, 'Cache-Control': 'no-store' },
  });
}

// Bundle the real capture agent once at startup (ESM, browser target).
let captureAgentJs: string | null = null;
try {
  const bundle = await Bun.build({
    entrypoints: [new URL('../../src/lib/crash/capture.ts', import.meta.url).pathname],
    format: 'esm',
    target: 'browser',
    define: { 'process.env.NODE_ENV': '"development"' },
  });
  if (bundle.success) captureAgentJs = await bundle.outputs[0].text();
  else console.error('[crash-service] capture-agent bundle failed:', bundle.logs);
} catch (err) {
  console.error('[crash-service] capture-agent bundle threw:', err);
}

const SELFTEST_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<meta name="robots" content="noindex, nofollow"/><title>Crash selftest (sandbox)</title></head>
<body><h1>Crash selftest</h1><pre id="out" aria-live="polite"></pre>
<script type="module">
const out = document.getElementById('out');
const log = (m) => { out.textContent += m + '\\n'; };
try {
  const mod = await import('/admin/capture-agent.js');
  mod.initCapture();
  log('capture agent installed: OK');
  log('ingest url: ' + (window.__qreCrash ? 'API present' : 'missing'));
  mod.reportCrash({ type: 'error', severity: 'error', message: 'Selftest explicit report probe (browser E2E)', stack: 'Error: Selftest explicit probe\\n    at selftest.html:11:9' });
  setTimeout(function () { throw new Error('Selftest REAL uncaught error via window.onerror'); }, 50);
  Promise.reject(new Error('Selftest REAL unhandled promise rejection'));
  setTimeout(function () { try { window.__qreCrash.flush(); log('probes fired + flushed'); } catch (e) { log('flush fail: ' + e.message); } }, 400);
} catch (e) { log('SELFTEST FAIL: ' + (e && e.message)); }
</script></body></html>`;

Bun.serve({
  port: PORT,
  hostname: '0.0.0.0',
  async fetch(req): Promise<Response> {
    const url = new URL(req.url);
    // Normalize trailing slash (Next dev 308s /api/crash/ingest → /api/crash/ingest/
    // when the gateway forwards it; production Pages Functions are unaffected).
    const path = url.pathname.length > 1 && url.pathname.endsWith('/')
      ? url.pathname.slice(0, -1)
      : url.pathname;

    // CORS preflight (dev only)
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        },
      });
    }

    if (path === '/health') return json({ ok: true, service: 'crash-service', port: PORT });

    // Sandbox-only static assets (exact-name allowlist — no traversal).
    if (req.method === 'GET' && path === '/admin/crashes.html') return await serveAdminFile('crashes.html', 'text/html; charset=utf-8');
    if (req.method === 'GET' && path === '/admin/crashes.css') return await serveAdminFile('crashes.css', 'text/css; charset=utf-8');
    if (req.method === 'GET' && path === '/admin/crashes.js') return await serveAdminFile('crashes.js', 'text/javascript; charset=utf-8');
    if (req.method === 'GET' && path === '/admin/selftest.html') return new Response(SELFTEST_HTML, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
    if (req.method === 'GET' && path === '/admin/capture-agent.js') {
      if (!captureAgentJs) return json({ error: 'capture-agent bundle unavailable' }, 503);
      return new Response(captureAgentJs, { status: 200, headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' } });
    }

    try {
      if (path === '/api/crash/ingest' && req.method === 'POST') return await handleIngest(req);

      if (path.startsWith('/api/crash/')) {
        if (!checkAdmin(req)) return json({ error: 'Forbidden' }, 403);

        if (path === '/api/crash/issues' && req.method === 'GET') return handleIssues(req);
        if (path === '/api/crash/events' && req.method === 'GET') return await handleEvents(req);
        if (path === '/api/crash/resolve' && req.method === 'POST') return await handleResolve(req);
        if (path === '/api/crash/cleanup' && req.method === 'POST') {
          const result = sweepExpired();
          const remaining = db.query(
            `SELECT COUNT(*) AS n FROM crash_events WHERE created_at < ?1`
          ).get(Date.now() - EVENT_TTL_MS) as { n: number };
          return json({ success: true, remaining: remaining.n, ...result });
        }
        return json({ error: 'Not found' }, 404);
      }

      return json({ error: 'Not found' }, 404);
    } catch (err) {
      console.error('[crash-service] request failed:', err);
      return json({ error: 'Internal error' }, 500);
    }
  },
});

console.log(`[crash-service] dev mirror listening on http://0.0.0.0:${PORT}`);
console.log(`[crash-service] db: ${DATA_DIR}crash.db | blobs: ${BLOB_DIR}`);
console.log(`[crash-service] admin key: SITE_CRASH_MONITOR env → CRASH_ADMIN_KEY env → default "qrendless-admin-dev" (sandbox only)`);
