/**
 * QREndlessPro — Cloudflare Pages Function: Barcode Generation API
 * ─────────────────────────────────────────────────────────────────────────────
 * Free, no-API-key, CORS-enabled barcode generation for developers.
 *
 *   GET /api/barcode/?data=ABC123&code=code128&format=png&scale=3&height=10
 *
 * Supports 100+ barcode types via bwip-js (pure JavaScript).
 * Zero-harm: no tracking, no data storage, browser-safe CORS.
 */

import bwipjs from 'bwip-js';

// ─── Limits ──────────────────────────────────────────────────────────────────
const MAX_DATA_LENGTH = 2_000;
const MIN_SCALE = 1;
const MAX_SCALE = 20;
const DEFAULT_SCALE = 3;
const MIN_HEIGHT = 1;
const MAX_HEIGHT = 50;
const DEFAULT_HEIGHT = 10;

// ─── Rate Limiting (shared with QR API) ─────────────────────────────────────
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 60;

declare global {
  var __barcodeApiRateLimiter: Map<string, { count: number; resetAt: number }> | undefined;
}

const rateLimiter =
  (globalThis as { __barcodeApiRateLimiter?: Map<string, { count: number; resetAt: number }> })
    .__barcodeApiRateLimiter ??
  ((globalThis as { __barcodeApiRateLimiter?: Map<string, { count: number; resetAt: number }> }).__barcodeApiRateLimiter =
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

// ─── CORS headers ────────────────────────────────────────────────────────────
const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
  'Cache-Control': 'public, max-age=86400, s-maxage=604800',
};

function buildRateHeaders(rate: { remaining: number; resetAt: number }): Record<string, string> {
  return {
    'X-RateLimit-Limit': String(RATE_LIMIT_MAX_REQUESTS),
    'X-RateLimit-Remaining': String(rate.remaining),
    'X-RateLimit-Reset': String(Math.floor(rate.resetAt / 1000)),
  };
}

// ─── Barcode types (common ones — bwip-js supports 100+) ─────────────────────
const VALID_BARCODE_TYPES = new Set([
  // Linear
  'code128', 'code39', 'code39fullascii', 'code93', 'code11',
  'code25interleaved', 'codablockf', 'msi', 'telepenalpha',
  // EAN/UPC
  'ean13', 'ean8', 'ean14', 'upca', 'upce', 'isbn', 'issn', 'ismn',
  // 2D
  'datamatrix', 'pdf417', 'micropdf417', 'aztec', 'maxicode', 'dotcode', 'hanxin',
  'microqrcode', 'qrcode', 'gs1qrcode', 'gs1datamatrix',
  // Postal
  'royalmail', 'planet', 'postnet', 'onecode', 'australiapost', 'japanpost', 'kix', 'daft',
  // GS1 DataBar
  'databaromni', 'databarstacked', 'databarstackedomni', 'databarlimited',
  'databarexpanded', 'databarexpandedstacked',
  // Special
  'epcqrcode', 'swissqrcode',
]);

function validateBarcodeType(type: string): string {
  const lower = type.toLowerCase().trim();
  // Allow any bwip-js type (not just the predefined ones — bwip-js supports 100+)
  // But validate against the known set for safety
  if (VALID_BARCODE_TYPES.has(lower)) return lower;
  // For unknown types, still try — bwip-js might support it
  return lower;
}

function parseColor(input: string | null | undefined, fallback: string): string {
  if (!input) return fallback;
  return /^#[0-9a-fA-F]{6}$/.test(input) ? input : fallback;
}

// ─── GET handler ─────────────────────────────────────────────────────────────
export const onRequestGet: PagesFunction = async (context) => {
  // DISABLED: Barcode API is not a public API — only the QR API (/api/qr/) is public.
  // The barcode generator tool runs 100% in the browser (bwip-js client-side).
  // This endpoint was generating wasted Pages Functions requests from bots/crawlers.
  // Return 404 to stop all traffic to this endpoint.
  return new Response(JSON.stringify({ error: 'Not Found' }), {
    status: 404,
    headers: { 'Content-Type': 'application/json' },
  });

  // eslint-disable-next-line no-unreachable
  const request = context.request;
  const ip = getClientIP(request);
  const rate = isRateLimited(ip);

  if (rate.limited) {
    const retryAfter = Math.max(0, Math.ceil((rate.resetAt - Date.now()) / 1000));
    return new Response(
      JSON.stringify({ error: 'Rate limit exceeded. Max 60 requests/minute per IP.', retryAfter }),
      {
        status: 429,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store, max-age=0',
          'Retry-After': String(retryAfter),
        },
      },
    );
  }

  const rateHeaders = buildRateHeaders(rate);
  const mergedHeaders = { ...CORS_HEADERS, ...rateHeaders };

  try {
    const url = new URL(request.url);
    const data = url.searchParams.get('data') || '';
    const bcid = url.searchParams.get('code') || url.searchParams.get('bcid') || 'code128';
    const format = (url.searchParams.get('format') || 'png').toLowerCase();
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, parseInt(url.searchParams.get('scale') || String(DEFAULT_SCALE), 10) || DEFAULT_SCALE));
    const height = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, parseInt(url.searchParams.get('height') || String(DEFAULT_HEIGHT), 10) || DEFAULT_HEIGHT));
    const barColor = parseColor(url.searchParams.get('barcolor') || url.searchParams.get('dark'), '#000000');
    const bgColor = parseColor(url.searchParams.get('backgroundcolor') || url.searchParams.get('light'), '#ffffff');
    const includetext = url.searchParams.get('includetext') !== 'false';

    if (!data.trim()) {
      return new Response(
        JSON.stringify({ error: 'Missing required parameter: data' }),
        { status: 400, headers: { ...mergedHeaders, 'Cache-Control': 'no-store, max-age=0', 'Content-Type': 'application/json' } },
      );
    }

    if (data.length > MAX_DATA_LENGTH) {
      return new Response(
        JSON.stringify({ error: `Data too long (max ${MAX_DATA_LENGTH} chars)` }),
        { status: 413, headers: { ...mergedHeaders, 'Cache-Control': 'no-store, max-age=0', 'Content-Type': 'application/json' } },
      );
    }

    const validatedBcid = validateBarcodeType(bcid);

    const bwipOptions: Record<string, unknown> = {
      bcid: validatedBcid,
      text: data,
      scale,
      height,
      includetext,
      textxalign: 'center',
      barcolor: barColor,
      backgroundcolor: bgColor,
      paddingwidth: 10,
      paddingheight: 5,
    };

    if (format === 'svg') {
      const svg = bwipjs.toSVG(bwipOptions);
      return new Response(svg, {
        status: 200,
        headers: { ...mergedHeaders, 'Content-Type': 'image/svg+xml; charset=utf-8' },
      });
    }

    // Default: PNG (via toBuffer) — fallback to SVG if toBuffer not available
    // (Cloudflare Workers may not support Node.js Buffer)
    if (typeof bwipjs.toBuffer === 'function') {
      const pngBuffer = bwipjs.toBuffer(bwipOptions);
      return new Response(pngBuffer, {
        status: 200,
        headers: { ...mergedHeaders, 'Content-Type': 'image/png' },
      });
    }

    // Fallback: return SVG (toSVG works in Workers because it returns a string)
    const svg = bwipjs.toSVG(bwipOptions);
    return new Response(svg, {
      status: 200,
      headers: { ...mergedHeaders, 'Content-Type': 'image/svg+xml; charset=utf-8' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: `Barcode generation failed: ${message}` }),
      { status: 500, headers: { ...mergedHeaders, 'Cache-Control': 'no-store, max-age=0', 'Content-Type': 'application/json' } },
    );
  }
};

// ─── OPTIONS handler (CORS preflight) ────────────────────────────────────────
export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
};
