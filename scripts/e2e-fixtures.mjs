// E2E fixtures for the /pdf-edit real-browser verification gate.
// Generates multi-paragraph PDF fixtures (pdf-lib, Helvetica 11pt) and a solid
// PNG image via a hand-rolled encoder. Output: /tmp/e2e-*.pdf, /tmp/e2e-image.png
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

// ─── Minimal solid-color PNG encoder ────────────────────────────────────────
function crc32(buf) {
  let c;
  const table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (const byte of buf) crc = table[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function makePng(w, h, [r, g, b]) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    const off = y * (w * 3 + 1);
    raw[off] = 0;
    for (let x = 0; x < w; x++) {
      raw[off + 1 + x * 3] = r;
      raw[off + 2 + x * 3] = g;
      raw[off + 3 + x * 3] = b;
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ─── Text fixtures (deliberate glue-sensitive phrases) ──────────────────────
const P1 = [
  'The quick brown cursor jumped over the lazy dog while an object drifted',
  'slowly across the harbor of the sleeping town and the editors who watch it',
  'place and adjust every glyph with a patience that borders on devotion to',
  'the small mechanics of the page and the rhythm underneath the paragraphs.',
  'A document engine must wrap the cursor around every obstacle it meets and',
  'highlight the words that matter without ever fusing two neighbors into',
  'one glued string; the solver keeps the columns clean and the gaps true.',
  'Line by line the story flows across the pages and the reader never sees',
  'the machinery behind the wrap; the page simply breathes with the text.',
  'Typography is the craft of endowing human language with a durable visual',
  'form, and thereby with an independent existence across time and tools.',
  'The editor trusts the pipeline: what the screen shows is what the file keeps.',
];
const P2 = [
  'Every paragraph begins with a single careful idea and grows into a block',
  'that can wrap, split, pull back and reflow without losing a single space',
  'between the words that the author wrote on the quiet afternoon they spent',
  'composing the outline of the season and the argument beneath its surface.',
  'When an image lands beside the text the columns bend around it politely,',
  'keeping a reading width that never squeezes below the promised minimum,',
  'and every block below shifts downward by the true measured height plus',
  'the guaranteed clearance so no two lines ever share the same baseline.',
  'The continuation wakes at the top of the next page exactly where the',
  'reader expects the sentence to continue its journey across the sheet.',
];
const P3 = [
  'Deleting a middle of the story must fold the pages upward like a spring,',
  'each continuation climbing onto the page above it until the empty sheet',
  'at the end of the document quietly disappears from the thumbnail rail.',
  'The cascade walks the whole chain: page four feeds page three, page three',
  'feeds page two, and page two absorbs everything it can hold before the',
  'cleanup sweep retires the last machine-created page with dignity intact.',
  'Fonts shrink and grow without tearing the layout: a smaller paragraph',
  'invites its neighbors to climb closer, and a larger one pushes them down',
  'with the same deterministic arithmetic that the export will reproduce.',
  'Nothing in this contract is accidental; each clause was tested in a real',
  'browser against a real file with real pixels and a real exported binary.',
];

function textPage(doc, font, lines, size = 11, leading = 16.4, x = 54, yStart = 730) {
  const page = doc.addPage([612, 792]);
  let y = yStart;
  for (const ln of lines) {
    page.drawText(ln, { x, y, size, font, color: rgb(0.07, 0.09, 0.11) });
    y -= leading;
  }
  return page;
}

async function main() {
  const helv = await PDFDocument.create();
  helv.registerFontkit((await import('@pdf-lib/fontkit')).default);
  const f = await helv.embedFont(StandardFonts.Helvetica);
  // 1-pager: 3 paragraphs separated by blank half-lines
  const lines1 = [
    ...P1, '', ...P2.map((l) => l), '', ...P3,
  ];
  textPage(helv, f, lines1);
  writeFileSync('/tmp/e2e-fixture-multi.pdf', await helv.save());

  // 2-pager (15pt / 22 leading — a 5,000-char paste on page 1 must reach 4+ pages)
  const two = await PDFDocument.create();
  const f2 = await two.embedFont(StandardFonts.Helvetica);
  textPage(two, f2, [...P1, '', ...P2], 15, 22);
  textPage(two, f2, [...P3, '', ...P1.slice(0, 8)], 15, 22);
  writeFileSync('/tmp/e2e-fixture-2page.pdf', await two.save());

  // 5-pager
  const five = await PDFDocument.create();
  const f5 = await five.embedFont(StandardFonts.Helvetica);
  textPage(five, f5, [...P1, '', ...P2]);
  textPage(five, f5, [...P3, '', ...P1]);
  textPage(five, f5, [...P2, '', ...P3]);
  textPage(five, f5, [...P1.reverse(), '', ...P2]);
  textPage(five, f5, [...P3.reverse(), '', ...P1]);
  writeFileSync('/tmp/e2e-fixture-5page.pdf', await five.save());

  writeFileSync('/tmp/e2e-image.png', makePng(300, 240, [126, 58, 242]));
  console.log('fixtures written');
}
main().catch((e) => { console.error(e); process.exit(1); });
