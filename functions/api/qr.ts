/**
 * QREndlessPro — Cloudflare Pages Function: QR Code Generation API
 * ─────────────────────────────────────────────────────────────────────────────
 * Free, no-API-key, CORS-enabled QR code generation for developers.
 *
 * Production endpoint: https://qrendless.pro/api/qr/
 *
 *   GET  /api/qr/?data=<text>&size=256&format=png|jpg|svg|pdf&transparent=true&dark=#000&light=#fff&ecc=M&margin=4
 *   POST /api/qr/        JSON body: { data, size, format, transparent, dark, light, ecc, margin }
 *
 * Response formats (4 — no WebP, no JSON):
 *   format=png  → image/png (uses QRCode.create() + pngjs — no canvas needed)
 *   format=jpg  → image/jpeg (PNG → pngjs.decode → jpeg-js.encode)
 *   format=svg  → image/svg+xml (uses QRCode.toString — pure JS)
 *   format=pdf  → application/pdf (PNG → base64 dataURL → jspdf.addImage)
 *
 * Rate limit: 60 requests/minute per IP (cf-connecting-ip priority).
 * Zero-harm: no PII logging, no tracking, HTTPS encrypted.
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

// ─── Rate Limiting ───────────────────────────────────────────────────────────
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
  return {
    limited: entry.count > RATE_LIMIT_MAX_REQUESTS,
    remaining: Math.max(0, RATE_LIMIT_MAX_REQUESTS - entry.count),
    resetAt: entry.resetAt,
  };
}

function getClientIP(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

// ─── Input Validation ─────────────────────────────────────────────────────────
type EccLevel = 'L' | 'M' | 'Q' | 'H';
type OutputFormat = 'png' | 'svg' | 'jpg' | 'jpeg' | 'pdf';

function parseColor(input: string | null | undefined, fallback: string): string {
  if (!input) return fallback;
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
  return (['L', 'M', 'Q', 'H'] as const).includes(upper as EccLevel) ? (upper as EccLevel) : 'M';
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
  const valid: OutputFormat[] = ['png', 'svg', 'jpg', 'jpeg', 'pdf'];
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

// ─── Color helper ────────────────────────────────────────────────────────────
function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  if (h.length === 8) h = h.substring(0, 6); // Strip alpha for RGB
  return [
    parseInt(h.substring(0, 2), 16),
    parseInt(h.substring(2, 4), 16),
    parseInt(h.substring(4, 6), 16),
  ];
}

// ─── Core QR → PNG renderer (no canvas, no toBuffer — uses create() + pngjs) ─
// This is the KEY FIX: QRCode.toBuffer() doesn't exist in Cloudflare Workers
// (browser build). Instead, we use QRCode.create() to get the QR matrix, then
// manually render it to a PNG using pngjs — 100% pure JS, no canvas needed.
//
// Returns both the PNG buffer AND the raw pixel data, so JPG encoding can
// skip PNG.sync.read() (which fails in Workers due to zlib.Inflate issue).
function renderQrToPng(opts: QrOptions): { buffer: Uint8Array; data: Uint8Array; width: number; height: number } {
  const { data, size, dark, light, ecc, margin, transparent } = opts;

  // 1. Create QR matrix using core create() — works in Workers
  const qr = QRCode.create(data, { errorCorrectionLevel: ecc });
  const moduleCount = qr.modules.size;

  // 2. Calculate pixel dimensions
  const totalModules = moduleCount + margin * 2;
  const moduleSize = Math.max(1, Math.floor(size / totalModules));
  const imgSize = totalModules * moduleSize;

  // 3. Parse colors
  const [dr, dg, db] = hexToRgb(dark);
  const [lr, lg, lb] = hexToRgb(light);
  const lightAlpha = transparent ? 0 : 255;

  // 4. Create PNG via pngjs (pure JS, no canvas)
  const png = new PNG({ width: imgSize, height: imgSize });
  const pixels = png.data;

  // 5. Fill background (light modules — transparent if requested)
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = lr;
    pixels[i + 1] = lg;
    pixels[i + 2] = lb;
    pixels[i + 3] = lightAlpha;
  }

  // 6. Draw dark modules (always opaque — alpha=255)
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.modules.get(row, col)) {
        const startX = (col + margin) * moduleSize;
        const startY = (row + margin) * moduleSize;
        for (let y = 0; y < moduleSize; y++) {
          for (let x = 0; x < moduleSize; x++) {
            const idx = (imgSize * (startY + y) + (startX + x)) << 2;
            pixels[idx] = dr;
            pixels[idx + 1] = dg;
            pixels[idx + 2] = db;
            pixels[idx + 3] = 255;
          }
        }
      }
    }
  }

  // 7. Encode PNG buffer + return raw pixel data for reuse
  const buffer = PNG.sync.write(png);
  return { buffer, data: png.data, width: imgSize, height: imgSize };
}

// ─── CORS + headers ─────────────────────────────────────────────────────────
const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': 'https://qrendless.pro',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
  'Cache-Control': 'public, max-age=86400, s-maxage=604800',
};

function buildJsonError(message: string, status: number, extraHeaders: Record<string, string> = {}): Response {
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

  const mergedHeaders = { ...CORS_HEADERS, ...rateHeaders };
  const noCacheHeaders = { ...mergedHeaders, 'Cache-Control': 'no-store, max-age=0' };

  try {
    // ─── SVG: uses QRCode.toString — pure JS, works in Workers ────────────
    if (format === 'svg') {
      const svgString = await QRCode.toString(data, {
        errorCorrectionLevel: ecc,
        margin,
        width: size,
        color: { dark, light: transparent ? '#00000000' : light },
        type: 'svg',
      });
      return new Response(svgString, {
        status: 200,
        headers: { ...mergedHeaders, 'Content-Type': 'image/svg+xml; charset=utf-8' },
      });
    }

    // ─── PNG: render QR matrix → pngjs (no canvas/toBuffer needed) ────────
    if (format === 'png') {
      const { buffer } = renderQrToPng(opts);
      return new Response(buffer, {
        status: 200,
        headers: { ...mergedHeaders, 'Content-Type': 'image/png' },
      });
    }

    // ─── JPG/JPEG: use raw pixel data directly → jpeg-js.encode ──────────
    // KEY FIX: Skip PNG.sync.read() (which fails in Workers due to
    // zlib.Inflate "cannot be invoked without 'new'" error). Instead,
    // use the raw RGBA pixel data from renderQrToPng() directly.
    if (format === 'jpg' || format === 'jpeg') {
      const jpgOpts = transparent
        ? { ...opts, transparent: false, light: '#ffffff' }
        : opts;
      const { data: pixelData, width, height } = renderQrToPng(jpgOpts);
      const jpgBuffer = jpeg.encode(
        { data: pixelData, width, height },
        90,
      );
      return new Response(jpgBuffer.data, {
        status: 200,
        headers: { ...mergedHeaders, 'Content-Type': 'image/jpeg' },
      });
    }

    // ─── PDF: PNG buffer → base64 dataURL → jspdf.addImage ───────────────
    if (format === 'pdf') {
      const { buffer } = renderQrToPng(opts);
      const base64 = Buffer.from(buffer).toString('base64');
      const dataUrl = `data:image/png;base64,${base64}`;
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const qrSize = Math.min(120, Math.max(60, size / 8));
      const x = (210 - qrSize) / 2;
      const y = (297 - qrSize) / 2;
      pdf.addImage(dataUrl, 'PNG', x, y, qrSize, qrSize);
      const pdfBuffer = pdf.output('arraybuffer');
      return new Response(pdfBuffer, {
        status: 200,
        headers: { ...mergedHeaders, 'Content-Type': 'application/pdf' },
      });
    }

    return buildJsonError(`Unsupported format: ${format}`, 400, noCacheHeaders);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    if (/too big|too long|exceed/i.test(message)) {
      return new Response(
        JSON.stringify({
          error: `Data too long to encode in a QR Code (max ~2,953 bytes with L ECC). Got ${data.length} chars.`,
          dataLength: data.length,
          ecc,
          suggestion: 'Try ecc=L for maximum capacity, or shorten the data.',
        }),
        { status: 413, headers: { ...noCacheHeaders, 'Content-Type': 'application/json' } },
      );
    }
    return new Response(
      JSON.stringify({ error: `QR generation failed: ${message}` }),
      { status: 500, headers: { ...noCacheHeaders, 'Content-Type': 'application/json' } },
    );
  }
}

// ─── Shared validation ───────────────────────────────────────────────────────
function validateAndBuildOptions(
  data: string,
  isPost: boolean,
  params: Record<string, string | number | undefined>,
  rateHeaders: Record<string, string>,
): { opts: QrOptions } | { error: Response } {
  if (!data.trim()) {
    return { error: buildJsonError(`Missing required ${isPost ? 'field' : 'parameter'}: data`, 400, rateHeaders) };
  }
  const maxLength = isPost ? MAX_POST_DATA_LENGTH : MAX_GET_DATA_LENGTH;
  if (data.length > maxLength) {
    return {
      error: buildJsonError(
        `Data too long for ${isPost ? 'POST' : 'GET'} (max ${maxLength} chars).${isPost ? '' : ' Use POST /api/qr/ instead.'}`,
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

// ─── Handlers ────────────────────────────────────────────────────────────────
export const onRequestGet: PagesFunction = async (context) => {
  return new Response(JSON.stringify({ error: 'QR API temporarily disabled — remove this line to re-enable.' }), { status: 503, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': 'https://qrendless.pro' } });
  const request = context.request;
  const ip = getClientIP(request);
  const rate = isRateLimited(ip);
  if (rate.limited) return buildRateLimitResponse(rate);

  const rateHeaders = buildRateHeaders(rate);
  const url = new URL(request.url);
  const params: Record<string, string> = {};
  url.searchParams.forEach((value, key) => { params[key] = value; });

  const result = validateAndBuildOptions(params.data || '', false, params, rateHeaders);
  if ('error' in result) return result.error;
  return generateQrResponse(result.opts, rateHeaders);
};

export const onRequestPost: PagesFunction = async (context) => {
  return new Response(JSON.stringify({ error: 'QR API temporarily disabled — remove this line to re-enable.' }), { status: 503, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': 'https://qrendless.pro' } });
  const request = context.request;
  // ─── CSRF protection: reject cross-origin requests (defense-in-depth) ──
  // Matches the pattern in contact.ts L98, reply.ts L50, site-reviews.ts L163,
  // qr/share.ts L25. Browsers always send Origin for cross-origin fetch().
  const origin = request.headers.get('Origin');
  if (origin && origin !== 'https://qrendless.pro' && origin !== 'https://www.qrendless.pro') {
    return buildJsonError('Cross-origin requests not allowed.', 403);
  }
  const ip = getClientIP(request);
  const rate = isRateLimited(ip);
  if (rate.limited) return buildRateLimitResponse(rate);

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

export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
};
