/**
 * QREndless Crash Monitor — Admin auth + response helpers (shared)
 * ═══════════════════════════════════════════════════════════════════════════
 * Same security model as functions/api/contact.ts:
 *   - Authorization: Bearer <ADMIN_TOKEN> (Cloudflare Pages env var — the
 *     owner already configures it for the contact-form admin; ZERO new setup)
 *   - Constant-time comparison (timing-attack safe)
 * Read endpoints reject cross-origin requests (defense-in-depth; the
 * _middleware.js ACAO override already forces same-origin CORS).
 * ═══════════════════════════════════════════════════════════════════════════
 */

export interface CrashEnv {
  DB?: D1Database;
  CRASH_BUCKET?: R2Bucket;
  ADMIN_TOKEN?: string;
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

/** Verify ADMIN_TOKEN from the Authorization header. */
export function requireAdmin(request: Request, env: CrashEnv): boolean {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '');
  const adminToken = env.ADMIN_TOKEN;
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
