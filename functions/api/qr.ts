/**
 * QREndlessPro — Cloudflare Pages Function: QR Code Generation API
 * ─────────────────────────────────────────────────────────────────────────────
 * Free, no-API-key, CORS-enabled QR code generation for developers.
 *
 * Production endpoint: https://qrendless.pro/api/qr/
 *
 *   GET  /api/qr/?data=<text>&size=256&format=png|svg|json&dark=#000&light=#fff&ecc=M&margin=4
 *   POST /api/qr/        JSON body: { data, size, format, dark, light, ecc, margin }
 *
 * Response:
 *   format=png  → image/png binary (uses qrcode npm's toBuffer with PNG type)
 *   format=svg  → image/svg+xml text
 *   format=json → application/json { dataUrl, size, format, ecc, margin }
 *
 * Rate limit: 60 requests/minute per IP (in-memory, per-isolate).
 * Max data:   2,048 chars (GET) / 10,000 chars (POST).
 * Max size:   1024 px. Min size: 64 px.
 *
 * Built on the same qrcode npm package as the main app. Cloudflare's
 * nodejs_compat flag provides Buffer, so toBuffer({type:'png'}) works.
 *
 * Zero-harm: client IP used only for rate-limiting, never stored. No
 * tracking cookies. No PII logging. HTTPS encrypted in transit.
 */

import QRCode from 'qrcode';
import { PNG } from 'pngjs';
import * as jpeg from 'jpeg-js';
import { jsPDF } from 'jspdf';

// ─── Limits ──────────────────────────────────────────────────────────────────
const MAX_GET_DATA_LENGTH = 2_048;
const MAX_POST_DATA_LENGTH = 10_000;
const MIN_SIZE = 64;
const MAX_SIZE = 1_024;
const DEFAULT_SIZE = 256;
const MIN_MARGIN = 0;
const MAX_MARGIN = 10;
const DEFAULT_MARGIN = 4;

// ─── Rate Limiting (per-isolate, in-memory) ─────────────────────────────────
// 60 req/min per IP. Each Cloudflare isolate has its own counter — for a
// free, no-auth API this is acceptable (real users rarely hit 60/min from
// one IP; abusers get distributed across isolates anyway).
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 60;

declare global {
  var __qrApiRateLimiter: Map<string, { count: number; resetAt: number }> | undefined;
}

const rateLimiter =
  (globalThis as { __qrApiRateLimiter?: Map<string, { count: number; resetAt: number }> })
    .__qrApiRateLimiter ??
  ((globalThis as { __qrApiRateLimiter?: Map<string, { count: number; resetAt: number }> }).__qrApiRateLimiter =
    new Map<string, { count: number; resetAt: number }>());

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

function getClientIP(request: Request): string {
  const headers = request.headers;
  return (
    headers.get('cf-connecting-ip') ||
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

// ─── Input Validation ─────────────────────────────────────────────────────────
type EccLevel = 'L' | 'M' | 'Q' | 'H';
type OutputFormat = 'png' | 'svg' | 'jpg' | 'jpeg' | 'pdf' | 'webp';

function parseColor(input: string | null | undefined, fallback: string): string {
  if (!input) return fallback;
  // Accept 3-digit (#RGB), 6-digit (#RRGGBB), or 8-digit (#RRGGBBAA with alpha)
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(input) ? input : fallback;
}

function parseTransparent(input: string | boolean | null | undefined): boolean {
  if (typeof input === 'boolean') return input;
  if (typeof input === 'string') {
    const lower = input.toLowerCase().trim();
    return lower === 'true' || lower === '1' || lower === 'yes';
  }
  return false;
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
  // 'jpeg' is an alias for 'jpg' — both produce image/jpeg
  // 'webp' is recognized but returns 501 (requires browser canvas — see docs)
  // JSON format removed per user request — use PNG + canvas.toDataURL if you
  // need a data URL in browser
  const valid: OutputFormat[] = ['png', 'svg', 'jpg', 'jpeg', 'pdf', 'webp'];
  return valid.includes(lower as OutputFormat) ? (lower as OutputFormat) : 'png';
}

interface QrOptions {
  data: string;
  size: number;
  format: OutputFormat;
  dark: string;
  light: string;
  ecc: EccLevel;
  margin: number;
  transparent: boolean;
}

// ─── CORS + shared headers ───────────────────────────────────────────────────
const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
  'Cache-Control': 'public, max-age=86400, s-maxage=604800',
};

function buildJsonError(message: string, status: number, extraHeaders: Record<string, string> = {}): Response {
  // Error responses must NEVER be cached — override the success-only
  // Cache-Control from CORS_HEADERS. Otherwise a CDN would cache 400/413/
  // 429/500 responses and users couldn't recover even after fixing input.
  const noCacheHeaders: Record<string, string> = {
    ...CORS_HEADERS,
    'Cache-Control': 'no-store, max-age=0',
  };
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { ...noCacheHeaders, ...extraHeaders, 'Content-Type': 'application/json' },
  });
}

function buildRateLimitResponse(rate: { remaining: number; resetAt: number }): Response {
  const retryAfter = Math.max(0, Math.ceil((rate.resetAt - Date.now()) / 1000));
  // 429 must NEVER be cached — user recovers when the window resets.
  return new Response(
    JSON.stringify({
      error: 'Rate limit exceeded. Max 60 requests/minute per IP.',
      retryAfter,
    }),
    {
      status: 429,
      headers: {
        ...CORS_HEADERS,
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, max-age=0',
        'X-RateLimit-Limit': String(RATE_LIMIT_MAX_REQUESTS),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': String(Math.floor(rate.resetAt / 1000)),
        'Retry-After': String(retryAfter),
      },
    },
  );
}

function buildRateHeaders(rate: { remaining: number; resetAt: number }): Record<string, string> {
  return {
    'X-RateLimit-Limit': String(RATE_LIMIT_MAX_REQUESTS),
    'X-RateLimit-Remaining': String(rate.remaining),
    'X-RateLimit-Reset': String(Math.floor(rate.resetAt / 1000)),
  };
}

// ─── Core generation logic ───────────────────────────────────────────────────
async function generateQrResponse(
  opts: QrOptions,
  rateHeaders: Record<string, string>,
): Promise<Response> {
  const { data, size, format, dark, light, ecc, margin, transparent } = opts;

  // ─── Transparent background support ──────────────────────────────────────
  // When transparent=true, override the light color to fully transparent
  // (8-digit hex with 00 alpha). Only effective for PNG (JPG doesn't support
  // alpha; PDF embeds PNG which can be transparent; SVG can be transparent).
  const effectiveLight = transparent ? '#00000000' : light;

  const qrOptions = {
    errorCorrectionLevel: ecc,
    margin,
    width: size,
    color: { dark, light: effectiveLight },
  };

  const mergedHeaders = { ...CORS_HEADERS, ...rateHeaders };
  // Error responses should NEVER be cached — only success responses
  const noCacheHeaders = { ...mergedHeaders, 'Cache-Control': 'no-store, max-age=0' };

  try {
    // ─── SVG: vector text ──────────────────────────────────────────────────
    if (format === 'svg') {
      const svgString = await QRCode.toString(data, { ...qrOptions, type: 'svg' });
      return new Response(svgString, {
        status: 200,
        headers: { ...mergedHeaders, 'Content-Type': 'image/svg+xml; charset=utf-8' },
      });
    }

    // ─── PNG: pure-JS PNG encoder via qrcode's toBuffer ───────────────────
    if (format === 'png') {
      const pngBuffer = await QRCode.toBuffer(data, { ...qrOptions, type: 'png' as const });
      return new Response(pngBuffer, {
        status: 200,
        headers: { ...mergedHeaders, 'Content-Type': 'image/png' },
      });
    }

    // ─── JPG/JPEG: decode PNG → raw pixels → re-encode as JPG ──────────────
    // Uses pngjs (pure JS, no native modules) + jpeg-js (pure JS).
    // Works in Cloudflare Workers via nodejs_compat flag.
    // NOTE: JPG does not support alpha channel — transparent background is
    // ignored (JPG always has a solid background, defaults to black if
    // transparent was requested).
    if (format === 'jpg' || format === 'jpeg') {
      // 1. Generate PNG buffer (force opaque white background for JPG)
      const jpgQrOptions = transparent
        ? { ...qrOptions, color: { dark, light: '#ffffff' } } // JPG can't be transparent
        : qrOptions;
      const pngBuffer = await QRCode.toBuffer(data, { ...jpgQrOptions, type: 'png' as const });
      // 2. Decode PNG to raw RGBA pixel data
      const png = PNG.sync.read(pngBuffer);
      // 3. Encode as JPG (quality 90 for sharp QR edges)
      const jpgBuffer = jpeg.encode(
        { data: png.data, width: png.width, height: png.height },
        90,
      );
      return new Response(jpgBuffer.data, {
        status: 200,
        headers: { ...mergedHeaders, 'Content-Type': 'image/jpeg' },
      });
    }

    // ─── PDF: embed PNG image in a PDF document ────────────────────────────
    // Uses jspdf (pure JS, no native modules). Generates an A4 PDF with
    // the QR code centered on the page. Print-ready for business cards,
    // flyers, posters, etc. Supports transparent background (PNG with alpha).
    if (format === 'pdf') {
      const dataUrl = await QRCode.toDataURL(data, qrOptions);
      // A4 portrait: 210 x 297 mm. QR centered, size = min(width, height) * 0.6
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = 210;
      const pageHeight = 297;
      // Scale QR to fit nicely on the page (max 120mm, min 60mm)
      const qrSize = Math.min(120, Math.max(60, size / 8));
      const x = (pageWidth - qrSize) / 2;
      const y = (pageHeight - qrSize) / 2;
      pdf.addImage(dataUrl, 'PNG', x, y, qrSize, qrSize);
      const pdfBuffer = pdf.output('arraybuffer');
      return new Response(pdfBuffer, {
        status: 200,
        headers: { ...mergedHeaders, 'Content-Type': 'application/pdf' },
      });
    }

    // ─── WebP: NOT supported in edge runtime (no canvas/WASM) ─────────────
    // WebP encoding requires either a browser canvas (toDataURL('image/webp'))
    // or a WASM encoder (too heavy for a free API). Instead, return 501 with
    // a clear message + code snippet for client-side conversion.
    //
    // The recommended approach: fetch PNG from this API, draw on a canvas in
    // the browser, call canvas.toDataURL('image/webp'). This is 100% browser-
    // based and works on all modern browsers (Chrome, Firefox, Edge).
    if (format === 'webp') {
      return new Response(
        JSON.stringify({
          error: 'WebP format is not supported by the server-side API (edge runtime has no canvas).',
          reason: 'WebP encoding requires either a browser canvas API or a WASM encoder (too heavy for a free API).',
          solution: 'Fetch PNG from this API and convert to WebP client-side via canvas: fetch(url).then(r => r.blob()).then(draw on canvas).then(canvas.toDataURL("image/webp", 0.9)).',
          codeSnippet: `// Browser-side WebP conversion
const res = await fetch('https://qrendless.pro/api/qr/?data=hello&format=png');
const blob = await res.blob();
const img = await createImageBitmap(blob);
const canvas = document.createElement('canvas');
canvas.width = img.width;
canvas.height = img.height;
canvas.getContext('2d').drawImage(img, 0, 0);
const webpDataUrl = canvas.toDataURL('image/webp', 0.9);`,
          alternativeFormats: ['png', 'jpg', 'svg', 'pdf'],
        }),
        {
          status: 501,
          headers: { ...noCacheHeaders, 'Content-Type': 'application/json' },
        },
      );
    }

    // Should never reach here (parseFormat defaults to 'png')
    return buildJsonError(`Unsupported format: ${format}`, 400, noCacheHeaders);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    // qrcode package throws when data exceeds QR Code capacity
    // (~2,953 bytes for version 40 with L ECC; lower with M/Q/H).
    // Return 413 (Payload Too Large) with a clear, actionable message
    // instead of a generic 500.
    if (/too big|too long|exceed/i.test(message)) {
      return new Response(
        JSON.stringify({
          error: `Data too long to encode in a QR Code (max ~2,953 bytes with L ECC, less with M/Q/H). Reduce data length or lower ECC level. Got ${data.length} chars.`,
          dataLength: data.length,
          ecc,
          suggestion: 'Try ecc=L for maximum capacity, or shorten the data.',
        }),
        {
          status: 413,
          headers: { ...noCacheHeaders, 'Content-Type': 'application/json' },
        },
      );
    }
    // Other unexpected errors → 500 (and never cached)
    return new Response(
      JSON.stringify({ error: `QR generation failed: ${message}` }),
      {
        status: 500,
        headers: { ...noCacheHeaders, 'Content-Type': 'application/json' },
      },
    );
  }
}

// ─── Shared validation logic ─────────────────────────────────────────────────
function validateAndBuildOptions(
  data: string,
  isPost: boolean,
  params: Record<string, string | number | undefined>,
  rateHeaders: Record<string, string>,
): { opts: QrOptions } | { error: Response } {
  if (!data.trim()) {
    return {
      error: buildJsonError(
        `Missing required ${isPost ? 'field' : 'parameter'}: data`,
        400,
        rateHeaders,
      ),
    };
  }

  const maxLength = isPost ? MAX_POST_DATA_LENGTH : MAX_GET_DATA_LENGTH;
  if (data.length > maxLength) {
    return {
      error: buildJsonError(
        `Data too long for ${isPost ? 'POST' : 'GET'} (max ${maxLength} chars).${
          isPost ? '' : ' Use POST /api/qr/ instead.'
        }`,
        413,
        rateHeaders,
      ),
    };
  }

  return {
    opts: {
      data,
      size: parseSize(params.size as string | number | undefined),
      format: parseFormat(params.format as string | undefined),
      dark: parseColor(params.dark as string | null, '#000000'),
      light: parseColor(params.light as string | null, '#ffffff'),
      ecc: parseEcc(params.ecc as string | undefined),
      margin: parseMargin(params.margin as string | number | undefined),
      transparent: parseTransparent(params.transparent as string | boolean | undefined),
    },
  };
}

// ─── GET handler ─────────────────────────────────────────────────────────────
export const onRequestGet: PagesFunction = async (context) => {
  const request = context.request;
  const ip = getClientIP(request);
  const rate = isRateLimited(ip);

  if (rate.limited) {
    return buildRateLimitResponse(rate);
  }

  const rateHeaders = buildRateHeaders(rate);
  const url = new URL(request.url);
  const params: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    params[key] = value;
  });

  const result = validateAndBuildOptions(params.data || '', false, params, rateHeaders);
  if ('error' in result) return result.error;
  return generateQrResponse(result.opts, rateHeaders);
};

// ─── POST handler ─────────────────────────────────────────────────────────────
export const onRequestPost: PagesFunction = async (context) => {
  const request = context.request;
  const ip = getClientIP(request);
  const rate = isRateLimited(ip);

  if (rate.limited) {
    return buildRateLimitResponse(rate);
  }

  const rateHeaders = buildRateHeaders(rate);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return buildJsonError('Invalid JSON body', 400, rateHeaders);
  }

  const result = validateAndBuildOptions(
    typeof body.data === 'string' ? body.data : '',
    true,
    body as Record<string, string | number | undefined>,
    rateHeaders,
  );
  if ('error' in result) return result.error;
  return generateQrResponse(result.opts, rateHeaders);
};

// ─── OPTIONS handler (CORS preflight) ────────────────────────────────────────
export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
};
