/**
 * Test-fixture generator for PDF Image Extract (Task 1b).
 * Builds:
 *  A) tmp/extract-images-reused.pdf — 3 pages embedding the SAME image on
 *     every page (forces pdf.js globalImageCache.shouldCache() → commonObjs
 *     delivery → the exact hang path the fix targets) + a tiny 32px icon
 *     (tests skipTiny filter).
 *  B) tmp/extract-images-mixed.pdf — 4 pages: full-page photo page 1 (JPEG),
 *     unique PNG logo page 2, same reused logo pages 3-4.
 * Both images come from public/ so colors and sizes are verifiable.
 */
import { PDFDocument } from 'pdf-lib';
import { readFileSync, writeFileSync } from 'fs';

const ROOT = '/home/z/my-project';
const photoBytes = readFileSync(`${ROOT}/public/og-image.jpg`); // JPEG photo
const logoBytes = readFileSync(`${ROOT}/public/test-doc-clear.png`); // PNG logo

function tinyPng() {
  // 32x32 opaque red PNG built by hand (no deps).
  const W = 32, H = 32;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    for (let x = 0; x < W; x++) {
      const o = y * (1 + W * 3) + 1 + x * 3;
      raw[o] = 0xff; raw[o + 1] = 0x00; raw[o + 2] = 0x00;
    }
  }
  const { deflateSync } = require('zlib');
  const crcTable = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crcB = Buffer.alloc(4); crcB.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, crcB]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

async function buildA() {
  const doc = await PDFDocument.create();
  const logo = await doc.embedPng(logoBytes);
  const icon = await doc.embedPng(tinyPng());
  for (let p = 1; p <= 3; p++) {
    const page = doc.addPage([595, 842]);
    page.drawText(`Page ${p} — same logo below (reused image)`, { x: 60, y: 770, size: 14 });
    page.drawImage(logo, { x: 60, y: 380, width: 475, height: 350 });
    page.drawImage(icon, { x: 60, y: 300, width: 32, height: 32 });
  }
  writeFileSync(`${ROOT}/tmp/extract-images-reused.pdf`, await doc.save());
}

async function buildB() {
  const doc = await PDFDocument.create();
  const photo = await doc.embedJpg(photoBytes);
  const logo = await doc.embedPng(logoBytes);
  // Page 1: photo only
  let page = doc.addPage([595, 842]);
  page.drawText('Page 1 — photo', { x: 60, y: 790, size: 14 });
  page.drawImage(photo, { x: 47, y: 200, width: 500, height: 500 });
  // Page 2: unique logo + tiny icon? (keep unique logo only)
  page = doc.addPage([595, 842]);
  page.drawText('Page 2 — unique logo', { x: 60, y: 770, size: 14 });
  page.drawImage(logo, { x: 100, y: 300, width: 400, height: 400 });
  // Pages 3-4: reuse the SAME logo instance (global-cache trigger)
  for (let p = 3; p <= 4; p++) {
    page = doc.addPage([595, 842]);
    page.drawText(`Page ${p} — reused logo`, { x: 60, y: 770, size: 14 });
    page.drawImage(logo, { x: 100, y: 300, width: 400, height: 400 });
  }
  writeFileSync(`${ROOT}/tmp/extract-images-mixed.pdf`, await doc.save());
}

await buildA();
await buildB();
console.log('fixtures written: tmp/extract-images-reused.pdf, tmp/extract-images-mixed.pdf');
