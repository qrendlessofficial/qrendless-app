/**
 * GET /api/qr — Public QR code image API
 * ─────────────────────────────────────────────────────────────────────────────
 * Cloudflare Pages Function. Documented (and promised) verbatim by the blog
 * article /blog/free-qr-code-api-developers/ — the URL was advertised to
 * developers and search engines but the endpoint never existed (dead link).
 * This function makes the documented API real, matching the docs exactly.
 *
 * Parameters (query string):
 *   data        (required) Text/URL/payload to encode. Max 2000 chars.
 *   format      png (default) | jpg | jpeg | svg | pdf
 *   size        Image size in px: 64–1024 (default 256). Longest-side target;
 *               actual output is the nearest multiple of the module grid.
 *   margin      Quiet zone in modules: 0–10 (default 4).
 *   ecc         Error correction: L | M (default) | Q | H.
 *   transparent true for transparent background (png/svg only; others white).
 *
 * Safety / security:
 *   - Stateless: QR data is NEVER stored or logged (blog promise kept).
 *   - Rate limit: 60 requests/min/IP via D1 counter table api_rate_limits
 *     (created lazily with CREATE TABLE IF NOT EXISTS — completely separate
 *     from qr_share_links; cannot affect the share feature). Fail-open if
 *     D1 is unavailable so the API stays usable.
 *   - Strict input validation (whitelists, clamps, length caps).
 *   - CORS: Access-Control-Allow-Origin: * (read-only public GET API).
 *   - robots.txt already disallows /api/ — no SEO crawl impact.
 *   - No CSP change: images load via <img> (img-src) / direct navigation;
 *     same-origin fetch covered by connect-src 'self'.
 *
 * Implementation notes:
 *   - QR matrix from qrcode/lib/core/qrcode.js (pure JS core only — avoids
 *     pngjs/fs which do not run in Workers).
 *   - PNG: hand-rolled encoder, deflateRawSync from node:zlib (available via
 *     wrangler compatibility_flags: ["nodejs_compat"]).
 *   - JPG: baseline grayscale JPEG encoder (standard Annex K tables).
 *   - PDF: minimal PDF wrapping the grayscale JPEG via /DCTDecode (native).
 */

import { deflateSync } from 'node:zlib';
// Pure QR matrix encoder only (no pngjs/fs side effects)
// @ts-expect-error — deep import into qrcode core, no bundled types
import QRCode from 'qrcode/lib/core/qrcode.js';

interface Env {
  DB?: D1Database;
}

// ─── Limits & constants ──────────────────────────────────────────────────────
const MAX_DATA_CHARS = 2000;
const MIN_SIZE = 64;
const MAX_SIZE = 1024;
const DEFAULT_SIZE = 256;
const DEFAULT_MARGIN = 4;
const RATE_LIMIT_PER_MIN = 60;
const RATE_WINDOW_MS = 60_000;
const JPEG_QUALITY = 100;

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

function jsonError(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
  });
}

function imageResponse(body: Uint8Array | string, contentType: string, extra: Record<string, string> = {}): Response {
  const headers: Record<string, string> = {
    'Content-Type': contentType,
    'Cache-Control': 'public, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
    ...CORS_HEADERS,
    ...extra,
  };
  if (typeof body === 'string') {
    return new Response(body, { headers });
  }
  return new Response(body as unknown as BodyInit, { headers });
}

// ─── D1 rate limiting (fail-open) ────────────────────────────────────────────
async function checkRateLimit(ip: string, env: Env): Promise<{ ok: boolean; err?: string }> {
  if (!env.DB) return { ok: true }; // fail-open: API must stay usable
  const window = Math.floor(Date.now() / RATE_WINDOW_MS);
  try {
    // 10% chance: clean windows older than 2 minutes
    if (Math.random() < 0.1) {
      await env.DB
        .prepare('DELETE FROM api_rate_limits WHERE wkey < ?')
        .bind(window - 2)
        .run();
    }
    // Two plain statements — widest D1/SQLite compatibility (no RETURNING):
    // atomic upsert, then read the counter back.
    await env.DB.prepare(
      `INSERT INTO api_rate_limits (ip, wkey, count) VALUES (?, ?, 1)
       ON CONFLICT (ip, wkey) DO UPDATE SET count = count + 1`,
    )
      .bind(ip, window)
      .run();
    const row = await env.DB.prepare(
      `SELECT count FROM api_rate_limits WHERE ip = ? AND wkey = ?`,
    )
      .bind(ip, window)
      .first<{ count: number }>();
    const count = row?.count ?? 1;
    return { ok: count <= RATE_LIMIT_PER_MIN, count };
  } catch {
    // Table missing OR legacy schema (an earlier deploy created it with a
    // different column name). Counters are ephemeral (60s windows), so a DROP
    // is always safe: recreate with the current schema, then retry.
    try {
      await env.DB.prepare('DROP TABLE IF EXISTS api_rate_limits').run();
      await env.DB
        .prepare(
          `CREATE TABLE IF NOT EXISTS api_rate_limits (
             ip TEXT NOT NULL,
             wkey INTEGER NOT NULL,
             count INTEGER NOT NULL,
             PRIMARY KEY (ip, wkey)
           )`,
        )
        .run();
      await env.DB.prepare(
        `INSERT INTO api_rate_limits (ip, wkey, count) VALUES (?, ?, 1)
         ON CONFLICT (ip, wkey) DO UPDATE SET count = count + 1`,
      )
        .bind(ip, window)
        .run();
      const retry = await env.DB.prepare(
        `SELECT count FROM api_rate_limits WHERE ip = ? AND wkey = ?`,
      )
        .bind(ip, window)
        .first<{ count: number }>();
      return { ok: (retry?.count ?? 1) <= RATE_LIMIT_PER_MIN, count: retry?.count ?? 1 };
    } catch (e2) {
      // Fail-open (API must stay usable); reason surfaces via X-RL-Debug
      return { ok: true, err: (e2 instanceof Error ? e2.message : String(e2)).slice(0, 180) };
    }
  }
}

function clientIp(request: Request): string {
  return (
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0].trim() ||
    'unknown'
  );
}

// ─── QR matrix ───────────────────────────────────────────────────────────────
interface QrModules {
  size: number;
  data: Uint8Array; // 1 = dark module
}

function buildMatrix(data: string, ecc: string): QrModules {
  const qr = (QRCode as unknown as {
    create: (text: string, opts?: { errorCorrectionLevel?: string }) => {
      modules: { size: number; data: Uint8Array };
    };
  }).create(data, { errorCorrectionLevel: ecc });
  return qr.modules;
}

// ─── Renderers ───────────────────────────────────────────────────────────────
function renderPixels(matrix: QrModules, margin: number, size: number, transparent: boolean): {
  width: number;
  height: number;
  rgba: Uint8Array; // RGBA or RGB depending on transparent
} {
  const total = matrix.size + margin * 2;
  const scale = Math.max(1, Math.floor(size / total));
  const width = total * scale;
  const height = total * scale;
  const rgba = new Uint8Array(width * height * (transparent ? 4 : 3));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const mx = Math.floor(x / scale) - margin;
      const my = Math.floor(y / scale) - margin;
      const dark =
        mx >= 0 && my >= 0 && mx < matrix.size && my < matrix.size &&
        matrix.data[my * matrix.size + mx] === 1;
      const i = (y * width + x) * (transparent ? 4 : 3);
      if (transparent) {
        rgba[i] = 0;
        rgba[i + 1] = 0;
        rgba[i + 2] = 0;
        rgba[i + 3] = dark ? 255 : 0;
      } else {
        const v = dark ? 0 : 255;
        rgba[i] = v;
        rgba[i + 1] = v;
        rgba[i + 2] = v;
      }
    }
  }
  return { width, height, rgba };
}

// ─── PNG encoder ─────────────────────────────────────────────────────────────
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function encodePng(width: number, height: number, rgba: Uint8Array, transparent: boolean): Uint8Array {
  const colorType = transparent ? 6 : 2; // RGBA : RGB
  const bpp = transparent ? 4 : 3;
  // filter byte 0 + raw rows
  const raw = new Uint8Array(height * (1 + width * bpp));
  let o = 0;
  for (let y = 0; y < height; y++) {
    raw[o++] = 0; // filter: none
    const rowStart = y * width * bpp;
    raw.set(rgba.subarray(rowStart, rowStart + width * bpp), o);
    o += width * bpp;
  }
  // PNG IDAT uses the zlib wrapper format (RFC 1950: header + deflate + adler32)
  const idat = deflateSync(raw, { level: 6 });

  const ihdr = new Uint8Array(13);
  const iv = new DataView(ihdr.buffer);
  iv.setUint32(0, width);
  iv.setUint32(4, height);
  ihdr[8] = 8; // bit depth
  ihdr[9] = colorType;
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const parts = [
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', new Uint8Array(0)),
  ];
  const totalLen = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  return out;
}

// ─── JPEG encoder (baseline, grayscale) ──────────────────────────────────────
const ZIGZAG = [
  0, 1, 8, 16, 9, 2, 3, 10,
  17, 24, 32, 25, 18, 11, 4, 5,
  12, 19, 26, 33, 40, 48, 41, 34,
  27, 20, 13, 6, 7, 14, 21, 28,
  35, 42, 49, 56, 57, 50, 43, 36,
  29, 22, 15, 23, 30, 37, 44, 51,
  58, 59, 52, 45, 38, 31, 39, 46,
  53, 60, 61, 54, 47, 55, 62, 63,
];

const LUM_QUANT_BASE = [
  16, 11, 10, 16, 24, 40, 51, 61,
  12, 12, 14, 19, 26, 58, 60, 55,
  14, 13, 16, 24, 40, 57, 69, 56,
  14, 17, 22, 29, 51, 87, 80, 62,
  18, 22, 37, 56, 68, 109, 103, 77,
  24, 35, 55, 64, 81, 104, 113, 92,
  49, 64, 78, 87, 103, 121, 120, 101,
  72, 92, 95, 98, 112, 100, 103, 99,
];

// Annex K Table K.3 — luminance DC Huffman
const DC_BITS = [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0];
const DC_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

// Annex K Table K.5 — luminance AC Huffman
const AC_BITS = [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 0x7d];
const AC_VALUES = [
  0x01, 0x02, 0x03, 0x00, 0x04, 0x11, 0x05, 0x12,
  0x21, 0x31, 0x41, 0x06, 0x13, 0x51, 0x61, 0x07,
  0x22, 0x71, 0x14, 0x32, 0x81, 0x91, 0xa1, 0x08,
  0x23, 0x42, 0xb1, 0xc1, 0x15, 0x52, 0xd1, 0xf0,
  0x24, 0x33, 0x62, 0x72, 0x82, 0x09, 0x0a, 0x16,
  0x17, 0x18, 0x19, 0x1a, 0x25, 0x26, 0x27, 0x28,
  0x29, 0x2a, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39,
  0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49,
  0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59,
  0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69,
  0x6a, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79,
  0x7a, 0x83, 0x84, 0x85, 0x86, 0x87, 0x88, 0x89,
  0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98,
  0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7,
  0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6,
  0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3, 0xc4, 0xc5,
  0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4,
  0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda, 0xe1, 0xe2,
  0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea,
  0xf1, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8,
  0xf9, 0xfa,
];

// Huffman table: VALUE -> { code, length }. JPEG canonical codes are built
// from BITS/VALS per spec B.2.2; the lookup MUST be by symbol VALUE (DC size /
// AC (run,size) byte), never by array position — DC/AC VALS are not identity.
function buildHuffman(bits: number[], values: number[]): Map<number, { code: number; length: number }> {
  const table = new Map<number, { code: number; length: number }>();
  let c = 0;
  let k = 0;
  for (let l = 1; l <= 16; l++) {
    for (let i = 0; i < bits[l - 1]; i++) {
      table.set(values[k], { code: c, length: l });
      c++;
      k++;
    }
    c <<= 1;
  }
  return table;
}

function huffCode(
  table: Map<number, { code: number; length: number }>,
  symbol: number,
): { code: number; length: number } {
  const entry = table.get(symbol);
  if (!entry) throw new Error(`Huffman symbol ${symbol} missing from table`);
  return entry;
}

class BitWriter {
  private buf: number[] = [];
  private acc = 0;
  private nbits = 0;

  write(code: number, len: number): void {
    this.acc = (this.acc << len) | (code & ((1 << len) - 1));
    this.nbits += len;
    while (this.nbits >= 8) {
      const b = (this.acc >> (this.nbits - 8)) & 0xff;
      this.buf.push(b);
      if (b === 0xff) this.buf.push(0x00); // byte stuffing
      this.nbits -= 8;
    }
    // keep acc small
    this.acc &= (1 << this.nbits) - 1;
  }

  flushPad(): number[] {
    if (this.nbits > 0) {
      const pad = 8 - this.nbits;
      this.write((1 << pad) - 1, pad); // pad with 1s
    }
    return this.buf;
  }
}

function quantTable(quality: number): number[] {
  const scale = quality < 50 ? 5000 / quality : 200 - quality * 2;
  return LUM_QUANT_BASE.map((b) => Math.min(255, Math.max(1, Math.floor((b * scale + 50) / 100))));
}

function encodeJpegGray(width: number, height: number, rgba: Uint8Array, transparent: boolean): Uint8Array {
  // Grayscale samples: luminance of pixels (transparent -> white)
  const gray = new Uint8Array(width * height);
  const bpp = transparent ? 4 : 3;
  for (let i = 0; i < width * height; i++) {
    if (transparent && rgba[i * 4 + 3] === 0) {
      gray[i] = 255;
    } else {
      const r = rgba[i * bpp];
      const g = rgba[i * bpp + 1];
      const b = rgba[i * bpp + 2];
      gray[i] = (r * 299 + g * 587 + b * 114) / 1000 | 0;
    }
  }

  const qt = quantTable(JPEG_QUALITY);
  const dcHuff = buildHuffman(DC_BITS, DC_VALUES);
  const acHuff = buildHuffman(AC_BITS, AC_VALUES);

  const bw = new BitWriter();
  const blocksX = Math.ceil(width / 8);
  const blocksY = Math.ceil(height / 8);
  let prevDC = 0;
  const block = new Float64Array(64);
  const coef = new Int32Array(64);

  const COS = (() => {
    const c = new Float64Array(64);
    for (let u = 0; u < 8; u++)
      for (let x = 0; x < 8; x++)
        c[u * 8 + x] = Math.cos(((2 * x + 1) * u * Math.PI) / 16) * (u === 0 ? Math.SQRT1_2 : 1);
    return c;
  })();

  for (let by = 0; by < blocksY; by++) {
    for (let bx = 0; bx < blocksX; bx++) {
      // extract block (edge blocks replicate right/bottom edge)
      for (let y = 0; y < 8; y++) {
        const sy = Math.min(by * 8 + y, height - 1);
        for (let x = 0; x < 8; x++) {
          const sx = Math.min(bx * 8 + x, width - 1);
          block[y * 8 + x] = gray[sy * width + sx] - 128;
        }
      }
      // separable DCT-II
      const tmp = new Float64Array(64);
      for (let y = 0; y < 8; y++)
        for (let u = 0; u < 8; u++) {
          let s = 0;
          for (let x = 0; x < 8; x++) s += block[y * 8 + x] * COS[u * 8 + x];
          tmp[u * 8 + y] = s / 2;
        }
      for (let u = 0; u < 8; u++)
        for (let v = 0; v < 8; v++) {
          let s = 0;
          for (let y = 0; y < 8; y++) s += tmp[u * 8 + y] * COS[v * 8 + y];
          const nat = ZIGZAG[v * 8 + u];
          const q = Math.round((s / 2) / qt[nat]);
          // Clamp to ranges the baseline tables can encode:
          // DC category <= 11 (|diff| <= 2047) and AC size <= 10 (|coef| <= 1023).
          coef[nat] = nat === 0 ? Math.max(-1024, Math.min(1016, q)) : Math.max(-1023, Math.min(1023, q));
        }

      // DC
      const dc = coef[0];
      const diff = dc - prevDC;
      prevDC = dc;
      const dcAbs = Math.abs(diff);
      const dsize = dcAbs === 0 ? 0 : Math.floor(Math.log2(dcAbs)) + 1;
      const dcEntry = huffCode(dcHuff, dsize);
      bw.write(dcEntry.code, dcEntry.length);
      if (dsize > 0) {
        // The stored value encodes the DIFFERENTIAL (decoder reconstructs
        // prevDC + ext(value)), not the absolute DC — classic baseline-JPEG bug.
        const v = diff < 0 ? diff + (1 << dsize) - 1 : diff;
        bw.write(v, dsize);
      }

      // AC
      let run = 0;
      for (let i = 1; i < 64; i++) {
        const v = coef[i];
        if (v === 0) {
          run++;
          continue;
        }
        while (run > 15) {
          const zrl = huffCode(acHuff, 0xf0);
          bw.write(zrl.code, zrl.length); // ZRL
          run -= 16;
        }
        const abs = Math.abs(v);
        const size = Math.floor(Math.log2(abs)) + 1;
        const symbol = (run << 4) | size;
        const acEntry = huffCode(acHuff, symbol);
        bw.write(acEntry.code, acEntry.length);
        const val = v < 0 ? v + (1 << size) - 1 : v;
        bw.write(val, size);
        run = 0;
      }
      if (run > 0) {
        const eob = huffCode(acHuff, 0x00);
        bw.write(eob.code, eob.length); // EOB
      }
    }
  }

  const entropy = bw.flushPad();

  // assemble file
  const out: number[] = [];
  const push = (...b: number[]) => out.push(...b);
  const pushArr = (a: number[] | Uint8Array) => out.push(...a);

  push(0xff, 0xd8); // SOI

  // APP0 JFIF
  push(0xff, 0xe0, 0x00, 0x10);
  pushArr([0x4a, 0x46, 0x49, 0x46, 0x00]); // "JFIF\0"
  push(0x01, 0x01, 0x00); // version 1.1, units none
  push(0x00, 0x01, 0x00, 0x01); // aspect
  push(0x00, 0x00); // thumbnail

  // DQT
  push(0xff, 0xdb, 0x00, 0x43, 0x00);
  pushArr(qt);

  // SOF0
  push(0xff, 0xc0, 0x00, 0x0b, 0x08);
  push((height >> 8) & 0xff, height & 0xff, (width >> 8) & 0xff, width & 0xff);
  push(0x01, 0x01, 0x11, 0x00); // 1 comp, id 1, sampling 1x1, quant 0

  // DHT DC
  // DHT segment length = 2 (length bytes) + 1 (Tc/Th) + 16 (BITS) + n values
  push(0xff, 0xc4, 0x00, 19 + DC_VALUES.length, 0x00);
  pushArr(DC_BITS);
  pushArr(DC_VALUES);

  // DHT AC
  push(0xff, 0xc4, 0x00, 19 + AC_VALUES.length, 0x10);
  pushArr(AC_BITS);
  pushArr(AC_VALUES);

  // SOS
  push(0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00);

  pushArr(entropy);
  push(0xff, 0xd9); // EOI

  return new Uint8Array(out);
}

// ─── SVG renderer ────────────────────────────────────────────────────────────
function encodeSvg(matrix: QrModules, margin: number, transparent: boolean): string {
  const total = matrix.size + margin * 2;
  const parts: string[] = [];
  if (!transparent) {
    parts.push(`<rect width="${total}" height="${total}" fill="#ffffff"/>`);
  }
  parts.push(`<path fill="#000000" shape-rendering="crispEdges" d="`);
  for (let y = 0; y < matrix.size; y++) {
    for (let x = 0; x < matrix.size; x++) {
      if (matrix.data[y * matrix.size + x] === 1) {
        parts.push(`M${x + margin} ${y + margin}h1v1h-1z`);
      }
    }
  }
  parts.push(`"/>`);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="${total}" ` +
    `viewBox="0 0 ${total} ${total}" role="img" aria-label="QR code">` +
    parts.join('') +
    `</svg>`
  );
}

// ─── PDF writer (wraps grayscale JPEG via DCTDecode) ─────────────────────────
function encodePdf(width: number, height: number, jpeg: Uint8Array): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  let pos = 0;
  const offs: number[] = [];

  const write = (s: string) => {
    const b = enc.encode(s);
    parts.push(b);
    pos += b.length;
  };
  const writeBytes = (b: Uint8Array) => {
    parts.push(b);
    pos += b.length;
  };
  const emitObj = (num: number, text: string) => {
    offs[num] = pos;
    write(`${num} 0 obj\n${text}\nendobj\n`);
  };
  const emitStream = (num: number, dict: string, bytes: Uint8Array) => {
    offs[num] = pos;
    write(`${num} 0 obj\n${dict}stream\n`);
    writeBytes(bytes);
    write(`\nendstream\nendobj\n`);
  };

  write('%PDF-1.4\n');
  emitObj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  emitObj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  emitObj(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] ` +
      `/Resources << /XObject << /Im0 4 0 R >> >> /Contents 4 0 R >>`,
  );
  const content = `q ${width} 0 0 ${height} 0 0 cm /Im0 Do Q\n`;
  emitStream(4, `<< /Length ${content.length} >>\n`, enc.encode(content));
  emitStream(
    5,
    `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} ` +
      `/ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\n`,
    jpeg,
  );

  const xrefStart = pos;
  let x = 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i++) x += `${String(offs[i]).padStart(10, '0')} 00000 n \n`;
  x += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  write(x);

  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

// ─── Request handler ─────────────────────────────────────────────────────────
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  const data = url.searchParams.get('data');

  if (!data) {
    return jsonError(400, "Missing required parameter: data. Usage: /api/qr/?data=YOUR_TEXT&format=png");
  }
  if (data.length > MAX_DATA_CHARS) {
    return jsonError(400, `Parameter data is too long (max ${MAX_DATA_CHARS} characters).`);
  }

  const format = (url.searchParams.get('format') || 'png').toLowerCase();
  if (!['png', 'jpg', 'jpeg', 'svg', 'pdf'].includes(format)) {
    return jsonError(400, "Invalid format. Allowed: png, jpg, svg, pdf.");
  }

  const sizeRaw = url.searchParams.get('size') || String(DEFAULT_SIZE);
  const size = Number.parseInt(sizeRaw, 10);
  if (!Number.isFinite(size) || String(size) !== sizeRaw || size < MIN_SIZE || size > MAX_SIZE) {
    return jsonError(400, `Invalid size. Allowed: integer between ${MIN_SIZE} and ${MAX_SIZE}.`);
  }

  const marginRaw = url.searchParams.get('margin') || String(DEFAULT_MARGIN);
  const margin = Number.parseInt(marginRaw, 10);
  if (!Number.isFinite(margin) || String(margin) !== marginRaw || margin < 0 || margin > 10) {
    return jsonError(400, "Invalid margin. Allowed: integer between 0 and 10.");
  }

  const ecc = (url.searchParams.get('ecc') || 'M').toUpperCase();
  if (!['L', 'M', 'Q', 'H'].includes(ecc)) {
    return jsonError(400, "Invalid ecc. Allowed: L, M, Q, H.");
  }

  const transparent = url.searchParams.get('transparent') === 'true';

  // Rate limit (fail-open)
  const ip = clientIp(context.request);
  const rl = await checkRateLimit(ip, context.env);
  const dbg: Record<string, string> = rl.err ? { 'X-RL-Debug': rl.err } : {};
  // TEMP DIAGNOSTIC: __rlprobe__ returns the raw counter state as JSON
  if (data.startsWith('__rlprobe__')) {
    return new Response(JSON.stringify({ ip, count: rl.count ?? null, ok: rl.ok, err: rl.err ?? null }), {
      headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
    });
  }
  if (!rl.ok) {
    return new Response(JSON.stringify({ error: 'Rate limit exceeded. Max 60 requests per minute per IP.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Retry-After': '60', ...CORS_HEADERS },
    });
  }

  // Build QR matrix
  let matrix: QrModules;
  try {
    matrix = buildMatrix(data, ecc);
  } catch {
    return jsonError(400, "Data is too long or invalid for a QR code. Try less data or a lower error correction level (ecc=L).");
  }

  const px = renderPixels(matrix, margin, size, transparent && (format === 'png' || format === 'svg'));

  try {
    if (format === 'svg') {
      return imageResponse(encodeSvg(matrix, margin, transparent), 'image/svg+xml; charset=utf-8', dbg);
    }
    if (format === 'png') {
      const png = encodePng(px.width, px.height, px.rgba, transparent);
      return imageResponse(png, 'image/png', dbg);
    }
    if (format === 'jpg' || format === 'jpeg') {
      const jpg = encodeJpegGray(px.width, px.height, px.rgba, false);
      return imageResponse(jpg, 'image/jpeg', dbg);
    }
    // pdf
    const jpg = encodeJpegGray(px.width, px.height, px.rgba, false);
    const pdf = encodePdf(px.width, px.height, jpg);
    return imageResponse(pdf, 'application/pdf', dbg);
  } catch {
    return jsonError(500, 'QR generation failed. Please try again.');
  }
};

export const onRequestOptions: PagesFunction<Env> = async () => {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
};
