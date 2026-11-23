/**
 * QREndless Crash Monitor — Browser Capture Agent
 * ═══════════════════════════════════════════════════════════════════════════
 * One-time-install global error sensor. Mounted by CrashMonitor (root layout)
 * on every page. Catches ANY error a user can face, on ANY device/browser:
 *
 *   - window.onerror            → every uncaught JS crash
 *   - unhandledrejection        → every failed promise (async/pdf-lib/etc.)
 *   - CrashBoundary (React)     → render crashes (fatal)
 *   - fetch wrapper             → failed API calls (≥500 same-origin) + breadcrumbs
 *   - console.error             → logged errors (as warnings)
 *   - resource failures         → same-origin script/style load errors
 *   - breadcrumbs               → last 50 clicks / navigations / fetches before crash
 *
 * Reliability engineering:
 *   - Batched flush (5s / 10 events) via navigator.sendBeacon — the report
 *     SURVIVES tab death; fallback chain: keepalive fetch → localStorage queue.
 *   - Offline queue: reports cache in localStorage and flush on next visit.
 *   - Dedup window (1.5s) + per-session cap (60) → no loops, no spam.
 *   - SELF-SILENCING: every entry point is try/caught. This module can never
 *     crash the site. Zero UI. Zero SEO. Zero layout impact.
 *
 * Endpoints:
 *   production → POST /api/crash/ingest      (Cloudflare Pages Function → D1 + R2)
 *   sandbox    → POST /api/crash/ingest?XTransformPort=3030 (dev mirror mini-service)
 * ═══════════════════════════════════════════════════════════════════════════
 */

import {
  SCHEMA_VERSION,
  MAX_BREADCRUMBS,
  parseUserAgent,
  type CrashBreadcrumb,
  type CrashContext,
  type CrashType,
  type Severity,
} from './pipeline';

// ─── Config ─────────────────────────────────────────────────────────────────
const FLUSH_INTERVAL_MS = 5000;
const MAX_BATCH_EVENTS = 10;
const MAX_BATCH_BYTES = 60 * 1024;         // sendBeacon/keepalive safety margin
const QUEUE_KEY = 'qre-crash-queue';       // offline batches (max 5)
const SESSION_KEY = 'qre-crash-session';
const DEDUP_WINDOW_MS = 1500;
const MAX_REPORTS_PER_SESSION = 60;
const MAX_QUEUED_BATCHES = 5;

// workerd typecheck compat: capture.ts is bundled by Next for the browser,
// where the build inlines `process.env.NODE_ENV` EXACTLY as written below
// (do not use optional chaining here — DefinePlugin matches the literal form).
declare const process: { env: { NODE_ENV?: string } };
const IS_PROD = process.env.NODE_ENV === 'production';
const INGEST_URL = IS_PROD ? '/api/crash/ingest' : '/api/crash/ingest?XTransformPort=3030';

// ─── State ──────────────────────────────────────────────────────────────────
let installed = false;
let reportsSent = 0;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
const breadcrumbs: CrashBreadcrumb[] = [];
let sessionId = '';
let release = 'unknown';
let deviceContext: CrashContext | null = null;
let lastSig = '';
let lastSigAt = 0;

export interface ReportInput {
  type: CrashType;
  severity?: Severity;
  message: string;
  stack?: string;
  component?: string;
  status?: number;
}

interface WireEvent {
  v: number;
  type: CrashType;
  severity?: Severity;
  message: string;
  stack?: string;
  url: string;
  component?: string;
  status?: number;
  session: string;
  release: string;
  breadcrumbs: CrashBreadcrumb[];
  context: CrashContext;
}

// ─── Safety wrapper: the monitor must never throw ───────────────────────────
function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

// ─── Session / release / device ─────────────────────────────────────────────
function getSessionId(): string {
  return safe(() => {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      const bytes = new Uint8Array(8);
      crypto.getRandomValues(bytes);
      id = Array.from(bytes, (b) => b.toString(36)).join('').slice(0, 12) + Date.now().toString(36);
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  }, 'no-session');
}

function loadRelease(): void {
  safe(() => {
    fetch('/version.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((body: unknown) => {
        const rec = body as { v?: unknown } | null;
        if (rec && typeof rec.v !== 'undefined') release = String(rec.v);
      })
      .catch(() => { /* release stays 'unknown' */ });
  }, undefined);
}

function getDeviceContext(): CrashContext {
  if (deviceContext) return deviceContext;
  const ctx = parseUserAgent(navigator.userAgent || '');
  return safe(() => {
    deviceContext = {
      ...ctx,
      screen: `${window.screen.width}x${window.screen.height}`,
      language: navigator.language || '',
    };
    return deviceContext;
  }, ctx);
}

// ─── Breadcrumbs ────────────────────────────────────────────────────────────
function addBreadcrumb(kind: string, text: string): void {
  safe(() => {
    breadcrumbs.push({ t: Date.now(), k: kind, m: String(text).slice(0, 200) });
    if (breadcrumbs.length > MAX_BREADCRUMBS) breadcrumbs.shift();
  }, undefined);
}

function pathOf(url: string): string {
  return safe(() => {
    try {
      const u = new URL(url, location.origin);
      return u.pathname;
    } catch {
      return String(url).slice(0, 120);
    }
  }, url.slice(0, 120));
}

// ─── Reporting core ─────────────────────────────────────────────────────────
function report(input: ReportInput): void {
  safe(() => {
    if (reportsSent >= MAX_REPORTS_PER_SESSION) return;

    const message = String(input.message || '').slice(0, 600);
    if (!message) return;

    // Dedup identical bursts (same crash firing in a tight loop).
    const sig = input.type + '|' + message;
    const now = Date.now();
    if (sig === lastSig && now - lastSigAt < DEDUP_WINDOW_MS) return;
    lastSig = sig;
    lastSigAt = now;

    const event: WireEvent = {
      v: SCHEMA_VERSION,
      type: input.type,
      severity: input.severity,
      message,
      stack: input.stack?.slice(0, 4000),
      url: location.pathname,
      component: input.component?.slice(0, 120),
      status: input.status,
      session: sessionId,
      release,
      breadcrumbs: breadcrumbs.slice(-30),
      context: getDeviceContext(),
    };

    queue.push(event);
    reportsSent++;
    scheduleFlush();
  }, undefined);
}

// ─── Queue + flush ──────────────────────────────────────────────────────────
const queue: WireEvent[] = [];

function scheduleFlush(): void {
  if (flushTimer) return;
  flushTimer = safe(() => setTimeout(flush, FLUSH_INTERVAL_MS), null as never);
  if (!flushTimer && queue.length >= MAX_BATCH_EVENTS) flush();
}

function requeueToStorage(json: string): void {
  safe(() => {
    const stored = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]') as string[];
    stored.push(json);
    localStorage.setItem(QUEUE_KEY, JSON.stringify(stored.slice(-MAX_QUEUED_BATCHES)));
  }, undefined);
}

function drainStorageQueue(): void {
  safe(() => {
    const stored = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]') as string[];
    if (!stored.length) return;
    localStorage.removeItem(QUEUE_KEY);
    for (const batch of stored) deliver(batch);
  }, undefined);
}

function deliver(json: string): void {
  // 1) sendBeacon — survives tab death (primary path)
  try {
    if (typeof navigator.sendBeacon === 'function' && json.length < MAX_BATCH_BYTES) {
      const blob = new Blob([json], { type: 'application/json' });
      if (navigator.sendBeacon(INGEST_URL, blob)) return;
    }
  } catch { /* fall through */ }

  // 2) keepalive fetch — async fallback
  try {
    void fetch(INGEST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: json,
      keepalive: json.length < 60000,
    }).catch(() => requeueToStorage(json));
    return;
  } catch { /* fall through */ }

  // 3) localStorage — wait for next visit / reconnect
  requeueToStorage(json);
}

function flush(): void {
  safe(() => {
    flushTimer = null;
    if (!queue.length) return;

    // Build batches under the size cap.
    let batch: WireEvent[] = [];
    const batches: WireEvent[][] = [];
    for (const event of queue) {
      const probe = JSON.stringify([...batch, event]);
      if (probe.length > MAX_BATCH_BYTES && batch.length) {
        batches.push(batch);
        batch = [event];
      } else {
        batch.push(event);
      }
    }
    if (batch.length) batches.push(batch);
    queue.length = 0;

    for (const b of batches) {
      deliver(JSON.stringify({ events: b }));
    }
  }, undefined);
}

/** Ingest accepts either a single event or {events:[...]} — we always batch. */
declare global {
  interface Window {
    __qreCrash?: {
      report: (input: ReportInput) => void;
      testCrash: () => void;
      sessionId: () => string;
      flush: () => void;
    };
  }
}

// ─── Install: hooks + wrappers + listeners ──────────────────────────────────
export function initCapture(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  sessionId = getSessionId();
  getDeviceContext();
  loadRelease();
  drainStorageQueue();

  // 1) Uncaught JS errors.
  safe(() => {
    window.addEventListener('error', (e) => {
      // Cross-origin "Script error." without error object = ad/CSP noise → skip.
      if (!e.error && /script error/i.test(e.message || '')) return;
      // Resource load failures (img/script/css) come through the same event.
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'IMG' || target.tagName === 'SCRIPT' || target.tagName === 'LINK')) {
        const src = (target as HTMLImageElement).src || (target as HTMLLinkElement).href || '';
        if (src && (pathOf(src).startsWith(location.origin + '/') || src.startsWith('/'))) {
          report({ type: 'error', severity: 'warning', message: `Resource failed to load: ${target.tagName} ${pathOf(src)}` });
        }
        return;
      }
      report({
        type: 'error',
        message: e.message || String(e.error || 'Unknown error'),
        stack: e.error?.stack || `${e.message}\n    at ${e.filename}:${e.lineno}:${e.colno}`,
      });
    }, true); // capture phase → also catches resource errors

    // 2) Unhandled promise rejections (async crashes).
    window.addEventListener('unhandledrejection', (e) => {
      const reason = e.reason as Error | string | undefined;
      const message = typeof reason === 'string' ? reason : reason?.message || String(reason || 'Unhandled rejection');
      report({
        type: 'rejection',
        message,
        stack: typeof reason === 'object' && reason !== null && 'stack' in reason ? (reason as Error).stack : undefined,
      });
    });
  }, undefined);

  // 3) fetch wrapper — breadcrumbs + same-origin API failure detection.
  safe(() => {
    const orig = window.fetch.bind(window);
    window.fetch = async (...args: Parameters<typeof fetch>) => {
      const first = args[0];
      let urlStr: string;
      if (typeof first === 'string') urlStr = first;
      else if (first instanceof Request) urlStr = first.url;
      else urlStr = String((first as { url?: unknown } | undefined)?.url ?? '');
      const method = (args[1]?.method || (first instanceof Request ? first.method : 'GET')).toUpperCase();
      const path = pathOf(urlStr);

      // Never report or breadcrumb our own telemetry (no recursion).
      if (urlStr.includes('/api/crash/')) {
        return orig(...args);
      }

      const isSameOriginApi = urlStr.startsWith('/') || urlStr.startsWith(location.origin + '/');
      try {
        const res = await orig(...args);
        if (isSameOriginApi) {
          addBreadcrumb('fetch', `${method} ${path} → ${res.status}`);
          if (res.status >= 500 && path.includes('/api/')) {
            report({ type: 'fetch', message: `API ${res.status} on ${method} ${path}`, status: res.status });
          }
        }
        return res;
      } catch (err) {
        if (isSameOriginApi && path.includes('/api/')) {
          report({
            type: 'fetch',
            message: `API network failure on ${method} ${path}`,
            stack: err instanceof Error ? err.stack : String(err),
          });
        }
        throw err;
      }
    };
  }, undefined);

  // 4) console.error → warning reports.
  safe(() => {
    // eslint-disable-next-line no-console -- intentional wrap, original is preserved
    const origError = console.error.bind(console);
    // eslint-disable-next-line no-console -- intentional wrap, original is preserved
    console.error = (...args: unknown[]) => {
      try {
        const first = args[0];
        if (typeof first === 'string' && first.startsWith('[')) {
          // Framework/internal tagged logs ([api/…], [browser] …) — noise guard.
          report({ type: 'console', severity: 'warning', message: args.map(String).join(' ').slice(0, 400) });
        } else if (first instanceof Error) {
          report({ type: 'console', severity: 'warning', message: first.message, stack: first.stack });
        } else if (typeof first === 'string') {
          report({ type: 'console', severity: 'warning', message: first.slice(0, 400) });
        }
      } catch { /* never break console */ }
      origError(...args);
    };
  }, undefined);

  // 5) Click breadcrumbs (passive, capture phase).
  safe(() => {
    window.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement | null)?.closest('button, a, [role="button"], input, select, textarea');
      if (!el) return;
      const label =
        el.getAttribute('aria-label') ||
        el.getAttribute('title') ||
        (el as HTMLInputElement).placeholder ||
        el.textContent?.trim().slice(0, 60) ||
        el.tagName.toLowerCase();
      addBreadcrumb('click', `${el.tagName.toLowerCase()}: ${label}`);
    }, { capture: true, passive: true });
  }, undefined);

  // 6) Navigation breadcrumbs.
  safe(() => {
    const wrap = (name: 'pushState' | 'replaceState') => {
      const orig = history[name].bind(history);
      history[name] = (...args: Parameters<typeof history.pushState>) => {
        addBreadcrumb('nav', `${name} → ${pathOf(String(args[2] || ''))}`);
        return orig(...args);
      };
    };
    wrap('pushState');
    wrap('replaceState');
    window.addEventListener('popstate', () => addBreadcrumb('nav', `popstate → ${location.pathname}`));
  }, undefined);

  // 7) Final flush when the page goes away (beacon path survives unload).
  safe(() => {
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
    });
    window.addEventListener('online', () => {
      drainStorageQueue();
      flush();
    });
  }, undefined);

  // 8) Manual API for tools/diagnostics/E2E.
  safe(() => {
    window.__qreCrash = {
      report,
      testCrash: () => {
        try {
          throw new Error('E2E test crash — Crash Monitor verification (safe, client-side only)');
        } catch (err) {
          report({
            type: 'error',
            severity: 'error',
            message: (err as Error).message,
            stack: (err as Error).stack,
          });
        }
      },
      sessionId: () => sessionId,
      flush,
    };
  }, undefined);
}

/** Used by CrashBoundary — report a React render crash. */
export function reportCrash(input: ReportInput): void {
  report(input);
}
