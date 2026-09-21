export const dynamic = 'force-static';

/**


 * QREndlessPro — Public QR Code Generation API
 * ─────────────────────────────────────────────────────────────────────────────
 * Free, no-API-key, CORS-enabled QR code generation for developers.
 *
 * GET /api/qr?data=<text>&size=256&format=png|svg|json&dark=#000&light=#fff&ecc=M&margin=4
 * POST /api/qr        JSON body: { data, size, format, dark, light, ecc, margin }
 *
 * Response:
 *   format=png  → image/png binary
 *   format=svg  → image/svg+xml text
 *   format=json → application/json { dataUrl, size, format, ecc, margin }
 *
 * Rate limit: 60 requests/minute per IP (in-memory).
 * Max data:   2,048 chars (GET) / 10,000 chars (POST).
 * Max size:   1024 px. Min size: 64 px.
 *
 * AdSense-safe + zero-harm:
 *   - No PII logging (only client IP for rate limiting, not stored)
 *   - No tracking cookies
 *   - All generation happens server-side via the `qrcode` npm package
 *   - Rate-limited to prevent abuse
 *   - CORS-enabled for cross-origin use from any website
 */

import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';

// ─── Limits ──────────────────────────────────────────────────────────────────
const MAX_GET_DATA_LENGTH = 2_048; // GET URL length safe limit
const MAX_POST_DATA_LENGTH = 10_000; // POST body can hold more
const MIN_SIZE = 64;
const MAX_SIZE = 1_024;
const DEFAULT_SIZE = 256;
const MIN_MARGIN = 0;
const MAX_MARGIN = 10;
const DEFAULT_MARGIN = 4;

// ─── Rate Limiting (in-memory, per-IP) ───────────────────────────────────────
// 60 requests per minute per IP. Resets every 60s. No persistent storage —
// in dev this survives HMR via globalThis; in production each serverless
// instance has its own counter (acceptable for a free, no-auth API).
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 60;

const globalForRateLimit = globalThis as unknown as {
  __qrApiRateLimiter?: Map<string, { count: number; resetAt: number }>;
};
const rateLimiter =
  globalForRateLimit.__qrApiRateLimiter ??
  (globalForRateLimit.__qrApiRateLimiter = new Map<
    string,
    { count: number; resetAt: number }
  >());

function isRateLimited(ip: string): { limited: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const entry = rateLimiter.get(ip);

  if (!entry || entry.resetAt < now) {
    const resetAt = now + RATE_LIMIT_WINDOW_MS;
    rateLimiter.set(ip, { count: 1, resetAt });
    return { limited: false, remaining: RATE_LIMIT_MAX_REQUESTS - 1, resetAt };
  }

  entry.count++;
  const limited = entry.count > RATE_LIMIT_MAX_REQUESTS;
  const remaining = Math.max(0, RATE_LIMIT_MAX_REQUESTS - entry.count);
  return { limited, remaining, resetAt: entry.resetAt };
}

function getClientIP(req: NextRequest): string {
  // Cloudflare → cf-connecting-ip
  // Other proxies → x-forwarded-for (first IP)
  return (
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

// ─── Input Validation ─────────────────────────────────────────────────────────
type EccLevel = 'L' | 'M' | 'Q' | 'H';
type OutputFormat = 'png' | 'svg' | 'json';

function parseColor(input: string | null | undefined, fallback: string): string {
  if (!input) return fallback;
  // Strict hex color validation: #RGB or #RRGGBB
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(input) ? input : fallback;
}

function parseEcc(input: string | null | undefined): EccLevel {
  const upper = (input || 'M').toUpperCase();
  return (['L', 'M', 'Q', 'H'] as const).includes(upper as EccLevel)
    ? (upper as EccLevel)
    : 'M';
}

function parseSize(input: string | number | null | undefined): number {
  const n = typeof input === 'number' ? input : parseInt(input || '', 10);
  if (Number.isNaN(n)) return DEFAULT_SIZE;
  return Math.min(MAX_SIZE, Math.max(MIN_SIZE, n));
}

function parseMargin(input: string | number | null | undefined): number {
  const n = typeof input === 'number' ? input : parseInt(input || '', 10);
  if (Number.isNaN(n)) return DEFAULT_MARGIN;
  return Math.min(MAX_MARGIN, Math.max(MIN_MARGIN, n));
}

function parseFormat(input: string | null | undefined): OutputFormat {
  const lower = (input || 'png').toLowerCase();
  return (['png', 'svg', 'json'] as const).includes(lower as OutputFormat)
    ? (lower as OutputFormat)
    : 'png';
}

interface QrOptions {
  data: string;
  size: number;
  format: OutputFormat;
  dark: string;
  light: string;
  ecc: EccLevel;
  margin: number;
}

function buildError(message: string, status: number, corsHeaders: HeadersInit) {
  return NextResponse.json({ error: message }, { status, headers: corsHeaders });
}

// ─── CORS ────────────────────────────────────────────────────────────────────
// Permissive CORS for public API — allows any website to call this API.
// Safe because: no cookies, no auth, no sensitive data.
const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
  'Cache-Control': 'public, max-age=86400, s-maxage=604800',
};

// ─── OPTIONS handler (CORS preflight) ────────────────────────────────────────
export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

// ─── Core generation logic ───────────────────────────────────────────────────
async function generateQrResponse(
  opts: QrOptions,
  extraHeaders: Record<string, string> = {},
): Promise<Response> {
  const { data, size, format, dark, light, ecc, margin } = opts;

  const qrOptions: QRCode.QRCodeToDataURLOptions = {
    errorCorrectionLevel: ecc,
    margin,
    width: size,
    color: {
      dark,
      light,
    },
  };

  const mergedHeaders = { ...CORS_HEADERS, ...extraHeaders };

  try {
    if (format === 'json') {
      const dataUrl = await QRCode.toDataURL(data, qrOptions);
      const body = { dataUrl, size, format, ecc, margin, dark, light };
      return NextResponse.json(body, { status: 200, headers: mergedHeaders });
    }

    if (format === 'svg') {
      const svgString = await QRCode.toString(data, {
        ...qrOptions,
        type: 'svg',
      } as QRCode.QRCodeToStringOptions);
      return new Response(svgString, {
        status: 200,
        headers: {
          ...mergedHeaders,
          'Content-Type': 'image/svg+xml; charset=utf-8',
        },
      });
    }

    // PNG — generate data URL, decode base64 to binary buffer
    const dataUrl = await QRCode.toDataURL(data, qrOptions);
    const base64 = dataUrl.split(',')[1];
    if (!base64) {
      return buildError('Failed to generate QR code', 500, mergedHeaders);
    }
    const buffer = Buffer.from(base64, 'base64');
    return new Response(buffer, {
      status: 200,
      headers: {
        ...mergedHeaders,
        'Content-Type': 'image/png',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return buildError(`QR generation failed: ${message}`, 500, mergedHeaders);
  }
}

// ─── GET handler ─────────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  const ip = getClientIP(req);
  const rate = isRateLimited(ip);

  const rateHeaders: Record<string, string> = {
    'X-RateLimit-Limit': String(RATE_LIMIT_MAX_REQUESTS),
    'X-RateLimit-Remaining': String(rate.remaining),
    'X-RateLimit-Reset': String(Math.floor(rate.resetAt / 1000)),
  };

  if (rate.limited) {
    return NextResponse.json(
      {
        error: 'Rate limit exceeded. Max 60 requests/minute per IP.',
        retryAfter: Math.ceil((rate.resetAt - Date.now()) / 1000),
      },
      {
        status: 429,
        headers: { ...CORS_HEADERS, ...rateHeaders, 'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)) },
      },
    );
  }

  const { searchParams } = new URL(req.url);
  const data = searchParams.get('data') || '';

  if (!data.trim()) {
    return buildError('Missing required parameter: data', 400, { ...CORS_HEADERS, ...rateHeaders });
  }

  if (data.length > MAX_GET_DATA_LENGTH) {
    return buildError(
      `Data too long for GET (max ${MAX_GET_DATA_LENGTH} chars). Use POST /api/qr instead.`,
      413,
      { ...CORS_HEADERS, ...rateHeaders },
    );
  }

  const opts: QrOptions = {
    data,
    size: parseSize(searchParams.get('size')),
    format: parseFormat(searchParams.get('format')),
    dark: parseColor(searchParams.get('dark'), '#000000'),
    light: parseColor(searchParams.get('light'), '#ffffff'),
    ecc: parseEcc(searchParams.get('ecc')),
    margin: parseMargin(searchParams.get('margin')),
  };

  return generateQrResponse(opts, rateHeaders);
}

// ─── POST handler (allows longer data + JSON body) ──────────────────────────
export async function POST(req: NextRequest) {
  const ip = getClientIP(req);
  const rate = isRateLimited(ip);

  const rateHeaders: Record<string, string> = {
    'X-RateLimit-Limit': String(RATE_LIMIT_MAX_REQUESTS),
    'X-RateLimit-Remaining': String(rate.remaining),
    'X-RateLimit-Reset': String(Math.floor(rate.resetAt / 1000)),
  };

  if (rate.limited) {
    return NextResponse.json(
      {
        error: 'Rate limit exceeded. Max 60 requests/minute per IP.',
        retryAfter: Math.ceil((rate.resetAt - Date.now()) / 1000),
      },
      {
        status: 429,
        headers: { ...CORS_HEADERS, ...rateHeaders, 'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)) },
      },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return buildError('Invalid JSON body', 400, { ...CORS_HEADERS, ...rateHeaders });
  }

  const data = typeof body.data === 'string' ? body.data : '';

  if (!data.trim()) {
    return buildError('Missing required field: data', 400, { ...CORS_HEADERS, ...rateHeaders });
  }

  if (data.length > MAX_POST_DATA_LENGTH) {
    return buildError(
      `Data too long (max ${MAX_POST_DATA_LENGTH} chars)`,
      413,
      { ...CORS_HEADERS, ...rateHeaders },
    );
  }

  const opts: QrOptions = {
    data,
    size: parseSize(body.size as string | number | undefined),
    format: parseFormat(body.format as string | undefined),
    dark: parseColor(body.dark as string | null, '#000000'),
    light: parseColor(body.light as string | null, '#ffffff'),
    ecc: parseEcc(body.ecc as string | undefined),
    margin: parseMargin(body.margin as string | number | undefined),
  };

  return generateQrResponse(opts, rateHeaders);
}
