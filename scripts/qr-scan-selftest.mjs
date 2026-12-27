/**
 * QR Rescue engine self-test — generates 1000+ QR images across 18 styles
 * (clean, tiny, JPEG artifacts, noise, low-contrast, inverted, rotated,
 * tight-crop, blurred, overexposed, dot-style, rounded, gradient, colored,
 * dark-background, logo overlay, heavy logo, QR-in-busy-photo) and decodes
 * each through the EXACT rescue ladder /qr-scanner/ uses as its last stage
 * (src/lib/qr-rescue-decode.ts → rescueQrDecodeRgba).
 *
 * Ground truth: every image is generated from a known value; a scan counts as
 * a pass only when the decoded text matches exactly.
 *
 * Run: bun scripts/qr-scan-selftest.mjs
 * Report: audit-reports/qr-scan-selftest.json
 */
import QRCode from 'qrcode';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { rescueQrDecodeRgba } from '../src/lib/qr-rescue-decode.ts';

// ─── Payloads (varied lengths → QR versions 2..10) ───────────────────────────
const PAYLOADS = [
  'https://qrendless.pro/qr-selftest/0001',
  'WIFI:T:WPA;S:QREndless-Test;P:super-secret-2026;;',
  'BEGIN:VCARD\nVERSION:3.0\nN:Doe;Jane\nTEL:+1-555-0100\nEMAIL:jane@example.com\nEND:VCARD',
  'A1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6Q7R8S9T0',
  'Order #84721 — 3x Latte, 1x Croissant, 2x Orange Juice, table 12',
  'https://shop.example.com/products/printer-toner-hp-26a-black-original?ref=bulk-qr&utm=scan',
  'p2:EWqT9mZkLpR3vXu7Nc4yAaSd8FgHj2KmQr5TnVx1Bz',
  'The quick brown fox jumps over the lazy dog 0123456789 — QR stress test payload with punctuation!',
];

// ─── Renderer ────────────────────────────────────────────────────────────────

function hex(c) {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}

function renderQr(qr, o) {
  const size = qr.modules.size;
  const scale = o.scale ?? 8;
  const quiet = o.quiet ?? 4;
  const w = (size + quiet * 2) * scale;
  const h = w;
  const data = new Uint8ClampedArray(w * h * 4);
  const bg = hex(o.bg ?? '#ffffff');
  const fg = hex(o.fg ?? '#000000');
  const grad = o.gradient ? [hex(o.gradient[0]), hex(o.gradient[1])] : null;

  data.fill(255);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      data[i] = bg[0];
      data[i + 1] = bg[1];
      data[i + 2] = bg[2];
      data[i + 3] = 255;
    }
  }
  const put = (x, y, rgb) => {
    const i = (y * w + x) * 4;
    data[i] = rgb[0];
    data[i + 1] = rgb[1];
    data[i + 2] = rgb[2];
    data[i + 3] = 255;
  };
  const darkAt = (mx, my) => (mx >= 0 && my >= 0 && mx < size && my < size ? qr.modules.data[my * size + mx] === 1 : false);

  for (let my = 0; my < size; my++) {
    for (let mx = 0; mx < size; mx++) {
      if (!qr.modules.data[my * size + mx]) continue;
      let color = fg;
      if (grad) {
        const t = mx / Math.max(1, size - 1);
        color = [0, 1, 2].map((c) => Math.round(grad[0][c] + (grad[1][c] - grad[0][c]) * t));
      }
      const px0 = (quiet + mx) * scale;
      const py0 = (quiet + my) * scale;
      const cx = px0 + scale / 2;
      const cy = py0 + scale / 2;
      const r = scale / 2;
      for (let py = py0; py < py0 + scale; py++) {
        for (let px = px0; px < px0 + scale; px++) {
          let inside = true;
          if (o.shape === 'dot') {
            const dx = px + 0.5 - cx;
            const dy = py + 0.5 - cy;
            inside = dx * dx + dy * dy <= (r * 0.78) ** 2;
          } else if (o.shape === 'rounded') {
            const rad = r * 0.55;
            const lx = Math.abs(px + 0.5 - cx);
            const ly = Math.abs(py + 0.5 - cy);
            const qx = lx - (r - rad);
            const qy = ly - (r - rad);
            inside = !(qx > 0 && qy > 0 && qx * qx + qy * qy > rad * rad);
          }
          if (inside) put(px, py, color);
        }
      }
    }
  }
  if (o.logoRadius) {
    const lr = Math.round(w * o.logoRadius);
    const lcx = w >> 1;
    const lcy = w >> 1;
    const lc = hex(o.logoColor ?? '#1e3a8a');
    const rr = o.logoRing ? Math.round(lr * 1.18) : lr;
    for (let y = Math.max(0, lcy - rr); y < Math.min(h, lcy + rr); y++) {
      for (let x = Math.max(0, lcx - rr); x < Math.min(w, lcx + rr); x++) {
        const dx = x - lcx;
        const dy = y - lcy;
        if (dx * dx + dy * dy <= rr * rr) put(x, y, [255, 255, 255]);
      }
    }
    for (let y = Math.max(0, lcy - lr); y < Math.min(h, lcy + lr); y++) {
      for (let x = Math.max(0, lcx - lr); x < Math.min(w, lcx + lr); x++) {
        const dx = x - lcx;
        const dy = y - lcy;
        if (dx * dx + dy * dy <= lr * lr) put(x, y, lc);
      }
    }
  }
  if (o.noise) {
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() * 2 - 1) * o.noise;
      data[i] += n;
      data[i + 1] += n;
      data[i + 2] += n;
    }
  }
  if (o.exposure) {
    for (let i = 0; i < data.length; i += 4) {
      data[i] = Math.min(255, data[i] + o.exposure);
      data[i + 1] = Math.min(255, data[i + 1] + o.exposure);
      data[i + 2] = Math.min(255, data[i + 2] + o.exposure);
    }
  }
  if (o.blur) {
    const src = data.slice();
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        for (let c = 0; c < 3; c++) {
          let s = 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += src[((y + dy) * w + (x + dx)) * 4 + c];
          data[(y * w + x) * 4 + c] = Math.round(s / 9);
        }
      }
    }
  }
  return { data, w, h };
}

function rot90RGBA(img) {
  const { data, w, h } = img;
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (y * w + x) * 4;
      const di = (x * h + (h - 1 - y)) * 4;
      out[di] = data[si];
      out[di + 1] = data[si + 1];
      out[di + 2] = data[si + 2];
      out[di + 3] = data[si + 3];
    }
  }
  return { data: out, w: h, h: w };
}

function busyPhoto(img, seed) {
  // 900px canvas, noisy gray-brown background blobs, QR pasted at 30% size.
  const W = 900;
  const canvas = new Uint8ClampedArray(W * W * 4);
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const v = 90 + ((x * 7 + y * 13 + seed * 31) % 90);
      canvas[i] = v;
      canvas[i + 1] = v * 0.92;
      canvas[i + 2] = v * 0.8;
      canvas[i + 3] = 255;
    }
  }
  const qw = Math.round(W * 0.32);
  const x0 = 60 + (seed * 137) % 180;
  const y0 = 80 + (seed * 211) % 200;
  // nearest-neighbor scale QR into the canvas
  for (let y = 0; y < qw; y++) {
    for (let x = 0; x < qw; x++) {
      const sx = Math.min(img.w - 1, Math.round((x / qw) * img.w));
      const sy = Math.min(img.h - 1, Math.round((y / qw) * img.h));
      const si = (sy * img.w + sx) * 4;
      const di = ((y0 + y) * W + (x0 + x)) * 4;
      canvas[di] = img.data[si];
      canvas[di + 1] = img.data[si + 1];
      canvas[di + 2] = img.data[si + 2];
      canvas[di + 3] = 255;
    }
  }
  return { data: canvas, w: W, h: W };
}

// ─── Test matrix ─────────────────────────────────────────────────────────────

const EC_LEVELS = ['L', 'M', 'Q', 'H'];
// 16 base styles × 2 scales + logo variants (EC-gated) + busy-photo.
const STYLE_GROUPS = [
  { name: 'clean', style: {}, scales: [8, 4] },
  { name: 'small-modules', style: {}, scales: [2, 3] },
  { name: 'jpeg-artifacts', style: { jpeg: 22 }, scales: [8, 5] },
  { name: 'noise', style: { noise: 42 }, scales: [8, 5] },
  { name: 'low-contrast', style: { fg: '#b8b8b8' }, scales: [8, 5] },
  { name: 'inverted', style: { fg: '#ffffff', bg: '#000000' }, scales: [8, 5] },
  { name: 'blurred', style: { blur: 1 }, scales: [8, 5] },
  { name: 'overexposed', style: { exposure: 60 }, scales: [8, 5] },
  { name: 'dot-style', style: { shape: 'dot' }, scales: [8, 5] },
  { name: 'rounded-modules', style: { shape: 'rounded' }, scales: [8, 5] },
  { name: 'gradient-color', style: { gradient: ['#111827', '#0d9488'] }, scales: [8, 5] },
  { name: 'colored-fg', style: { fg: '#0f766e' }, scales: [8, 5] },
  { name: 'dark-bg', style: { fg: '#f9fafb', bg: '#111827' }, scales: [8, 5] },
  { name: 'tight-crop', style: { quiet: 0 }, scales: [8, 5] },
  { name: 'jpeg+noise', style: { jpeg: 30, noise: 30 }, scales: [8, 5] },
  { name: 'rotated-90', style: { rot90: true }, scales: [8, 5] },
  // Logo styles use REAL-WORLD generator physics: white ring around the logo
  // (like QRCode Monkey / Canva) + error correction sized for the damage.
  // A solid center circle beyond ~30% of the symbol area is beyond the
  // Reed-Solomon limit of EVERY scanner — tested by control experiment.
  { name: 'logo-overlay', style: { logoRadius: 0.12, logoRing: true }, scales: [8, 5], ecOnly: ['Q', 'H'] },
  { name: 'logo-heavy', style: { logoRadius: 0.18, logoRing: true, logoColor: '#7c2d12' }, scales: [8, 5], ecOnly: ['H'] },
  { name: 'busy-photo', style: { busy: true }, scales: [8] },
];

async function decodeWithEngine(img) {
  return rescueQrDecodeRgba(img.data, img.w, img.h, { multi: false });
}

async function main() {
  const results = [];
  let pass = 0;
  let fail = 0;
  let total = 0;
  let totalMs = 0;

  for (const group of STYLE_GROUPS) {
    for (const ec of EC_LEVELS) {
      if (group.ecOnly && !group.ecOnly.includes(ec)) continue;
      for (let p = 0; p < PAYLOADS.length; p++) {
        const text = PAYLOADS[p];
        const qr = QRCode.create(text, { errorCorrectionLevel: ec });
        for (const scale of group.scales) {
          let img = renderQr(qr, { ...group.style, scale });
          if (group.style.jpeg) {
            const jbuf = jpeg.encode({ data: img.data, width: img.w, height: img.h }, group.style.jpeg);
            const dec = jpeg.decode(jbuf.data, { useTArray: true, formatAsRGBA: true });
            img = { data: new Uint8ClampedArray(dec.data), w: dec.width, h: dec.height };
          }
          if (group.style.rot90) img = rot90RGBA(img);
          if (group.style.busy) img = busyPhoto(img, p + scale);
          const t0 = Date.now();
          const hits = await decodeWithEngine(img);
          const ms = Date.now() - t0;
          totalMs += ms;
          total++;
          const ok = hits.some((h) => h.text === text);
          if (ok) pass++;
          else fail++;
          results.push({
            style: group.name,
            ec,
            scale,
            payload: p,
            ok,
            ms,
            found: ok ? [] : hits.slice(0, 3).map((h) => `${h.format}:${h.text.slice(0, 40)}@${h.pass}`),
          });
        }
      }
    }
  }

  const byStyle = {};
  for (const r of results) {
    byStyle[r.style] ??= { pass: 0, total: 0 };
    byStyle[r.style].total++;
    if (r.ok) byStyle[r.style].pass++;
  }

  const report = {
    generatedAt: new Date().toISOString(),
    total,
    pass,
    fail,
    passRate: `${((pass / total) * 100).toFixed(1)}%`,
    avgMs: Math.round(totalMs / total),
    byStyle,
    failures: results.filter((r) => !r.ok).slice(0, 60),
  };
  mkdirSync('audit-reports', { recursive: true });
  writeFileSync('audit-reports/qr-scan-selftest.json', JSON.stringify(report, null, 2));
  console.log(`TOTAL ${total}  PASS ${pass}  FAIL ${fail}  RATE ${report.passRate}  AVG ${report.avgMs}ms`);
  for (const [k, v] of Object.entries(byStyle)) {
    console.log(`  ${k.padEnd(20)} ${v.pass}/${v.total}`);
  }
}

await main();
