/**
 * Single-case debug probe for the QR self-test.
 * Usage: bun tmp-debug/dbg-case.mjs <variant-id> <base-id> e.g. noise-heavy v8Q-30
 * Regenerates the exact case (same seed formula as the harness), then runs
 * the ladder with a trace and prints per-stage timings + the hit.
 */
import bwipjs from 'bwip-js';
import { PNG } from 'pngjs';
import { qrRescueDecode } from '../src/lib/qr-scan-ladder.ts';

const SEED = 1337;
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = mulberry32(SEED);
function gauss(amp) {
  const u = Math.max(rng(), 1e-9);
  const v = rng();
  const n = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  return Math.max(-3, Math.min(3, n)) * amp;
}

const CAPACITY = {
  1: { L: 17, M: 14, Q: 11, H: 7 }, 2: { L: 32, M: 26, Q: 20, H: 14 },
  3: { L: 53, M: 42, Q: 32, H: 24 }, 4: { L: 78, M: 62, Q: 46, H: 34 },
  5: { L: 106, M: 84, Q: 60, H: 44 }, 6: { L: 134, M: 106, Q: 74, H: 58 },
  7: { L: 154, M: 122, Q: 86, H: 64 }, 8: { L: 182, M: 152, Q: 108, H: 84 },
  9: { L: 216, M: 180, Q: 130, H: 104 }, 10: { L: 254, M: 213, Q: 151, H: 122 },
};
const ECS = ['L', 'M', 'Q', 'H'];

async function renderBase(version, ec, i) {
  const cap = CAPACITY[version][ec];
  let stem = `https://qrendless.pro/st/v${version}${ec}-${i}`;
  if (stem.length > cap - 2) stem = `https://qr.st/v${version}${ec}${i}`;
  if (stem.length > cap - 2) stem = `v${version}${ec}${i}`;
  for (let len = cap - 2; len >= 4; len -= 6) {
    const value = stem.length > len ? stem.slice(0, len) : stem + 'x'.repeat(len - stem.length);
    try {
      const buf = await bwipjs.toBuffer({
        bcid: 'qrcode', text: value, eclevel: ec, version,
        scale: 4, paddingwidth: 4, paddingheight: 4,
        barcolor: '#000000', backgroundcolor: '#ffffff',
      });
      return { buf, value };
    } catch { /* shorter */ }
  }
  return null;
}

function toRgba(png) {
  const bpp = png.bpp ?? (Math.round(png.data.length / (png.width * png.height)) || 4);
  if (bpp === 4) return { data: new Uint8ClampedArray(png.data), w: png.width, h: png.height };
  const n = png.width * png.height;
  const out = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    out[i * 4] = png.data[i * bpp];
    out[i * 4 + 1] = png.data[i * bpp + 1];
    out[i * 4 + 2] = png.data[i * bpp + 2];
    out[i * 4 + 3] = bpp === 2 ? png.data[i * 2 + 1] : 255;
  }
  return { data: out, w: png.width, h: png.height };
}
function readPng(buf) {
  return new Promise((resolve, reject) => {
    const png = new PNG();
    png.parse(buf, (err, data) => (err ? reject(err) : resolve(data)));
  });
}

// ── variant ops (subset needed for the failing families) ──
function resizeNearest(src, k) {
  const { data, w, h } = src;
  const nw = Math.max(1, Math.round(w * k));
  const nh = Math.max(1, Math.round(h * k));
  const out = new Uint8ClampedArray(nw * nh * 4);
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      const s = (Math.min(h - 1, Math.floor(y / k)) * w + Math.min(w - 1, Math.floor(x / k))) * 4;
      const d = (y * nw + x) * 4;
      out[d] = data[s]; out[d + 1] = data[s + 1]; out[d + 2] = data[s + 2]; out[d + 3] = data[s + 3];
    }
  }
  return { data: out, w: nw, h: nh };
}
function addNoise(src, amp) {
  const out = new Uint8ClampedArray(src.data);
  for (let i = 0; i < out.length; i += 4) {
    const n = gauss(amp);
    out[i] = out[i] + n; out[i + 1] = out[i + 1] + n; out[i + 2] = out[i + 2] + n;
  }
  return { ...src, data: out };
}
function recolor(src, fg, bg) {
  const { data, w, h } = src;
  const out = new Uint8ClampedArray(w * h * 4);
  for (let i = 0, n = w * h; i < n; i++) {
    const j = i * 4;
    const lum = (0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2]) / 255;
    const t = 1 - lum;
    out[j] = fg[0] * t + bg[0] * (1 - t);
    out[j + 1] = fg[1] * t + bg[1] * (1 - t);
    out[j + 2] = fg[2] * t + bg[2] * (1 - t);
    out[j + 3] = 255;
  }
  return { data: out, w, h };
}
function fillRect(src, x0, y0, rw, rh, color) {
  const { data, w, h } = src;
  for (let y = y0; y < Math.min(h, y0 + rh); y++) {
    for (let x = x0; x < Math.min(w, x0 + rw); x++) {
      const i = (y * w + x) * 4;
      data[i] = color[0]; data[i + 1] = color[1]; data[i + 2] = color[2]; data[i + 3] = 255;
    }
  }
  return src;
}
function dropout(src, base, prob) {
  const { w, h } = src;
  const out = { ...src, data: new Uint8ClampedArray(src.data) };
  const cells = 17 + 4 * base.version + 8;
  const ds = Math.max(2, Math.round(w / cells));
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      if (rng() < prob) {
        const x0 = Math.round((gx * w) / cells);
        const y0 = Math.round((gy * h) / cells);
        fillRect(out, x0, y0, ds, ds, [245, 234, 216]);
      }
    }
  }
  return out;
}
function logoSquare(src, frac, color) {
  const { w, h } = src;
  const size = Math.round(w * frac);
  return fillRect({ ...src, data: new Uint8ClampedArray(src.data) }, Math.round((w - size) / 2), Math.round((h - size) / 2), size, size, color);
}
function logoCircle(src, frac, color) {
  const { data, w, h } = src;
  const out = new Uint8ClampedArray(data);
  const r = (w * frac) / 2, cx = w / 2, cy = h / 2;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) {
        const i = (y * w + x) * 4;
        out[i] = color[0]; out[i + 1] = color[1]; out[i + 2] = color[2]; out[i + 3] = 255;
      }
    }
  }
  return { data: out, w, h };
}
function colorShift(src, dr, dg, db) {
  const out = new Uint8ClampedArray(src.data);
  for (let i = 0; i < out.length; i += 4) {
    out[i] = out[i] + dr; out[i + 1] = out[i + 1] + dg; out[i + 2] = out[i + 2] + db;
  }
  return { ...src, data: out };
}
function heavyCustom(src, base) {
  let out = recolor(src, [124, 45, 18], [245, 234, 216]);
  out = dropout(out, base, 0.06);
  out = logoCircle(out, 0.30, [180, 83, 9]);
  out = colorShift(out, 10, -4, -14);
  return out;
}

const VARIANTS = {
  'noise-heavy': { apply: (s) => addNoise(s, 70) },
  'heavy-custom': { apply: (s, b) => heavyCustom(s, b), filter: (b) => b.ec === 'Q' || b.ec === 'H' },
  'logo-30-square': { apply: (s) => logoSquare(s, 0.3, [29, 78, 216]), filter: (b) => b.ec !== 'L' },
  'logo-30-circle': { apply: (s) => logoCircle(s, 0.3, [124, 45, 18]), filter: (b) => b.ec === 'Q' || b.ec === 'H' },
};

const [variantId, baseId] = process.argv.slice(2);
const m = baseId.match(/^v(\d+)([LMQH])-(\d+)$/);
if (!m || !VARIANTS[variantId]) {
  console.error('usage: bun tmp-debug/dbg-case.mjs <variant> <base>  e.g. noise-heavy v8Q-30');
  process.exit(2);
}
const version = Number(m[1]);
const ec = m[2];
const idx = Number(m[3]);

// Replay the harness case counter to reach the same rng seed.
const FULL_VARIANT_ORDER = ['clean','tiny-64','huge-2000','jpeg-q30','jpeg-q85','noise','noise-heavy','low-contrast','inverted','custom-green-cream','custom-navy-sand','custom-maroon-sky','rot-15','rot-30','rot-90','blur','blur-heavy','scratch','crop-3pct','overexposed','underexposed','logo-20-square','logo-30-square','logo-30-circle','logo-20-white','jpeg-logo-20','heavy-custom','jpeg-rot-15','logo-25-circle','jpeg-noise','transparent'];
function variantsFor(version, ec) {
  return FULL_VARIANT_ORDER.filter((id) => {
    if (id === 'tiny-64') return version <= 3;
    if (id === 'logo-20-square' || id === 'logo-30-square' || id === 'logo-20-white' || id === 'jpeg-logo-20' || id === 'logo-25-circle') return ec !== 'L';
    if (id === 'logo-30-circle' || id === 'heavy-custom') return ec === 'Q' || ec === 'H';
    return true;
  });
}

let totalCases = 0;
outer: for (let v = 1; v <= 10; v++) {
  for (const e of ECS) {
    for (const id of variantsFor(v, e)) {
      if (v === version && e === ec && id === variantId) break outer;
      totalCases++;
    }
  }
}
const seed = SEED + totalCases * 7919 + version;
console.log(`case ${variantId}/${baseId} -> seed ${seed} (cases before: ${totalCases})`);

const rendered = await renderBase(version, ec, idx);
const clean = toRgba(await readPng(rendered.buf));
rng = mulberry32(seed);
const src = VARIANTS[variantId].apply(clean, { version, ec, value: rendered.value, id: baseId });

const trace = [];
const t0 = performance.now();
const hit = await qrRescueDecode(src.data, src.w, src.h, { budgetMs: 1900, trace });
console.log(`size ${src.w}x${src.h} · ladder ${Math.round(performance.now() - t0)} ms · hit: ${hit ? JSON.stringify({ stage: hit.stage, text: hit.text === rendered.value ? 'EXACT' : `MISMATCH(${hit.text.slice(0, 30)})` }) : 'null'}`);
for (const t of trace) console.log(`  ${String(t.ms).padStart(8)} ms  ${t.stage}`);
