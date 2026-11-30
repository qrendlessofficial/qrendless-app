/**
 * Bulk Scan engine self-test — generates 1000+ barcode images across 12
 * symbologies and 13 quality/damage variants (clean, tiny, JPEG artifacts,
 * noise, low-contrast, inverted, sideways, tight-cropped, scratched, blurred,
 * overexposed), then decodes each through the EXACT rescue ladder the
 * /bulk-barcode/ Scan mode uses (src/app/bulk-barcode/scan-engine.ts).
 *
 * Ground truth: every image is generated from a known value; a scan counts as
 * a pass only when the decoded text matches exactly.
 *
 * Run: bun scripts/bulk-scan-selftest.mjs
 * Report: audit-reports/bulk-scan-selftest.json
 */
import bwipjs from 'bwip-js';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { rescueDecodeRgba } from '../src/app/bulk-barcode/scan-engine.ts';

// ─── Value generation (valid check digits computed, not hardcoded) ──────────

function gs1Check(data, firstWeight) {
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    sum += (i % 2 === 0 ? firstWeight : firstWeight === 3 ? 1 : 3) * +data[i];
  }
  return (10 - (sum % 10)) % 10;
}

const NUM = (i, n) => String(i).padStart(n, '0');

const FORMATS = [
  {
    id: 'code128', bcid: 'code128', label: 'Code 128',
    value: (i) => `QRE-${NUM(i, 6)}-ENDLESS`,
  },
  {
    id: 'code39', bcid: 'code39', label: 'Code 39',
    value: (i) => `QRENDLESS${NUM(i, 4)}`,
  },
  {
    id: 'code93', bcid: 'code93', label: 'Code 93',
    value: (i) => `QRE-${NUM(i, 5)}`,
  },
  {
    id: 'codabar', bcid: 'rationalizedCodabar', label: 'Codabar',
    value: (i) => `A${NUM(i, 8)}B`,
  },
  {
    id: 'itf14', bcid: 'itf14', label: 'ITF-14',
    value: (i) => {
      const d = `00${NUM(i, 3)}1234567${NUM(i % 10, 1)}`; // 13 data digits
      return d + gs1Check(d, 3);
    },
  },
  {
    id: 'ean13', bcid: 'ean13', label: 'EAN-13',
    value: (i) => {
      const d = `40063${NUM(i, 7)}`; // 12 data digits
      return d + gs1Check(d, 1);
    },
  },
  {
    id: 'ean8', bcid: 'ean8', label: 'EAN-8',
    value: (i) => {
      const d = `12345${NUM(i, 2)}`; // 7 data digits
      return d + gs1Check(d, 3);
    },
  },
  {
    id: 'upca', bcid: 'upca', label: 'UPC-A',
    value: (i) => {
      const d = `03600${NUM(i, 6)}`; // 11 data digits
      return d + gs1Check(d, 3);
    },
  },
  {
    id: 'upce', bcid: 'upce', label: 'UPC-E',
    value: (i) => '01234565', // canonical valid UPC-E (digits are number-system constrained)
  },
  {
    id: 'qrcode', bcid: 'qrcode', label: 'QR Code',
    value: (i) => `https://qrendless.pro/bulk-scan-test/${i}`,
  },
  {
    id: 'datamatrix', bcid: 'datamatrix', label: 'Data Matrix',
    value: (i) => `DM-BULK-${NUM(i, 8)}`,
  },
  {
    id: 'pdf417', bcid: 'pdf417', label: 'PDF417',
    value: (i) => `PDF417 bulk scan ticket ${i} qrendless.pro`,
  },
  {
    id: 'azteccode', bcid: 'azteccode', label: 'Aztec',
    value: (i) => `AZTEC-BULK-${NUM(i, 8)}`,
  },
];

// ─── Pixel transforms (same ops the engine expects in the wild) ─────────────

function toRgba(png) {
  const bpp = png.bpp ?? (Math.round(png.data.length / (png.width * png.height)) || 4);
  if (bpp === 4) return { data: new Uint8ClampedArray(png.data), w: png.width, h: png.height };
  const n = png.width * png.height;
  const out = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    out[i * 4] = png.data[i * png.bpp];
    out[i * 4 + 1] = png.data[i * png.bpp + 1];
    out[i * 4 + 2] = png.data[i * png.bpp + 2];
    out[i * 4 + 3] = png.bpp === 2 ? png.data[i * 2 + 1] : 255;
  }
  return { data: out, w: png.width, h: png.height };
}

/** Async pngjs parse — handles bwip-js PNG chunks the sync reader chokes on. */
function readPng(buf) {
  return new Promise((resolve, reject) => {
    const png = new PNG();
    png.parse(buf, (err, data) => (err ? reject(err) : resolve(data)));
  });
}

function rot90(src, dir) {
  const { data, w, h } = src;
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const s = (y * w + x) * 4;
      const d = dir === 1 ? (x * h + (h - 1 - y)) * 4 : ((w - 1 - x) * h + y) * 4;
      out[d] = data[s];
      out[d + 1] = data[s + 1];
      out[d + 2] = data[s + 2];
      out[d + 3] = data[s + 3];
    }
  }
  return { data: out, w: h, h: w };
}

function resizeNearest(src, k) {
  const { data, w, h } = src;
  const nw = Math.max(1, Math.round(w * k));
  const nh = Math.max(1, Math.round(h * k));
  const out = new Uint8ClampedArray(nw * nh * 4);
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      const s = (Math.min(h - 1, Math.floor(y / k)) * w + Math.min(w - 1, Math.floor(x / k))) * 4;
      const d = (y * nw + x) * 4;
      out[d] = data[s];
      out[d + 1] = data[s + 1];
      out[d + 2] = data[s + 2];
      out[d + 3] = data[s + 3];
    }
  }
  return { data: out, w: nw, h: nh };
}

function cropBorder(src, px) {
  const { data, w, h } = src;
  const nw = w - px * 2;
  const nh = h - px * 2;
  const out = new Uint8ClampedArray(nw * nh * 4);
  for (let y = 0; y < nh; y++) {
    out.set(data.subarray(((y + px) * w + px) * 4, ((y + px) * w + px + nw) * 4), y * nw * 4);
  }
  return { data: out, w: nw, h: nh };
}

function mapPixels(src, fn) {
  const out = new Uint8ClampedArray(src.data);
  for (let i = 0; i < out.length; i += 4) {
    out[i] = fn(out[i]);
    out[i + 1] = fn(out[i + 1]);
    out[i + 2] = fn(out[i + 2]);
  }
  return { ...src, data: out };
}

function addNoise(src, amp) {
  const out = new Uint8ClampedArray(src.data);
  for (let i = 0; i < out.length; i += 4) {
    const n = (Math.random() * 2 - 1) * amp;
    out[i] = out[i] + n;
    out[i + 1] = out[i + 1] + n;
    out[i + 2] = out[i + 2] + n;
  }
  return { ...src, data: out };
}

function blur3(src) {
  const { data, w, h } = src;
  const out = new Uint8ClampedArray(data);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      for (let c = 0; c < 3; c++) {
        let s = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += data[((y + dy) * w + x + dx) * 4 + c];
        out[(y * w + x) * 4 + c] = s / 9;
      }
    }
  }
  return { ...src, data: out };
}

function scratch(src) {
  const { data, w, h } = src;
  const out = new Uint8ClampedArray(data);
  const y1 = Math.floor(h * 0.35);
  const y2 = Math.floor(h * 0.62);
  const xv = Math.floor(w * 0.7);
  for (let x = 0; x < w; x++) {
    for (let t = 0; t < 3; t++) {
      for (const yy of [y1 + t, y2 + t]) {
        const i = (yy * w + x) * 4;
        out[i] = out[i + 1] = out[i + 2] = 250;
      }
    }
  }
  for (let y = Math.floor(h * 0.2); y < Math.floor(h * 0.85); y++) {
    const i = (y * w + xv) * 4;
    out[i] = out[i + 1] = out[i + 2] = 250;
  }
  return { ...src, data: out };
}

function jpegRoundtrip(src, quality) {
  const enc = jpeg.encode({ data: Buffer.from(src.data), width: src.w, height: src.h }, quality);
  const dec = jpeg.decode(enc.data, { useTArray: true, formatAsRGBA: true });
  return { data: new Uint8ClampedArray(dec.data), w: dec.width, h: dec.height };
}

const VARIANTS = [
  { id: 'clean', note: 'studio-clean render', apply: (s) => s },
  { id: 'tiny', note: '50% downscale (small label)', apply: (s) => resizeNearest(s, 0.5) },
  { id: 'jpeg-q15', note: 'heavy JPEG artifacts', apply: (s) => jpegRoundtrip(s, 15) },
  { id: 'jpeg-q40', note: 'moderate JPEG artifacts', apply: (s) => jpegRoundtrip(s, 40) },
  { id: 'noise', note: 'sensor noise ±45', apply: (s) => addNoise(s, 45) },
  { id: 'low-contrast', note: 'washed-out label', apply: (s) => mapPixels(s, (v) => 128 + (v - 128) * 0.45) },
  { id: 'inverted', note: 'white-on-black', apply: (s) => mapPixels(s, (v) => 255 - v) },
  { id: 'rot90', note: 'sideways photo', apply: (s) => rot90(s, 1) },
  { id: 'rot270', note: 'sideways the other way', apply: (s) => rot90(s, -1) },
  { id: 'tight-crop', note: 'quiet zone destroyed', apply: (s) => cropBorder(s, Math.max(2, Math.round(Math.min(s.w, s.h) * 0.05))) },
  { id: 'scratched', note: 'scratched / damaged bars', apply: (s) => scratch(s) },
  { id: 'blur', note: 'out-of-focus blur', apply: (s) => blur3(s) },
  { id: 'overexposed', note: 'overexposed photo', apply: (s) => mapPixels(s, (v) => v + 55) },
];

// ─── Baseline: one plain ZXing attempt (what a naive engine would score) ────

async function baselineDecode(src) {
  const zx = await import('@zxing/library');
  const n = src.w * src.h;
  const gray = new Uint8ClampedArray(n);
  const d = src.data;
  for (let i = 0, j = 0; i < d.length; i += 4, j++) {
    gray[j] = (306 * d[i] + 601 * d[i + 1] + 117 * d[i + 2] + 0x200) >> 10;
  }
  try {
    const lum = new zx.RGBLuminanceSource(gray, src.w, src.h);
    const res = new zx.MultiFormatReader().decode(new zx.BinaryBitmap(new zx.HybridBinarizer(lum)), new Map());
    return res.getText();
  } catch {
    return null;
  }
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const VALUES_PER_FORMAT = 8;
  const corpus = [];
  let generated = 0;
  let dropped = 0;

  console.log('Generating corpus…');
  for (const f of FORMATS) {
    for (let i = 0; i < VALUES_PER_FORMAT; i++) {
      const value = f.value(i);
      const is2D = f.bcid === 'qrcode' || f.bcid === 'datamatrix' || f.bcid === 'azteccode';
      let png;
      try {
        png = await bwipjs.toBuffer({
          bcid: f.bcid,
          text: value,
          scale: is2D ? 6 : 3,
          ...(is2D
            ? { paddingwidth: 4, paddingheight: 4 }
            : { height: 10, includetext: true, paddingwidth: 4, paddingheight: 2 }),
          barcolor: '#000000',
          backgroundcolor: '#ffffff',
        });
      } catch {
        dropped++;
        continue;
      }
      const base = toRgba(await readPng(png));
      for (const v of VARIANTS) {
        corpus.push({ format: f.id, label: f.label, variant: v.id, note: v.note, value, src: v.apply(base) });
        generated++;
      }
    }
  }
  console.log(`Corpus ready: ${generated} images across ${FORMATS.length} formats x ${VARIANTS.length} variants (${dropped} invalid combos dropped)`);

  const report = {
    generatedAt: new Date().toISOString(),
    total: generated,
    formats: FORMATS.length,
    variants: VARIANTS.length,
    byFormat: {},
    byVariant: {},
    baseline: { pass: 0 },
    engine: { pass: 0, fail: 0, avgMs: 0 },
    failures: [],
    log: [],
  };

  let enginePass = 0;
  let engineFail = 0;
  let baselinePass = 0;
  let totalMs = 0;
  let done = 0;

  for (const item of corpus) {
    const t0 = performance.now();
    let hits = [];
    try {
      hits = await rescueDecodeRgba(item.src.data, item.src.w, item.src.h, false);
    } catch (e) {
      report.log.push(`ENGINE ERROR ${item.format}/${item.variant}: ${e.message}`);
    }
    const ms = performance.now() - t0;
    totalMs += ms;
    const ok = hits.some((h) => h.text === item.value);
    if (ok) enginePass++;
    else {
      engineFail++;
      if (report.failures.length < 300) {
        report.failures.push({ format: item.format, variant: item.variant, value: item.value, found: hits.map((h) => `${h.format}:${h.text}`) });
      }
    }
    const bl = await baselineDecode(item.src);
    if (bl === item.value) baselinePass++;

    (report.byFormat[item.format] ??= { pass: 0, total: 0 });
    report.byFormat[item.format].total++;
    if (ok) report.byFormat[item.format].pass++;
    (report.byVariant[item.variant] ??= { pass: 0, total: 0, note: item.note });
    report.byVariant[item.variant].total++;
    if (ok) report.byVariant[item.variant].pass++;

    done++;
    if (done % 100 === 0) {
      console.log(`  … ${done}/${generated} decoded — engine ${enginePass} ok, ${engineFail} fail`);
    }
  }

  report.engine.pass = enginePass;
  report.engine.fail = engineFail;
  report.engine.avgMs = Math.round(totalMs / generated);
  report.baseline.pass = baselinePass;
  report.baseline.pct = Math.round((baselinePass / generated) * 1000) / 10;
  report.engine.pct = Math.round((enginePass / generated) * 1000) / 10;

  mkdirSync('audit-reports', { recursive: true });
  writeFileSync('audit-reports/bulk-scan-selftest.json', JSON.stringify(report, null, 2));

  console.log('\n══════════════ SELF-TEST RESULT ══════════════');
  console.log(`Images: ${generated} · Formats: ${FORMATS.length} · Variants: ${VARIANTS.length}`);
  console.log(`Rescue engine: ${enginePass}/${generated} = ${report.engine.pct}%  (avg ${report.engine.avgMs} ms/image)`);
  console.log(`Plain single-attempt baseline: ${baselinePass}/${generated} = ${report.baseline.pct}%`);
  console.log('\nPer variant:');
  for (const [k, v] of Object.entries(report.byVariant)) {
    console.log(`  ${k.padEnd(14)} ${String(v.pass).padStart(4)}/${v.total}  (${Math.round((v.pass / v.total) * 100)}%)  ${v.note}`);
  }
  console.log('\nPer format:');
  for (const [k, v] of Object.entries(report.byFormat)) {
    console.log(`  ${k.padEnd(12)} ${String(v.pass).padStart(4)}/${v.total}  (${Math.round((v.pass / v.total) * 100)}%)`);
  }
  const exitOk = report.engine.pct >= 95;
  console.log(`\n${exitOk ? 'PASS — approved (>=95%)' : 'BELOW 95% — review failures list'}`);
  process.exit(exitOk ? 0 : 1);
}

main().catch((e) => {
  console.error('Self-test crashed:', e);
  process.exit(2);
});
