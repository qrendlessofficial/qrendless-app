/**
 * QREndless Crash Monitor — Admin auth + response helpers (shared)
 * ═══════════════════════════════════════════════════════════════════════════
 * Same security model as functions/api/contact.ts:
 *   - Authorization: Bearer <admin key> (Cloudflare Pages env var)
 *   - Constant-time comparison (timing-attack safe)
 * Key resolution (first set wins):
 *   1. SITE_CRASH_MONITOR — dedicated crash-monitor key (recommended; fully
 *      separated from the contact-form admin). The literal spaced spelling
 *      "SITE CRASH MONITOR" is tolerated as an alias.
 *   2. ADMIN_TOKEN — the shared legacy key (contact-form admin); still
 *      accepted so nothing regresses for existing setups.
 * Read endpoints reject cross-origin requests (defense-in-depth; the
 * _middleware.js ACAO override already forces same-origin CORS).
 * ═══════════════════════════════════════════════════════════════════════════
 */

export interface CrashEnv {
  DB?: D1Database;
  CRASH_BUCKET?: R2Bucket;
  ADMIN_TOKEN?: string;
  /** Dedicated crash-monitor key — takes priority over ADMIN_TOKEN when set. */
  SITE_CRASH_MONITOR?: string;
  /** Tolerated alias with literal spaces (dashboard name typos stay usable). */
  ['SITE CRASH MONITOR']?: string;
}

/** Constant-time string comparison (timing-attack safe) — contact.ts pattern. */
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const encoder = new TextEncoder();
  const bufA = encoder.encode(a);
  const bufB = encoder.encode(b);
  let result = 0;
  for (let i = 0; i < bufA.length; i++) {
    result |= bufA[i] ^ bufB[i];
  }
  return result === 0;
}

/** Verify the crash-monitor admin key from the Authorization header.
 *  Resolution: SITE_CRASH_MONITOR → ADMIN_TOKEN (first set wins). */
export function requireAdmin(request: Request, env: CrashEnv): boolean {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '');
  const adminToken = env.SITE_CRASH_MONITOR || env['SITE CRASH MONITOR'] || env.ADMIN_TOKEN;
  return !!adminToken && constantTimeEqual(token, adminToken);
}

export function jsonResponse(data: unknown, status: number): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

/** Reject cross-origin GETs early (no Origin on same-origin GET — only enforce when present). */
export function rejectCrossOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return false;
  try {
    const host = new URL(request.url).host;
    if (new URL(origin).host === host) return false;
    if (origin === 'https://qrendless.pro' || origin === 'https://www.qrendless.pro') return false;
  } catch { /* malformed origin */ }
  return true;
}
