/**
 * Cloudflare Pages Function — POST /api/crash/ingest
 * ═══════════════════════════════════════════════════════════════════════════
 * Self-hosted crash monitor gatekeeper (no third-party service).
 *
 * Pipeline (all rules in functions/api/crash/_lib/pipeline.ts):
 *   extract batch → per-event: validate → scrub PII → cap lengths → fingerprint
 *     ├─ D1: atomic issue upsert (INSERT … ON CONFLICT → count++,
 *   │       resolved → regressed flip for automatic regression detection)
 *     ├─ D1: SAMPLED raw event (≤5/day per fingerprint, 7-day TTL)
 *     └─ R2: oversized payloads (>16KB) archived, key stored on the event
 *
 * Safety design:
 *   - WRITE-ONLY endpoint: no read access, no data leaves D1/R2 through it.
 *   - Same-origin only (csp-report.js precedent: cross-origin → silent 204);
 *     header-less scripted writes (no Origin/Referer) → silent 204 as well.
 *   - Rate-limited 30/min/IP (in-memory sliding window, per-isolate).
 *   - SILENT: every accepted/rate-limited/invalid request answers 204, so a
 *     broken reporter can never loop, and an attacker learns nothing.
 *   - R2 outage degrades gracefully: payload falls back to inline storage.
 *   - 2% of calls sweep expired events (7d) + their R2 blobs via waitUntil.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import {
  MAX_BODY_BYTES,
  EVENT_INLINE_LIMIT,
  MAX_EVENTS_PER_FP_PER_DAY,
  CLEANUP_SAMPLE_RATE,
  EVENT_TTL_MS,
  extractEvents,
  validateAndSanitize,
  computeFingerprint,
  parseUserAgent,
  type SanitizedCrash,
} from '../../../src/lib/crash/pipeline';

interface Env {
  DB?: D1Database;
  CRASH_BUCKET?: R2Bucket;
  ADMIN_TOKEN?: string;
}

// ─── Rate limiting (per-isolate sliding window, csp-report.js pattern) ──────
const RATE_LIMIT = 30;              // max reports per window per IP
const RATE_WINDOW_MS = 60 * 1000;   // 1 minute
const buckets = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  let list = buckets.get(ip);
  if (!list) {
    list = [];
    buckets.set(ip, list);
  }
  while (list.length && now - list[0] > RATE_WINDOW_MS) list.shift();
  if (list.length >= RATE_LIMIT) return true;
  list.push(now);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (!v.length || now - v[v.length - 1] > RATE_WINDOW_MS) buckets.delete(k);
    }
  }
  return false;
}

// ─── Helpers ────────────────────────────────────────────────────────────────
const NO_STORE = { 'Cache-Control': 'no-store' } as const;

function silent204(): Response {
  return new Response(null, { status: 204, headers: NO_STORE });
}

/** 21-char URL-safe random ID (crypto-random, not predictable). */
function randomId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => (b % 36).toString(36)).join('').padEnd(21, '0').slice(0, 21);
}

function blobKeyFor(fingerprint: string, id: string, now: Date): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `crashes/${y}/${m}/${d}/${fingerprint}/${id}.json`;
}

// ─── Retention sweep (bounded work per invocation) ──────────────────────────
async function sweepExpired(env: Env): Promise<void> {
  if (!env.DB) return;
  const cutoff = Date.now() - EVENT_TTL_MS;
  try {
    const old = await env.DB.prepare(
      `SELECT id, blob_key FROM crash_events WHERE created_at < ? LIMIT 100`
    ).bind(cutoff).all<{ id: string; blob_key: string | null }>();
    const rows = old.results || [];
    if (!rows.length) return;
    const ids = rows.map((r) => r.id);
    const placeholders = ids.map(() => '?').join(',');
    await env.DB.prepare(
      `DELETE FROM crash_events WHERE id IN (${placeholders})`
    ).bind(...ids).run();
    // Delete R2 archives belonging to the swept events (best-effort).
    if (env.CRASH_BUCKET) {
      for (const row of rows) {
        if (row.blob_key) {
          try { await env.CRASH_BUCKET.delete(row.blob_key); } catch { /* best-effort */ }
        }
      }
    }
  } catch (err) {
    console.error('[api/crash/ingest] sweep failed:', err);
  }
}

// ─── Per-event processing: upsert issue + sampled raw event ─────────────────
async function processOne(env: Env, crash: SanitizedCrash, fingerprint: string, now: number): Promise<void> {
  // ─── 1. Atomic issue upsert (count++, resolved → regressed) ───────────────
  await env.DB!.prepare(
    `INSERT INTO crash_issues (
       fingerprint, message, url, type, severity, os, os_version,
       browser, browser_version, device, screen, language, release,
       count, sample_count, first_seen, last_seen, status, last_blob_key
     ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, 1, 0, ?14, ?14, 'open', NULL)
     ON CONFLICT(fingerprint) DO UPDATE SET
       count = count + 1,
       last_seen = excluded.last_seen,
       status = CASE WHEN crash_issues.status = 'resolved' THEN 'regressed' ELSE crash_issues.status END`
  ).bind(
    fingerprint,
    crash.message,
    crash.url,
    crash.type,
    crash.severity,
    crash.context.os,
    crash.context.osVersion,
    crash.context.browser,
    crash.context.browserVersion,
    crash.context.device,
    crash.context.screen,
    crash.context.language,
    crash.release,
    now,
  ).run();

  // ─── 2. Sampled raw event (≤5/day per fingerprint) ─────────────────────────
  const dayAgo = now - 24 * 60 * 60 * 1000;
  const sample = await env.DB!.prepare(
    `SELECT COUNT(*) AS n FROM crash_events WHERE fingerprint = ?1 AND created_at > ?2`
  ).bind(fingerprint, dayAgo).first<{ n: number }>();

  if (sample && (sample.n as number) < MAX_EVENTS_PER_FP_PER_DAY) {
    const id = randomId();
    const payloadJson = JSON.stringify(crash);

    let blobKey: string | null = null;
    let inlinePayload: string | null = payloadJson;

    if (payloadJson.length > EVENT_INLINE_LIMIT) {
      // Oversized → archive to R2 (fallback: truncate inline if R2 missing).
      if (env.CRASH_BUCKET) {
        try {
          blobKey = blobKeyFor(fingerprint, id, new Date(now));
          await env.CRASH_BUCKET.put(blobKey, payloadJson, {
            httpMetadata: { contentType: 'application/json' },
          });
          inlinePayload = null;
        } catch (r2Err) {
          console.error('[api/crash/ingest] R2 put failed, falling back inline:', r2Err);
          blobKey = null;
          inlinePayload = payloadJson.slice(0, EVENT_INLINE_LIMIT);
        }
      } else {
        inlinePayload = payloadJson.slice(0, EVENT_INLINE_LIMIT);
      }
    }

    await env.DB!.prepare(
      `INSERT INTO crash_events (id, fingerprint, payload, blob_key, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5)`
    ).bind(id, fingerprint, inlinePayload, blobKey, now).run();

    // Keep the newest archive key visible on the issue row.
    if (blobKey) {
      await env.DB!.prepare(
        `UPDATE crash_issues SET last_blob_key = ?1, sample_count = sample_count + 1 WHERE fingerprint = ?2`
      ).bind(blobKey, fingerprint).run();
    } else {
      await env.DB!.prepare(
        `UPDATE crash_issues SET sample_count = sample_count + 1 WHERE fingerprint = ?1`
      ).bind(fingerprint).run();
    }
  }
}

// ─── Handler ────────────────────────────────────────────────────────────────
export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const url = new URL(request.url);
  if (url.pathname !== '/api/crash/ingest' && url.pathname !== '/api/crash/ingest/') {
    return context.next();
  }

  // Same-origin only — browsers attach Origin on POST; mismatch → silent drop.
  const origin = request.headers.get('origin');
  if (origin) {
    try {
      if (new URL(origin).host !== url.host) return silent204();
    } catch {
      return silent204();
    }
  }

  // Write-only gate (defense-in-depth): every browser POST (sendBeacon,
  // fetch, XHR) carries an Origin header, and at minimum a Referer. A
  // header-less write is scripted traffic, not a user's browser → silently
  // dropped (204, no information leaked). Rate limiting stays as layer two.
  const referer = request.headers.get('referer');
  if (!origin && !referer) return silent204();

  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (rateLimited(ip)) return silent204();

  // Parse body with hard size cap.
  let body: unknown = null;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return silent204();
    body = JSON.parse(raw);
  } catch {
    return silent204();
  }

  const events = extractEvents(body);
  if (!events.length) return silent204();

  const uaContext = parseUserAgent(request.headers.get('user-agent') || '');
  const now = Date.now();

  if (!env.DB) return silent204(); // D1 not configured → silently drop, never break the site

  try {
    for (const raw of events) {
      const crash = validateAndSanitize(raw, uaContext);
      if (!crash) continue; // skip bad events, still accept the batch
      const fingerprint = await computeFingerprint(crash.message, crash.stack);
      await processOne(env, crash, fingerprint, now);
    }

    // ─── Lazy retention sweep (2% of calls, off the response path) ──────────
    if (Math.random() < CLEANUP_SAMPLE_RATE) {
      context.waitUntil(sweepExpired(env));
    }
  } catch (err) {
    // Never break the caller: telemetry failures must stay invisible to users.
    console.error('[api/crash/ingest] pipeline failed:', err);
  }

  return silent204();
};

// Any other method → 405 (explicit, no body).
export const onRequest: PagesFunction<Env> = async (ctx) => {
  if (ctx.request.method === 'POST') return ctx.next();
  return new Response(null, { status: 405, headers: { Allow: 'POST', ...NO_STORE } });
};
