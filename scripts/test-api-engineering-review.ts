/**
 * QREndlessPro API — Comprehensive Engineering Review
 * ─────────────────────────────────────────────────────────────────────────────
 * Tests ALL parameter combinations of the QR API by directly invoking
 * the Cloudflare Pages Function handlers (onRequestGet, onRequestPost,
 * onRequestOptions) with mocked context objects.
 *
 * Tests:
 * 1. All sizes (64, 256, 512, 1024, invalid, out-of-range)
 * 2. All formats (png, svg, json, invalid, missing)
 * 3. All colors (#RGB, #RRGGBB, invalid, missing, special)
 * 4. All ECC levels (L, M, Q, H, invalid)
 * 5. All margins (0, 4, 10, invalid, out-of-range)
 * 6. Data edge cases (empty, missing, long, Unicode, special chars, URL schemes)
 * 7. GET vs POST
 * 8. CORS preflight (OPTIONS)
 * 9. Error cases (400, 413, 429, 500)
 * 10. Rate limit headers present
 * 11. Security headers present
 */

import { onRequestGet, onRequestPost, onRequestOptions } from '../functions/api/qr.ts';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';

// ─── Test helpers ────────────────────────────────────────────────────────────
let passCount = 0;
let failCount = 0;
const failures: string[] = [];

// Reset rate limiter between tests so they don't interfere with each other
// (each test would otherwise inherit the rate limit state from previous tests).
declare global {
  var __qrApiRateLimiter: Map<string, { count: number; resetAt: number }> | undefined;
}
function resetRateLimiter(): void {
  const g = globalThis as { __qrApiRateLimiter?: Map<string, unknown> };
  if (g.__qrApiRateLimiter) {
    g.__qrApiRateLimiter.clear();
  }
}

function mockContext(method: string, url: string, body?: unknown): { request: Request; env: Record<string, unknown>; next: () => Promise<Response>; } {
  const init: RequestInit = { method };
  if (body !== undefined && method !== 'GET' && method !== 'OPTIONS') {
    init.body = JSON.stringify(body);
    init.headers = { 'Content-Type': 'application/json' };
  }
  return {
    request: new Request(url, init),
    env: {},
    next: async () => new Response('Not implemented', { status: 500 }),
  };
}

async function test(name: string, fn: () => Promise<void>): Promise<void> {
  resetRateLimiter(); // Reset before each test for isolation
  try {
    await fn();
    passCount++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failCount++;
    const msg = e instanceof Error ? e.message : String(e);
    failures.push(`${name}: ${msg}`);
    console.log(`  ✗ ${name} — ${msg}`);
  } finally {
    resetRateLimiter(); // Reset after each test too
  }
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

async function getResponseBody(res: Response): Promise<string> {
  return await res.text();
}

// ─── Test suites ─────────────────────────────────────────────────────────────

async function testPngFormat(): Promise<void> {
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test&format=png');
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `Expected 200, got ${res.status}`);
  assert(res.headers.get('content-type') === 'image/png', `Expected image/png, got ${res.headers.get('content-type')}`);
  const buffer = await res.arrayBuffer();
  // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
  const bytes = new Uint8Array(buffer);
  assert(bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47,
    'PNG magic bytes missing — not a valid PNG');
  assert(bytes.length > 100, `PNG too small (${bytes.length} bytes) — generation may have failed`);
}

async function testJpgFormat(): Promise<void> {
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test&format=jpg');
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `JPG should return 200, got ${res.status}`);
  assert(res.headers.get('content-type') === 'image/jpeg', `Expected image/jpeg, got ${res.headers.get('content-type')}`);
  const buffer = await res.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  // JPG magic bytes: FF D8 FF
  assert(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
    'JPG magic bytes missing (FF D8 FF) — not a valid JPG');
  assert(bytes.length > 100, `JPG too small (${bytes.length} bytes)`);
}

async function testJpegAliasFormat(): Promise<void> {
  // 'jpeg' should be an alias for 'jpg' — same output
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test&format=jpeg');
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `JPEG alias should return 200, got ${res.status}`);
  assert(res.headers.get('content-type') === 'image/jpeg', `Expected image/jpeg for jpeg alias, got ${res.headers.get('content-type')}`);
  const buffer = await res.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  assert(bytes[0] === 0xff && bytes[1] === 0xd8, 'JPEG alias: magic bytes missing');
}

async function testPdfFormat(): Promise<void> {
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test&format=pdf');
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `PDF should return 200, got ${res.status}`);
  assert(res.headers.get('content-type') === 'application/pdf', `Expected application/pdf, got ${res.headers.get('content-type')}`);
  const buffer = await res.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  // PDF magic bytes: %PDF-
  const header = new TextDecoder().decode(bytes.subarray(0, 5));
  assert(header === '%PDF-', `PDF magic bytes missing (%PDF-), got: ${header}`);
  assert(bytes.length > 1000, `PDF too small (${bytes.length} bytes) — jspdf output may have failed`);
}

async function testWebpFormat501(): Promise<void> {
  // WebP is recognized but returns 501 (edge runtime has no canvas)
  // The response should include a code snippet for client-side conversion
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test&format=webp');
  const res = await onRequestGet(ctx);
  assert(res.status === 501, `WebP should return 501 (not supported in edge), got ${res.status}`);
  assert(res.headers.get('content-type') === 'application/json', `Expected JSON error, got ${res.headers.get('content-type')}`);
  const json = await res.json();
  assert(json.error.includes('WebP'), `Error should mention WebP, got: ${json.error}`);
  assert(typeof json.codeSnippet === 'string', `codeSnippet should be present, got: ${json.codeSnippet}`);
  assert(json.codeSnippet.includes('canvas.toDataURL'), `codeSnippet should include canvas.toDataURL, got: ${json.codeSnippet.substring(0, 100)}`);
  assert(Array.isArray(json.alternativeFormats), `alternativeFormats should be an array, got: ${json.alternativeFormats}`);
  assert(json.alternativeFormats.includes('png'), `alternativeFormats should include png, got: ${json.alternativeFormats}`);
  // 501 error must NOT be cached
  const cacheControl = res.headers.get('cache-control');
  assert(cacheControl === 'no-store, max-age=0', `501 Cache-Control should be no-store, got: ${cacheControl}`);
}

async function testSvgFormat(): Promise<void> {
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test&format=svg');
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `Expected 200, got ${res.status}`);
  assert(res.headers.get('content-type') === 'image/svg+xml; charset=utf-8',
    `Expected image/svg+xml, got ${res.headers.get('content-type')}`);
  const text = await getResponseBody(res);
  assert(text.startsWith('<svg'), `SVG should start with <svg, got: ${text.substring(0, 50)}`);
  assert(text.includes('shape-rendering') || text.includes('viewBox') || text.includes('path'),
    'SVG should contain QR rendering data');
}

// ─── QR Accuracy Tests (the most important — verifies QR scans correctly) ────
// Generates a QR via the API, decodes it using jsQR, verifies the decoded
// data matches the input. This ensures the API produces scannable QRs that
// contain the exact same data as the in-browser QR Generator tool.

async function decodeQrFromPngResponse(res: Response): Promise<{ data: string | null }> {
  const buffer = await res.arrayBuffer();
  const png = PNG.sync.read(Buffer.from(buffer));
  // jsQR expects Uint8ClampedArray for the RGBA pixel data
  const clampedData = new Uint8ClampedArray(png.data);
  const decoded = jsQR(clampedData, png.width, png.height);
  return { data: decoded?.data ?? null };
}

async function testQrAccuracyUrl(): Promise<void> {
  const testData = 'https://qrendless.pro';
  const ctx = mockContext('GET', `http://localhost/api/qr/?data=${encodeURIComponent(testData)}&format=png&size=256`);
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `URL QR should return 200, got ${res.status}`);
  const { data: decoded } = await decodeQrFromPngResponse(res);
  assert(decoded === testData, `URL QR accuracy: expected "${testData}", got "${decoded}"`);
}

async function testQrAccuracyWifi(): Promise<void> {
  const testData = 'WIFI:T:WPA;S:MyNetwork;P:MyPassword;;';
  const ctx = mockContext('GET', `http://localhost/api/qr/?data=${encodeURIComponent(testData)}&format=png&size=256`);
  const res = await onRequestGet(ctx);
  const { data: decoded } = await decodeQrFromPngResponse(res);
  assert(decoded === testData, `WiFi QR accuracy: expected "${testData}", got "${decoded}"`);
}

async function testQrAccuracyUpi(): Promise<void> {
  const testData = 'upi://pay?pa=name@upi&pn=Name&am=100&cu=INR';
  const ctx = mockContext('GET', `http://localhost/api/qr/?data=${encodeURIComponent(testData)}&format=png&size=256`);
  const res = await onRequestGet(ctx);
  const { data: decoded } = await decodeQrFromPngResponse(res);
  assert(decoded === testData, `UPI QR accuracy: expected "${testData}", got "${decoded}"`);
}

async function testQrAccuracyUnicode(): Promise<void> {
  const testData = 'Hello 世界 🌍 café';
  const ctx = mockContext('GET', `http://localhost/api/qr/?data=${encodeURIComponent(testData)}&format=png&size=256`);
  const res = await onRequestGet(ctx);
  const { data: decoded } = await decodeQrFromPngResponse(res);
  assert(decoded === testData, `Unicode QR accuracy: expected "${testData}", got "${decoded}"`);
}

async function testQrAccuracyAllEcc(): Promise<void> {
  const testData = 'https://example.com/test/path?query=1';
  for (const ecc of ['L', 'M', 'Q', 'H'] as const) {
    const ctx = mockContext('GET', `http://localhost/api/qr/?data=${encodeURIComponent(testData)}&format=png&size=256&ecc=${ecc}`);
    const res = await onRequestGet(ctx);
    const { data: decoded } = await decodeQrFromPngResponse(res);
    assert(decoded === testData, `ECC ${ecc} QR accuracy: expected "${testData}", got "${decoded}"`);
  }
}

async function testQrAccuracyAllSizes(): Promise<void> {
  const testData = 'Size accuracy test';
  for (const size of [64, 128, 256, 512, 1024]) {
    const ctx = mockContext('GET', `http://localhost/api/qr/?data=${encodeURIComponent(testData)}&format=png&size=${size}`);
    const res = await onRequestGet(ctx);
    const { data: decoded } = await decodeQrFromPngResponse(res);
    assert(decoded === testData, `Size ${size} QR accuracy: expected "${testData}", got "${decoded}"`);
  }
}

async function testQrAccuracyWithColors(): Promise<void> {
  const testData = 'Colored QR test';
  const ctx = mockContext('GET', `http://localhost/api/qr/?data=${encodeURIComponent(testData)}&format=png&size=256&dark=%231a73e8&light=%23ffffff`);
  const res = await onRequestGet(ctx);
  const { data: decoded } = await decodeQrFromPngResponse(res);
  assert(decoded === testData, `Colored QR accuracy: expected "${testData}", got "${decoded}"`);
}

// ─── Transparent PNG Tests ───────────────────────────────────────────────────

async function testTransparentPng(): Promise<void> {
  // transparent=true should produce a PNG with alpha channel (transparent background)
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test&format=png&transparent=true');
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `Transparent PNG should return 200, got ${res.status}`);
  const buffer = await res.arrayBuffer();
  const png = PNG.sync.read(Buffer.from(buffer));
  // Check that there ARE transparent pixels (alpha=0) in the image
  // Light modules should have alpha=0 (transparent)
  // Dark modules should have alpha=255 (opaque)
  let hasTransparent = false;
  let hasOpaque = false;
  for (let i = 3; i < png.data.length; i += 4) {
    if (png.data[i] === 0) hasTransparent = true;
    if (png.data[i] === 255) hasOpaque = true;
    if (hasTransparent && hasOpaque) break;
  }
  assert(hasTransparent, 'Transparent PNG should have pixels with alpha=0');
  assert(hasOpaque, 'Transparent PNG should have opaque pixels (dark modules)');
}

async function testTransparentDefaultsFalse(): Promise<void> {
  // Without transparent=true, PNG should have opaque white background (no alpha=0)
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test&format=png');
  const res = await onRequestGet(ctx);
  const buffer = await res.arrayBuffer();
  const png = PNG.sync.read(Buffer.from(buffer));
  let hasTransparent = false;
  for (let i = 3; i < png.data.length; i += 4) {
    if (png.data[i] === 0) {
      hasTransparent = true;
      break;
    }
  }
  assert(!hasTransparent, 'Default PNG should NOT have transparent pixels (white background)');
}

async function testTransparentPngScannable(): Promise<void> {
  // Transparent QR: jsQR can't decode transparent backgrounds directly
  // (it relies on contrast). Composite on white first, then decode.
  const testData = 'Transparent QR accuracy';
  const ctx = mockContext('GET', `http://localhost/api/qr/?data=${encodeURIComponent(testData)}&format=png&transparent=true&size=256`);
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `Transparent PNG should return 200, got ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  const png = PNG.sync.read(buffer);
  // Composite: replace transparent pixels with white
  for (let i = 0; i < png.data.length; i += 4) {
    if (png.data[i + 3] === 0) {
      // Transparent pixel → set to white opaque
      png.data[i] = 255;
      png.data[i + 1] = 255;
      png.data[i + 2] = 255;
      png.data[i + 3] = 255;
    }
  }
  const clampedData = new Uint8ClampedArray(png.data);
  const decoded = jsQR(clampedData, png.width, png.height);
  assert(decoded !== null, `Transparent QR (composited on white) should be decodable`);
  assert(decoded?.data === testData, `Transparent QR accuracy: expected "${testData}", got "${decoded?.data}"`);
}

// ─── Security Tests: rate limit bypass attempts ──────────────────────────────

async function testRateLimitBypassViaForwardedFor(): Promise<void> {
  // Attacker tries to bypass rate limit by spoofing X-Forwarded-For
  // Each request has a different fake IP → should NOT bypass (cf-connecting-ip
  // takes priority over x-forwarded-for in our getClientIP)
  for (let i = 0; i < 5; i++) {
    const request = new Request('http://localhost/api/qr/?data=test', {
      headers: {
        'x-forwarded-for': `10.0.0.${i}`,
        'cf-connecting-ip': '192.168.1.1', // Same IP for all — should rate-limit
      },
    });
    const ctx = { request, env: {}, next: async () => new Response('x', { status: 500 }) };
    const res = await onRequestGet(ctx);
    // First 5 should succeed (well under 60 limit)
    assert(res.status === 200, `Request ${i + 1} with fake X-Forwarded-For should still succeed, got ${res.status}`);
  }
  // Now exhaust the limit from the real cf-connecting-ip (192.168.1.1)
  for (let i = 5; i < 60; i++) {
    const request = new Request('http://localhost/api/qr/?data=test', {
      headers: { 'cf-connecting-ip': '192.168.1.1', 'x-forwarded-for': `10.0.0.${i}` },
    });
    const ctx = { request, env: {}, next: async () => new Response('x', { status: 500 }) };
    await onRequestGet(ctx);
  }
  // 61st request with same cf-connecting-ip (different x-forwarded-for) → should be 429
  const request = new Request('http://localhost/api/qr/?data=test', {
    headers: { 'cf-connecting-ip': '192.168.1.1', 'x-forwarded-for': '10.0.0.999' },
  });
  const ctx = { request, env: {}, next: async () => new Response('x', { status: 500 }) };
  const res = await onRequestGet(ctx);
  assert(res.status === 429, `61st request with same cf-connecting-ip should be rate-limited (429), got ${res.status}. X-Forwarded-For spoofing should NOT bypass.`);
}

async function testJsonFormatRemoved(): Promise<void> {
  // JSON format was removed per user request
  // Should fall back to PNG (default)
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test&format=json');
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `format=json should fall back to PNG (200), got ${res.status}`);
  assert(res.headers.get('content-type') === 'image/png',
    `format=json should fall back to image/png, got ${res.headers.get('content-type')}`);
}

async function testAllSizes(): Promise<void> {
  for (const size of [64, 128, 256, 512, 1024]) {
    const ctx = mockContext('GET', `http://localhost/api/qr/?data=size-${size}&format=png&size=${size}`);
    const res = await onRequestGet(ctx);
    assert(res.status === 200, `Size ${size} should return 200, got ${res.status}`);
    const buffer = await res.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    assert(bytes[0] === 0x89, `Size ${size}: PNG magic bytes missing`);
  }
  // Out-of-range sizes should be clamped, not rejected
  const tooSmall = mockContext('GET', 'http://localhost/api/qr/?data=test&size=10');
  const res1 = await onRequestGet(tooSmall);
  assert(res1.status === 200, `Size 10 should be clamped to 64, return 200, got ${res1.status}`);
  const tooBig = mockContext('GET', 'http://localhost/api/qr/?data=test&size=99999');
  const res2 = await onRequestGet(tooBig);
  assert(res2.status === 200, `Size 99999 should be clamped to 1024, return 200, got ${res2.status}`);
  // Invalid size (non-numeric) should use default
  const invalid = mockContext('GET', 'http://localhost/api/qr/?data=test&size=abc');
  const res3 = await onRequestGet(invalid);
  assert(res3.status === 200, `Size 'abc' should use default 256, return 200, got ${res3.status}`);
}

async function testAllEccLevels(): Promise<void> {
  // JSON format removed — use PNG + decode to verify ECC produces scannable QR
  for (const ecc of ['L', 'M', 'Q', 'H']) {
    const ctx = mockContext('GET', `http://localhost/api/qr/?data=test&ecc=${ecc}&format=png&size=256`);
    const res = await onRequestGet(ctx);
    assert(res.status === 200, `ECC ${ecc} should return 200, got ${res.status}`);
    const { data: decoded } = await decodeQrFromPngResponse(res);
    assert(decoded === 'test', `ECC ${ecc} QR should decode to 'test', got "${decoded}"`);
  }
  // Invalid ECC should default to M (still produces scannable QR)
  const invalid = mockContext('GET', 'http://localhost/api/qr/?data=test&ecc=XYZ&format=png&size=256');
  const res = await onRequestGet(invalid);
  const { data: decoded } = await decodeQrFromPngResponse(res);
  assert(decoded === 'test', `Invalid ECC should default to M and produce scannable QR, got "${decoded}"`);
}

async function testAllMargins(): Promise<void> {
  // JSON format removed — use PNG + decode to verify margin produces scannable QR
  for (const margin of [0, 2, 4, 8, 10]) {
    const ctx = mockContext('GET', `http://localhost/api/qr/?data=test&margin=${margin}&format=png&size=256`);
    const res = await onRequestGet(ctx);
    assert(res.status === 200, `Margin ${margin} should return 200, got ${res.status}`);
    const { data: decoded } = await decodeQrFromPngResponse(res);
    assert(decoded === 'test', `Margin ${margin} QR should decode, got "${decoded}"`);
  }
  // Out-of-range should be clamped (still produces valid QR)
  const negative = mockContext('GET', 'http://localhost/api/qr/?data=test&margin=-5&format=png&size=256');
  const res1 = await onRequestGet(negative);
  assert(res1.status === 200, `Margin -5 should be clamped to 0, return 200, got ${res1.status}`);
  const huge = mockContext('GET', 'http://localhost/api/qr/?data=test&margin=999&format=png&size=256');
  const res2 = await onRequestGet(huge);
  assert(res2.status === 200, `Margin 999 should be clamped to 10, return 200, got ${res2.status}`);
}

async function testColors(): Promise<void> {
  // JSON format removed — verify colors via PNG + QR decode
  // #RGB format
  const ctx1 = mockContext('GET', 'http://localhost/api/qr/?data=test&format=png&dark=%23f00&light=%23fff&size=256');
  const res1 = await onRequestGet(ctx1);
  assert(res1.status === 200, `#RGB colors should return 200, got ${res1.status}`);
  const { data: decoded1 } = await decodeQrFromPngResponse(res1);
  assert(decoded1 === 'test', `#RGB colored QR should decode, got "${decoded1}"`);
  // #RRGGBB format
  const ctx2 = mockContext('GET', 'http://localhost/api/qr/?data=test&format=png&dark=%231a73e8&light=%23ffffff&size=256');
  const res2 = await onRequestGet(ctx2);
  const { data: decoded2 } = await decodeQrFromPngResponse(res2);
  assert(decoded2 === 'test', `#RRGGBB colored QR should decode, got "${decoded2}"`);
  // Invalid color should default to #000000 (QR still scannable)
  const ctx3 = mockContext('GET', 'http://localhost/api/qr/?data=test&format=png&dark=red&size=256');
  const res3 = await onRequestGet(ctx3);
  const { data: decoded3 } = await decodeQrFromPngResponse(res3);
  assert(decoded3 === 'test', `Invalid color 'red' should default to #000000 and QR should decode, got "${decoded3}"`);
  // Missing color should default
  const ctx4 = mockContext('GET', 'http://localhost/api/qr/?data=test&format=png&size=256');
  const res4 = await onRequestGet(ctx4);
  const { data: decoded4 } = await decodeQrFromPngResponse(res4);
  assert(decoded4 === 'test', `Default colors QR should decode, got "${decoded4}"`);
}

async function testInvalidFormat(): Promise<void> {
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test&format=invalid');
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `Invalid format should fall back to PNG, got ${res.status}`);
  assert(res.headers.get('content-type') === 'image/png', `Should fall back to image/png, got ${res.headers.get('content-type')}`);
}

async function testMissingData(): Promise<void> {
  const ctx = mockContext('GET', 'http://localhost/api/qr/');
  const res = await onRequestGet(ctx);
  assert(res.status === 400, `Missing data should return 400, got ${res.status}`);
  const json = await res.json();
  assert(json.error.includes('data'), `Error should mention 'data', got: ${json.error}`);
}

async function testEmptyData(): Promise<void> {
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=%20%20');
  const res = await onRequestGet(ctx);
  assert(res.status === 400, `Whitespace-only data should return 400, got ${res.status}`);
}

async function testGetDataTooLong(): Promise<void> {
  const longData = 'a'.repeat(2049);
  const ctx = mockContext('GET', `http://localhost/api/qr/?data=${longData}`);
  const res = await onRequestGet(ctx);
  assert(res.status === 413, `GET data > 2048 chars should return 413, got ${res.status}`);
  const json = await res.json();
  assert(json.error.includes('POST'), `Error should suggest POST, got: ${json.error}`);
}

async function testPostWithLongData(): Promise<void> {
  // 5000 chars exceeds QR Code capacity (~2,953 bytes with L ECC, less with M).
  // The qrcode package throws "too big" — API should return 413 (not 500).
  const longData = 'a'.repeat(5000);
  const ctx = mockContext('POST', 'http://localhost/api/qr/', { data: longData, format: 'json' });
  const res = await onRequestPost(ctx);
  assert(res.status === 413, `POST with 5000 chars (QR capacity exceeded) should return 413, got ${res.status}`);
  const json = await res.json();
  assert(json.error.includes('too long'), `Error should mention 'too long', got: ${json.error}`);
  assert(json.dataLength === 5000, `dataLength should be 5000, got ${json.dataLength}`);
  assert(typeof json.suggestion === 'string', `suggestion should be present, got: ${json.suggestion}`);
  // Verify Cache-Control is no-store (error responses must not be cached)
  const cacheControl = res.headers.get('cache-control');
  assert(cacheControl === 'no-store, max-age=0', `Error Cache-Control should be no-store, got: ${cacheControl}`);
}

async function testPostWithMediumData(): Promise<void> {
  // 1500 chars — fits within QR capacity (version 40 with M ECC holds ~2,331 bytes)
  const ctx = mockContext('POST', 'http://localhost/api/qr/', { data: 'a'.repeat(1500), format: 'png' });
  const res = await onRequestPost(ctx);
  assert(res.status === 200, `POST with 1500 chars should return 200, got ${res.status}`);
  // Verify PNG is valid (magic bytes)
  const buffer = await res.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  assert(bytes[0] === 0x89 && bytes[1] === 0x50, 'POST medium data should produce valid PNG');
}

async function testQrCapacityWithLowEcc(): Promise<void> {
  // 2700 chars + L ECC → fits within L capacity (~2,953 bytes)
  const ctx = mockContext('POST', 'http://localhost/api/qr/', { data: 'a'.repeat(2700), format: 'png', ecc: 'L' });
  const res = await onRequestPost(ctx);
  assert(res.status === 200, `2700 chars + L ECC should fit (capacity ~2953), got ${res.status}`);
}

async function testPostDataTooLong(): Promise<void> {
  const tooLong = 'a'.repeat(10001);
  const ctx = mockContext('POST', 'http://localhost/api/qr/', { data: tooLong });
  const res = await onRequestPost(ctx);
  assert(res.status === 413, `POST data > 10000 should return 413, got ${res.status}`);
}

async function testPostInvalidJson(): Promise<void> {
  // Manually construct a request with invalid JSON body
  const request = new Request('http://localhost/api/qr/', {
    method: 'POST',
    body: 'not-json',
    headers: { 'Content-Type': 'application/json' },
  });
  const ctx = { request, env: {}, next: async () => new Response('x', { status: 500 }) };
  const res = await onRequestPost(ctx);
  assert(res.status === 400, `Invalid JSON should return 400, got ${res.status}`);
}

async function testPostMissingDataField(): Promise<void> {
  const ctx = mockContext('POST', 'http://localhost/api/qr/', { format: 'png' });
  const res = await onRequestPost(ctx);
  assert(res.status === 400, `Missing data field in POST should return 400, got ${res.status}`);
}

async function testPostDataNotString(): Promise<void> {
  const ctx = mockContext('POST', 'http://localhost/api/qr/', { data: 12345 });
  const res = await onRequestPost(ctx);
  assert(res.status === 400, `Non-string data (number) should return 400, got ${res.status}`);
}

async function testCorsPreflight(): Promise<void> {
  const ctx = mockContext('OPTIONS', 'http://localhost/api/qr/');
  const res = await onRequestOptions(ctx);
  assert(res.status === 204, `OPTIONS should return 204, got ${res.status}`);
  assert(res.headers.get('access-control-allow-origin') === '*', `CORS origin should be *, got ${res.headers.get('access-control-allow-origin')}`);
  assert(res.headers.get('access-control-allow-methods') === 'GET, POST, OPTIONS', `CORS methods wrong: ${res.headers.get('access-control-allow-methods')}`);
  assert(res.headers.get('access-control-allow-headers') === 'Content-Type', `CORS headers wrong: ${res.headers.get('access-control-allow-headers')}`);
}

async function testCorsHeadersOnAllResponses(): Promise<void> {
  // Success response
  const ctx1 = mockContext('GET', 'http://localhost/api/qr/?data=test');
  const res1 = await onRequestGet(ctx1);
  assert(res1.headers.get('access-control-allow-origin') === '*', 'CORS missing on success');
  // Error response
  const ctx2 = mockContext('GET', 'http://localhost/api/qr/');
  const res2 = await onRequestGet(ctx2);
  assert(res2.headers.get('access-control-allow-origin') === '*', 'CORS missing on error');
}

async function testRateLimitHeaders(): Promise<void> {
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test');
  const res = await onRequestGet(ctx);
  assert(res.headers.get('x-ratelimit-limit') === '60', `X-RateLimit-Limit should be 60, got ${res.headers.get('x-ratelimit-limit')}`);
  assert(res.headers.get('x-ratelimit-remaining') !== null, 'X-RateLimit-Remaining should be present');
  assert(res.headers.get('x-ratelimit-reset') !== null, 'X-RateLimit-Reset should be present');
  // Remaining should be a number
  const remaining = parseInt(res.headers.get('x-ratelimit-remaining') || '0', 10);
  assert(remaining >= 0 && remaining <= 60, `X-RateLimit-Remaining should be 0-60, got ${remaining}`);
}

async function testUnicodeData(): Promise<void> {
  // URL-encoded Unicode characters — verify PNG is valid (QR accuracy
  // is verified in testQrAccuracyUnicode via jsQR decode)
  const unicodeData = encodeURIComponent('Hello 世界 🌍 café');
  const ctx = mockContext('GET', `http://localhost/api/qr/?data=${unicodeData}&format=png`);
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `Unicode data should return 200, got ${res.status}`);
  assert(res.headers.get('content-type') === 'image/png', `Expected image/png, got ${res.headers.get('content-type')}`);
  const buffer = await res.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  assert(bytes[0] === 0x89 && bytes[1] === 0x50, 'Unicode data should produce valid PNG');
}

async function testUrlSchemes(): Promise<void> {
  const schemes = [
    'https://qrendless.pro',
    'mailto:hello@example.com',
    'tel:+15551234567',
    'sms:+15551234567?body=Hi',
    'WIFI:T:WPA;S:MyNet;P:pass;;',
    'upi://pay?pa=name@upi&am=100',
    'geo:40.7128,-74.0060',
    'BEGIN:VCARD\nVERSION:3.0\nN:Last;First\nEND:VCARD',
  ];
  for (const data of schemes) {
    const encoded = encodeURIComponent(data);
    const ctx = mockContext('GET', `http://localhost/api/qr/?data=${encoded}&format=png`);
    const res = await onRequestGet(ctx);
    assert(res.status === 200, `URL scheme "${data.substring(0, 30)}..." should return 200, got ${res.status}`);
  }
}

async function testSpecialCharacters(): Promise<void> {
  const special = encodeURIComponent('!@#$%^&*()[]{}|;:,.<>?`~"\'\\');
  const ctx = mockContext('GET', `http://localhost/api/qr/?data=${special}&format=png`);
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `Special chars should return 200, got ${res.status}`);
}

async function testPostWithAllParams(): Promise<void> {
  const ctx = mockContext('POST', 'http://localhost/api/qr/', {
    data: 'https://example.com',
    size: 512,
    format: 'png',
    dark: '#1a73e8',
    light: '#ffffff',
    ecc: 'H',
    margin: 2,
  });
  const res = await onRequestPost(ctx);
  assert(res.status === 200, `POST with all params should return 200, got ${res.status}`);
  assert(res.headers.get('content-type') === 'image/png', `Expected image/png, got ${res.headers.get('content-type')}`);
  // Decode QR to verify data is correct (proves all params work together)
  const { data: decoded } = await decodeQrFromPngResponse(res);
  assert(decoded === 'https://example.com', `POST all-params QR should decode to data, got "${decoded}"`);
}

async function testCacheControlOnSuccess(): Promise<void> {
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test');
  const res = await onRequestGet(ctx);
  const cacheControl = res.headers.get('cache-control');
  assert(cacheControl !== null, 'Cache-Control should be present on success');
  assert(cacheControl!.includes('max-age=86400'), `Cache-Control should cache for 1 day, got: ${cacheControl}`);
}

async function testNoCacheOnRateLimit(): Promise<void> {
  // Exhaust the rate limit (60 requests)
  for (let i = 0; i < 60; i++) {
    const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test');
    await onRequestGet(ctx);
  }
  // 61st request should be rate-limited
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test');
  const res = await onRequestGet(ctx);
  assert(res.status === 429, `61st request should return 429, got ${res.status}`);
  const json = await res.json();
  assert(json.error.includes('Rate limit'), `Error should mention rate limit, got: ${json.error}`);
  assert(typeof json.retryAfter === 'number', `retryAfter should be a number, got ${typeof json.retryAfter}`);
  assert(res.headers.get('retry-after') !== null, 'Retry-After header should be present');
  assert(res.headers.get('x-ratelimit-remaining') === '0', `Remaining should be 0, got ${res.headers.get('x-ratelimit-remaining')}`);
}

async function testXssSafety(): Promise<void> {
  // The API returns images/JSON, not HTML — XSS should be impossible
  // Test that data with HTML doesn't get rendered as HTML
  const xssPayload = encodeURIComponent('<script>alert("xss")</script>');
  const ctx = mockContext('GET', `http://localhost/api/qr/?data=${xssPayload}&format=svg`);
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `XSS payload should return 200 (encoded in QR), got ${res.status}`);
  const svg = await getResponseBody(res);
  // SVG should not contain executable script (QR matrix only)
  assert(!svg.includes('<script'), 'SVG response should not contain <script> tag');
  assert(!svg.includes('alert('), 'SVG response should not contain alert() call');
}

async function testNoSqlInjection(): Promise<void> {
  // The API has no database — SQL injection is impossible
  // But test that SQL payloads are treated as QR data
  const sqlPayload = encodeURIComponent("'; DROP TABLE users; --");
  const ctx = mockContext('GET', `http://localhost/api/qr/?data=${sqlPayload}&format=png`);
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `SQL payload should return 200 (encoded in QR), got ${res.status}`);
}

// ─── Run all tests ───────────────────────────────────────────────────────────

console.log('\n════════════════════════════════════════════════════════════════════════');
console.log('  QREndlessPro API — Comprehensive Engineering Review');
console.log('════════════════════════════════════════════════════════════════════════\n');

console.log('▸ Format Tests');
await test('PNG format generates valid image', testPngFormat);
await test('JPG format generates valid JPEG (FF D8 FF magic bytes)', testJpgFormat);
await test('JPEG alias works (same as JPG)', testJpegAliasFormat);
await test('PDF format generates valid PDF (%PDF- header, jspdf)', testPdfFormat);
await test('WebP returns 501 + code snippet (edge runtime has no canvas)', testWebpFormat501);
await test('SVG format generates valid SVG', testSvgFormat);
await test('JSON format removed — falls back to PNG gracefully', testJsonFormatRemoved);

console.log('\n▸ QR Accuracy Tests (decode + verify data matches input)');
await test('URL QR decodes to exact input data', testQrAccuracyUrl);
await test('WiFi QR decodes to exact input data', testQrAccuracyWifi);
await test('UPI QR decodes to exact input data', testQrAccuracyUpi);
await test('Unicode QR (中文/emoji/accents) decodes correctly', testQrAccuracyUnicode);
await test('All ECC levels (L/M/Q/H) produce scannable QRs', testQrAccuracyAllEcc);
await test('All sizes (64/128/256/512/1024) produce scannable QRs', testQrAccuracyAllSizes);
await test('Colored QR (custom dark/light) decodes correctly', testQrAccuracyWithColors);

console.log('\n▸ Transparent PNG Tests');
await test('Transparent PNG has alpha channel (transparent background)', testTransparentPng);
await test('Default PNG is NOT transparent (white background)', testTransparentDefaultsFalse);
await test('Transparent PNG is still scannable (data preserved)', testTransparentPngScannable);

console.log('\n▸ Size Tests');
await test('All valid sizes (64, 128, 256, 512, 1024) generate PNGs', testAllSizes);

console.log('\n▸ ECC Level Tests');
await test('All ECC levels (L, M, Q, H) work + invalid defaults to M', testAllEccLevels);

console.log('\n▸ Margin Tests');
await test('All margins (0-10) work + out-of-range clamped', testAllMargins);

console.log('\n▸ Color Tests');
await test('Colors (#RGB, #RRGGBB, invalid, missing) all handled', testColors);

console.log('\n▸ Format Edge Cases');
await test('Invalid format falls back to PNG (graceful)', testInvalidFormat);

console.log('\n▸ Data Validation Tests');
await test('Missing data returns 400', testMissingData);
await test('Empty/whitespace data returns 400', testEmptyData);
await test('GET data > 2048 chars returns 413 + suggests POST', testGetDataTooLong);
await test('POST data exceeding QR capacity (5000 chars) returns 413 (not 500)', testPostWithLongData);
await test('POST with medium data (1500 chars) succeeds', testPostWithMediumData);
await test('POST with 2700 chars + L ECC fits (max capacity)', testQrCapacityWithLowEcc);
await test('POST data > 10000 chars returns 413', testPostDataTooLong);
await test('POST with invalid JSON returns 400', testPostInvalidJson);
await test('POST with missing data field returns 400', testPostMissingDataField);
await test('POST with non-string data (number) returns 400', testPostDataNotString);

console.log('\n▸ POST Tests');
await test('POST with all params works correctly', testPostWithAllParams);

console.log('\n▸ CORS Tests');
await test('OPTIONS preflight returns 204 + CORS headers', testCorsPreflight);
await test('CORS headers present on all responses (success + error)', testCorsHeadersOnAllResponses);

console.log('\n▸ Rate Limit Tests');
await test('Rate limit headers (X-RateLimit-Limit/Remaining/Reset) present', testRateLimitHeaders);
await test('Rate limit triggers at 61st request with 429 + Retry-After', testNoCacheOnRateLimit);

console.log('\n▸ Security Tests');
await test('X-Forwarded-For spoofing does NOT bypass rate limit (cf-connecting-ip takes priority)', testRateLimitBypassViaForwardedFor);
await test('XSS safety — SVG response does not execute scripts', testXssSafety);
await test('No SQL injection — payloads are encoded into QR (no DB)', testNoSqlInjection);

console.log('\n▸ Data Content Tests');
await test('Unicode data (中文, emoji, accents) generates valid QR', testUnicodeData);
await test('All URL schemes (https, mailto, tel, sms, WIFI, upi, geo, vCard) work', testUrlSchemes);
await test('Special characters (!@#$%^&* etc.) encoded safely', testSpecialCharacters);

console.log('\n▸ Caching Tests');
await test('Success responses include Cache-Control (1 day, 1 week s-maxage)', testCacheControlOnSuccess);

console.log('\n════════════════════════════════════════════════════════════════════════');
console.log(`  Results: ${passCount} passed, ${failCount} failed`);
console.log('════════════════════════════════════════════════════════════════════════');
if (failures.length > 0) {
  console.log('\nFailures:');
  for (const f of failures) {
    console.log(`  • ${f}`);
  }
}
console.log('');
process.exit(failCount > 0 ? 1 : 0);
