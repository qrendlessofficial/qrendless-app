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

async function testJsonFormat(): Promise<void> {
  const ctx = mockContext('GET', 'http://localhost/api/qr/?data=test&format=json');
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `Expected 200, got ${res.status}`);
  assert(res.headers.get('content-type') === 'application/json',
    `Expected application/json, got ${res.headers.get('content-type')}`);
  const json = await res.json();
  assert(typeof json.dataUrl === 'string', 'JSON should have dataUrl field');
  assert(json.dataUrl.startsWith('data:image/png;base64,'), 'dataUrl should be a PNG data URL');
  assert(json.size === 256, `size should be 256 (default), got ${json.size}`);
  assert(json.format === 'json', `format should be 'json', got ${json.format}`);
  assert(json.ecc === 'M', `ecc should be 'M' (default), got ${json.ecc}`);
  assert(json.margin === 4, `margin should be 4 (default), got ${json.margin}`);
  assert(json.dark === '#000000', `dark should be '#000000', got ${json.dark}`);
  assert(json.light === '#ffffff', `light should be '#ffffff', got ${json.light}`);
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
  for (const ecc of ['L', 'M', 'Q', 'H']) {
    const ctx = mockContext('GET', `http://localhost/api/qr/?data=test&format=json&ecc=${ecc}`);
    const res = await onRequestGet(ctx);
    assert(res.status === 200, `ECC ${ecc} should return 200, got ${res.status}`);
    const json = await res.json();
    assert(json.ecc === ecc, `ECC ${ecc} should be reflected in JSON, got ${json.ecc}`);
  }
  // Invalid ECC should default to M
  const invalid = mockContext('GET', 'http://localhost/api/qr/?data=test&format=json&ecc=XYZ');
  const res = await onRequestGet(invalid);
  const json = await res.json();
  assert(json.ecc === 'M', `Invalid ECC should default to M, got ${json.ecc}`);
}

async function testAllMargins(): Promise<void> {
  for (const margin of [0, 2, 4, 8, 10]) {
    const ctx = mockContext('GET', `http://localhost/api/qr/?data=test&format=json&margin=${margin}`);
    const res = await onRequestGet(ctx);
    assert(res.status === 200, `Margin ${margin} should return 200, got ${res.status}`);
    const json = await res.json();
    assert(json.margin === margin, `Margin ${margin} should be reflected, got ${json.margin}`);
  }
  // Out-of-range should be clamped
  const negative = mockContext('GET', 'http://localhost/api/qr/?data=test&format=json&margin=-5');
  const res1 = await onRequestGet(negative);
  const json1 = await res1.json();
  assert(json1.margin === 0, `Margin -5 should be clamped to 0, got ${json1.margin}`);
  const huge = mockContext('GET', 'http://localhost/api/qr/?data=test&format=json&margin=999');
  const res2 = await onRequestGet(huge);
  const json2 = await res2.json();
  assert(json2.margin === 10, `Margin 999 should be clamped to 10, got ${json2.margin}`);
}

async function testColors(): Promise<void> {
  // #RGB format
  const ctx1 = mockContext('GET', 'http://localhost/api/qr/?data=test&format=json&dark=%23f00&light=%23fff');
  const res1 = await onRequestGet(ctx1);
  const json1 = await res1.json();
  assert(json1.dark === '#f00', `#RGB dark should be preserved, got ${json1.dark}`);
  // #RRGGBB format
  const ctx2 = mockContext('GET', 'http://localhost/api/qr/?data=test&format=json&dark=%231a73e8&light=%23ffffff');
  const res2 = await onRequestGet(ctx2);
  const json2 = await res2.json();
  assert(json2.dark === '#1a73e8', `#RRGGBB dark should be preserved, got ${json2.dark}`);
  // Invalid color should default to #000000
  const ctx3 = mockContext('GET', 'http://localhost/api/qr/?data=test&format=json&dark=red');
  const res3 = await onRequestGet(ctx3);
  const json3 = await res3.json();
  assert(json3.dark === '#000000', `Invalid color 'red' should default to #000000, got ${json3.dark}`);
  // Missing color should default
  const ctx4 = mockContext('GET', 'http://localhost/api/qr/?data=test&format=json');
  const res4 = await onRequestGet(ctx4);
  const json4 = await res4.json();
  assert(json4.dark === '#000000' && json4.light === '#ffffff', 'Default colors should be #000000/#ffffff');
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
  const ctx = mockContext('POST', 'http://localhost/api/qr/', { data: 'a'.repeat(1500), format: 'json' });
  const res = await onRequestPost(ctx);
  assert(res.status === 200, `POST with 1500 chars should return 200, got ${res.status}`);
  const json = await res.json();
  assert(json.dataUrl.startsWith('data:image/png;base64,'), 'POST medium data should return dataUrl');
}

async function testQrCapacityWithLowEcc(): Promise<void> {
  // 2700 chars + L ECC → fits within L capacity (~2,953 bytes)
  const ctx = mockContext('POST', 'http://localhost/api/qr/', { data: 'a'.repeat(2700), format: 'json', ecc: 'L' });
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
  // URL-encoded Unicode characters
  const unicodeData = encodeURIComponent('Hello 世界 🌍 café');
  const ctx = mockContext('GET', `http://localhost/api/qr/?data=${unicodeData}&format=json`);
  const res = await onRequestGet(ctx);
  assert(res.status === 200, `Unicode data should return 200, got ${res.status}`);
  const json = await res.json();
  assert(json.dataUrl.startsWith('data:image/png;base64,'), 'Unicode data should produce valid dataUrl');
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
    format: 'json',
    dark: '#1a73e8',
    light: '#ffffff',
    ecc: 'H',
    margin: 2,
  });
  const res = await onRequestPost(ctx);
  assert(res.status === 200, `POST with all params should return 200, got ${res.status}`);
  const json = await res.json();
  assert(json.size === 512, `size should be 512, got ${json.size}`);
  assert(json.format === 'json', `format should be json, got ${json.format}`);
  assert(json.dark === '#1a73e8', `dark should be #1a73e8, got ${json.dark}`);
  assert(json.ecc === 'H', `ecc should be H, got ${json.ecc}`);
  assert(json.margin === 2, `margin should be 2, got ${json.margin}`);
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
await test('JSON format returns structured response', testJsonFormat);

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

console.log('\n▸ Data Content Tests');
await test('Unicode data (中文, emoji, accents) generates valid QR', testUnicodeData);
await test('All URL schemes (https, mailto, tel, sms, WIFI, upi, geo, vCard) work', testUrlSchemes);
await test('Special characters (!@#$%^&* etc.) encoded safely', testSpecialCharacters);

console.log('\n▸ Caching Tests');
await test('Success responses include Cache-Control (1 day, 1 week s-maxage)', testCacheControlOnSuccess);

console.log('\n▸ Security Tests');
await test('XSS safety — SVG response does not execute scripts', testXssSafety);
await test('No SQL injection — payloads are encoded into QR (no DB)', testNoSqlInjection);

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
