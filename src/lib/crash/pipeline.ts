/**
 * QREndless Crash Monitor — Shared Pipeline (pure logic)
 * ═══════════════════════════════════════════════════════════════════════════
 * Single source of truth for every crash-processing rule. Imported by BOTH:
 *   - functions/api/crash/*.ts  (production — Cloudflare Pages Functions, workerd)
 *   - mini-services/crash-service/index.ts (sandbox dev mirror — Bun)
 *
 * Uses ONLY Web-standard APIs (TextEncoder, WebCrypto subtle, URL) so it runs
 * identically on Cloudflare Workers and Bun. Zero third-party dependencies.
 *
 * Guarantees:
 *   - PII NEVER stored: emails, bearer tokens, API keys, IP addresses and
 *     long digit runs are scrubbed; query strings are stripped from every URL
 *     (tool pages carry QR payloads in ?url=... — same rule as csp-report.js).
 *   - Every field is length-capped so a single event can never bloat D1.
 *   - Fingerprint = SHA-256(normalized message + first stack frame), truncated
 *     to 16 hex chars → the same bug always maps to one issue row.
 * ═══════════════════════════════════════════════════════════════════════════
 */

// ─── Limits & constants ─────────────────────────────────────────────────────
export const SCHEMA_VERSION = 1;

export const MAX_BODY_BYTES = 64 * 1024;      // hard cap on ingest JSON body
export const EVENT_INLINE_LIMIT = 16 * 1024;  // payloads larger go to R2/blob store
export const MAX_MESSAGE = 600;
export const MAX_STACK = 4000;
export const MAX_URL = 300;
export const MAX_COMPONENT = 120;
export const MAX_BREADCRUMBS = 50;
export const MAX_BREADCRUMB_TEXT = 200;
export const MAX_SESSION = 64;
export const MAX_RELEASE = 40;

export const EVENT_TTL_MS = 7 * 24 * 60 * 60 * 1000;            // raw events live 7 days
export const BLOB_TTL_MS = 90 * 24 * 60 * 60 * 1000;            // R2 archives live 90 days
export const MAX_EVENTS_PER_FP_PER_DAY = 5;                     // raw-event sampling per issue
export const CLEANUP_SAMPLE_RATE = 0.02;                        // 2% of ingests trigger retention

export const CRASH_TYPES = ['error', 'rejection', 'boundary', 'fetch', 'console', 'manual'] as const;
export type CrashType = (typeof CRASH_TYPES)[number];

export const SEVERITIES = ['fatal', 'error', 'warning'] as const;
export type Severity = (typeof SEVERITIES)[number];

export const ISSUE_STATUSES = ['open', 'resolved', 'regressed'] as const;
export type IssueStatus = (typeof ISSUE_STATUSES)[number];

// ─── Wire shapes (browser → ingest) ─────────────────────────────────────────
export interface CrashBreadcrumb {
  t: number;      // epoch ms
  k: string;      // kind: click | nav | fetch | console
  m: string;      // short text (scrubbed)
}

export interface CrashContext {
  os: string;
  osVersion: string;
  browser: string;
  browserVersion: string;
  device: string;    // mobile | tablet | desktop
  screen: string;    // e.g. 390x844
  language: string;  // e.g. en-US
}

export interface RawCrashEvent {
  v: number;
  type: string;
  severity?: string;
  message?: string;
  stack?: string;
  url?: string;
  component?: string;
  status?: number;
  session?: string;
  release?: string;
  breadcrumbs?: CrashBreadcrumb[];
  context?: Partial<CrashContext>;
}

export interface SanitizedCrash {
  type: CrashType;
  severity: Severity;
  message: string;
  stack: string;
  url: string;
  component: string;
  status: number;   // 0 = n/a
  session: string;
  release: string;
  breadcrumbs: CrashBreadcrumb[];
  context: CrashContext;
}

// ─── PII scrubbing ──────────────────────────────────────────────────────────
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const BEARER_RE = /\b(?:bearer|basic|token|api[_-]?key|apikey|secret|password|passwd|pwd|passphrase|authorization|auth|key)\b[:\s=]*["']?[\w.\-+/=]{8,}/gi;
const IPV4_RE = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
const LONG_DIGITS_RE = /\d{8,}/g;

/** Scrub PII from free text and cap its length. */
export function scrubText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  let s = raw
    .replace(EMAIL_RE, '[email]')
    .replace(BEARER_RE, '[redacted]')
    .replace(IPV4_RE, '[ip]')
    .replace(LONG_DIGITS_RE, '[num]');
  if (s.length > maxLen) s = s.slice(0, maxLen) + '…';
  return s;
}

/** Strip query string + fragment from any URL-ish value (QR payloads live in ?url=). */
export function cleanUrl(raw: unknown, maxLen = MAX_URL): string {
  if (typeof raw !== 'string' || !raw) return '';
  try {
    const u = new URL(raw, 'https://qrendless.pro');
    const out = u.origin + u.pathname;
    return out.length > maxLen ? out.slice(0, maxLen) : out;
  } catch {
    const out = String(raw).split('?')[0].split('#')[0];
    return out.length > maxLen ? out.slice(0, maxLen) : out;
  }
}

function scrubBreadcrumb(b: unknown): CrashBreadcrumb | null {
  if (!b || typeof b !== 'object') return null;
  const rec = b as Record<string, unknown>;
  const t = typeof rec.t === 'number' && isFinite(rec.t) ? Math.floor(rec.t) : Date.now();
  const k = typeof rec.k === 'string' ? rec.k.slice(0, 16) : 'misc';
  const m = scrubText(rec.m, MAX_BREADCRUMB_TEXT);
  return { t, k, m };
}

// ─── User-Agent parsing (server-side fallback when client context missing) ──
export function parseUserAgent(ua: string): CrashContext {
  const ctx: CrashContext = {
    os: 'Unknown', osVersion: '', browser: 'Unknown', browserVersion: '',
    device: 'desktop', screen: '', language: '',
  };
  if (!ua) return ctx;

  // Device
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) ctx.device = 'tablet';
  else if (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua)) ctx.device = 'mobile';

  // OS
  if (/Windows NT ([\d.]+)/i.test(ua)) { ctx.os = 'Windows'; ctx.osVersion = RegExp.$1; }
  else if (/Android ([\d.]+)/i.test(ua)) { ctx.os = 'Android'; ctx.osVersion = RegExp.$1; }
  else if (/(?:iPhone|iPod).*OS ([\d_]+)/i.test(ua) || /iPad.*OS ([\d_]+)/i.test(ua)) { ctx.os = 'iOS'; ctx.osVersion = RegExp.$1.replace(/_/g, '.'); }
  else if (/Mac OS X ([\d_.]+)/i.test(ua)) { ctx.os = 'macOS'; ctx.osVersion = RegExp.$1.replace(/_/g, '.'); }
  else if (/CrOS/i.test(ua)) { ctx.os = 'ChromeOS'; }
  else if (/Linux/i.test(ua)) { ctx.os = 'Linux'; }

  // Browser (order matters: Edge/Opera/Samsung before Chrome, Chrome before Safari)
  if (/Edg\/([\d.]+)/i.test(ua)) { ctx.browser = 'Edge'; ctx.browserVersion = RegExp.$1; }
  else if (/SamsungBrowser\/([\d.]+)/i.test(ua)) { ctx.browser = 'Samsung Internet'; ctx.browserVersion = RegExp.$1; }
  else if (/OPR\/([\d.]+)/i.test(ua)) { ctx.browser = 'Opera'; ctx.browserVersion = RegExp.$1; }
  else if (/(?:Chrome|CriOS)\/([\d.]+)/i.test(ua)) { ctx.browser = 'Chrome'; ctx.browserVersion = RegExp.$1; }
  else if (/Firefox\/([\d.]+)/i.test(ua) || /FxiOS\/([\d.]+)/i.test(ua)) { ctx.browser = 'Firefox'; ctx.browserVersion = RegExp.$1; }
  else if (/Version\/([\d.]+).*Safari/i.test(ua)) { ctx.browser = 'Safari'; ctx.browserVersion = RegExp.$1; }
  else if (/Safari/i.test(ua)) { ctx.browser = 'Safari'; }

  return ctx;
}

// ─── Fingerprinting ─────────────────────────────────────────────────────────
/** Normalize a message so version noise (numbers, UUIDs, hashes) never splits one bug into two issues. */
export function normalizeMessage(message: string): string {
  return message
    .slice(0, 200)
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<uuid>')
    .replace(/\b[0-9a-f]{16,}\b/gi, '<hash>')
    .replace(/\d+/g, '*')
    .trim();
}

/** Extract the first meaningful stack frame ("at fn (file:line:col)"), path-only, no line numbers. */
export function firstStackFrame(stack: string): string {
  if (!stack) return '';
  const lines = stack.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!/^at\s/.test(trimmed)) continue;                    // skip message line
    const frame = trimmed.replace(/^at\s+/, '');
    if (/node_modules|webpack|__next|chunk|internal/i.test(frame)) continue; // skip framework noise
    // Strip function part → keep (file) ; strip :line:col → file path only
    const paren = frame.match(/\((.*)\)\s*$/);
    const target = paren ? paren[1] : frame;
    const file = target.replace(/:\d+:\d+$/, '').replace(/^https?:\/\/[^/]+/, '');
    return file.slice(0, 160);
  }
  // No clean frame found → last resort: first "at" line, normalized through
  // the SAME transform (file only, no :line:col, no origin) so a rebuild that
  // shifts line numbers can never split one bug into two issues.
  const any = lines.find((l) => /^at\s/.test(l.trim()));
  if (!any) return '';
  const raw = any.trim().replace(/^at\s+/, '');
  const paren = raw.match(/\((.*)\)\s*$/);
  const target = paren ? paren[1] : raw;
  const file = target.replace(/:\d+:\d+$/, '').replace(/^https?:\/\/[^/]+/, '');
  return file.slice(0, 160);
}

/** SHA-256 fingerprint, truncated to 16 hex chars. Same bug → same key forever. */
export async function computeFingerprint(message: string, stack: string): Promise<string> {
  const norm = normalizeMessage(message) + '|' + firstStackFrame(stack || '');
  const data = new TextEncoder().encode(norm);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, '0');
  return hex.slice(0, 16);
}

// ─── Severity classification ────────────────────────────────────────────────
export function classifySeverity(type: CrashType, explicit: unknown, httpStatus?: number): Severity {
  if (typeof explicit === 'string' && (SEVERITIES as readonly string[]).includes(explicit)) {
    return explicit as Severity;
  }
  if (type === 'boundary') return 'fatal';
  if (type === 'fetch') return httpStatus && httpStatus >= 500 ? 'error' : 'warning';
  if (type === 'console' || type === 'manual') return 'warning';
  return 'error';
}

// ─── Batch extraction (capture agent always sends { events: [...] }) ────────
/**
 * The client batches events for efficiency. Accepts three wire shapes:
 *   - { events: [...] }  (batched — the standard shape)
 *   - [ ... ]            (raw array)
 *   - { ... }            (single event — manual/curl calls)
 * Returns at most 10 events per request.
 */
export function extractEvents(body: unknown): unknown[] {
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    const events = (body as { events?: unknown }).events;
    if (Array.isArray(events)) return events.slice(0, 10);
  }
  if (Array.isArray(body)) return body.slice(0, 10);
  return body ? [body] : [];
}

// ─── Master validator: wire payload → clean, capped, PII-free record ────────
/**
 * Validates and sanitizes a raw ingest body. Returns null when the payload is
 * fundamentally unusable (caller answers silently, csp-report.js precedent).
 */
export function validateAndSanitize(body: unknown, fallbackContext: CrashContext): SanitizedCrash | null {
  if (!body || typeof body !== 'object') return null;
  const raw = body as RawCrashEvent;

  if (raw.v !== SCHEMA_VERSION) return null;

  const type = (CRASH_TYPES as readonly string[]).includes(raw.type || '')
    ? (raw.type as CrashType)
    : 'error';

  const message = scrubText(raw.message, MAX_MESSAGE);
  if (!message) return null;   // a crash without a message is unusable noise

  const httpStatus = typeof raw.status === 'number' && raw.status >= 100 && raw.status <= 599
    ? Math.floor(raw.status)
    : 0;

  const context: CrashContext = {
    os: typeof raw.context?.os === 'string' ? raw.context.os.slice(0, 40) : fallbackContext.os,
    osVersion: typeof raw.context?.osVersion === 'string' ? raw.context.osVersion.slice(0, 20) : fallbackContext.osVersion,
    browser: typeof raw.context?.browser === 'string' ? raw.context.browser.slice(0, 40) : fallbackContext.browser,
    browserVersion: typeof raw.context?.browserVersion === 'string' ? raw.context.browserVersion.slice(0, 20) : fallbackContext.browserVersion,
    device: typeof raw.context?.device === 'string' && ['mobile', 'tablet', 'desktop'].includes(raw.context.device)
      ? raw.context.device
      : fallbackContext.device,
    screen: typeof raw.context?.screen === 'string' ? raw.context.screen.slice(0, 20) : fallbackContext.screen,
    language: typeof raw.context?.language === 'string' ? raw.context.language.slice(0, 16) : fallbackContext.language,
  };

  const breadcrumbs = Array.isArray(raw.breadcrumbs)
    ? raw.breadcrumbs.slice(-MAX_BREADCRUMBS).map(scrubBreadcrumb).filter(Boolean) as CrashBreadcrumb[]
    : [];

  const stackRaw = typeof raw.stack === 'string' ? raw.stack : '';

  return {
    type,
    severity: classifySeverity(type, raw.severity, httpStatus || undefined),
    message,
    stack: scrubText(stackRaw, MAX_STACK),
    url: cleanUrl(raw.url),
    component: scrubText(raw.component, MAX_COMPONENT),
    status: httpStatus,
    session: typeof raw.session === 'string' ? raw.session.slice(0, MAX_SESSION) : '',
    release: typeof raw.release === 'string' ? raw.release.slice(0, MAX_RELEASE) : 'unknown',
    breadcrumbs,
    context,
  };
}
