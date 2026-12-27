// E2E fixtures for the 4 PDF tool audits (bookmarks / links / word-count / blank-pdf)
import { PDFDocument, StandardFonts, rgb, PDFName, PDFArray, PDFNumber, PDFString, PDFHexString } from 'pdf-lib';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = '/home/z/my-project/tmp-debug/bm-e2e';
mkdirSync(OUT, { recursive: true });

async function letterDoc(n) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= n; i += 1) {
    const p = doc.addPage([612, 792]);
    p.drawText(`Page ${i} body text for the audit`, { x: 72, y: 400, size: 24, font, color: rgb(0.1, 0.1, 0.1) });
    p.drawText(`Page ${i} second line`, { x: 72, y: 360, size: 18, font, color: rgb(0.2, 0.2, 0.2) });
  }
  return { doc, font };
}

async function save(doc, name) {
  const bytes = await doc.save();
  writeFileSync(`${OUT}/${name}`, bytes);
  console.log('wrote', name, bytes.length);
}

// ── 1. Styled-outline PDF: colored (#E32222) / bold / italic / nested ──
{
  const { doc } = await letterDoc(3);
  const ctx = doc.context;
  const pages = doc.getPages();

  const itemDicts = [];
  const mkItem = (title, pageIdx, opts = {}) => {
    const d = ctx.obj({});
    d.set(PDFName.of('Title'), PDFHexString.fromText(title));
    const dest = PDFArray.withContext(ctx);
    dest.push(pages[pageIdx].ref);
    dest.push(PDFName.of('Fit'));
    d.set(PDFName.of('Dest'), dest);
    if (opts.c) {
      const c = PDFArray.withContext(ctx);
      c.push(PDFNumber.of(opts.c[0]));
      c.push(PDFNumber.of(opts.c[1]));
      c.push(PDFNumber.of(opts.c[2]));
      d.set(PDFName.of('C'), c);
    }
    if (opts.f) d.set(PDFName.of('F'), PDFNumber.of(opts.f));
    return d;
  };
  const A = mkItem('Red Chapter', 0, { c: [0.890, 0.133, 0.133], f: 2 }); // bold + red #E32222
  const B = mkItem('Italic Section', 1, { f: 1 }); // italic
  const C = mkItem('Plain Child', 2, { c: [0.180, 0.620, 0.360] });

  const outlines = ctx.obj({});
  outlines.set(PDFName.of('Type'), PDFName.of('Outlines'));
  const outlinesRef = ctx.register(outlines);
  const refA = ctx.register(A);
  const refB = ctx.register(B);
  const refC = ctx.register(C);

  outlines.set(PDFName.of('First'), refA);
  outlines.set(PDFName.of('Last'), refB);
  outlines.set(PDFName.of('Count'), PDFNumber.of(2));

  A.set(PDFName.of('Parent'), outlinesRef);
  A.set(PDFName.of('Next'), refB);
  B.set(PDFName.of('Parent'), outlinesRef);
  B.set(PDFName.of('Prev'), refA);
  B.set(PDFName.of('First'), refC);
  B.set(PDFName.of('Last'), refC);
  B.set(PDFName.of('Count'), PDFNumber.of(1));
  C.set(PDFName.of('Parent'), refB);

  doc.catalog.set(PDFName.of('Outlines'), outlinesRef);
  await save(doc, 'bm-styled.pdf');
}

// ── 2. Plain 4-page PDF with text (also carries auto-linkable URLs) ──
{
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= 4; i += 1) {
    const p = doc.addPage([612, 792]);
    p.drawText(`Chapter ${i} starts here`, { x: 72, y: 700, size: 22, font });
    p.drawText(`Visit https://example.com or mail test@example.com today`, { x: 72, y: 660, size: 14, font });
    p.drawText(`Page ${i} body text for the audit`, { x: 72, y: 400, size: 20, font });
  }
  await save(doc, 'plain4.pdf');
}

// ── 3. 3-page PDF with 2 pre-existing /Link annotations on page 1 ──
{
  const { doc, font } = await letterDoc(3);
  const ctx = doc.context;
  const page = doc.getPages()[0];
  const mkLink = (rect, uri) => {
    const r = PDFArray.withContext(ctx);
    r.push(PDFNumber.of(rect[0])); r.push(PDFNumber.of(rect[1])); r.push(PDFNumber.of(rect[2])); r.push(PDFNumber.of(rect[3]));
    const d = ctx.obj({ Type: 'Annot', Subtype: 'Link', Rect: r, F: PDFNumber.of(4) });
    const a = ctx.obj({ S: 'URI', URI: PDFString.of(uri) });
    d.set(PDFName.of('A'), a);
    return ctx.register(d);
  };
  const l1 = mkLink([72, 390, 300, 420], 'https://link-one.example');
  const l2 = mkLink([72, 350, 300, 380], 'https://link-two.example');
  const arr = PDFArray.withContext(ctx);
  arr.push(l1); arr.push(l2);
  page.node.set(PDFName.of('Annots'), arr);
  page.drawText('click one click two', { x: 72, y: 396, size: 20, font });
  await save(doc, 'with2links.pdf');
}

// ── 4. 5-page PDF with known per-page word counts ──
{
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const words = ['alpha beta', 'gamma delta epsilon', 'zeta eta theta iota', 'kappa lambda', 'mu nu xi omicron pi'];
  for (let i = 1; i <= 5; i += 1) {
    const p = doc.addPage([612, 792]);
    p.drawText(`the the the page ${i} marker`, { x: 72, y: 700, size: 18, font });
    p.drawText(words[i - 1], { x: 72, y: 660, size: 18, font });
  }
  await save(doc, '5page.pdf');
}

// ── 5. Separate text items with 12pt gaps and no trailing spaces ──
{
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const p = doc.addPage([612, 792]);
  const lines = [
    { y: 430, words: ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta'] },
    { y: 380, words: ['eta', 'theta', 'iota', 'kappa', 'lambda', 'mu'] },
  ];
  for (const ln of lines) {
    let x = 72;
    for (const w of ln.words) {
      p.drawText(w, { x, y: ln.y, size: 24, font });
      x += font.widthOfTextAtSize(w, 24) + 12; // 12pt gap, separate item, no space glyph
    }
  }
  await save(doc, 'gapwords.pdf'); // 12 words exactly
}

// ── 6. Hyphenated line break: docu- / ment across two drawText calls ──
{
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const p = doc.addPage([612, 792]);
  p.drawText('docu-', { x: 72, y: 420, size: 24, font });
  p.drawText('ment', { x: 72, y: 380, size: 24, font });
  p.drawText('final word', { x: 72, y: 340, size: 24, font });
  await save(doc, 'hyphen.pdf'); // expected words: document + final + word = 3
}

// ── 7. Text page + image-only (empty) page ──
{
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const p1 = doc.addPage([612, 792]);
  p1.drawText('real text layer here', { x: 72, y: 400, size: 24, font });
  const p2 = doc.addPage([612, 792]);
  p2.drawRectangle({ x: 0, y: 0, width: 612, height: 792, color: rgb(0.9, 0.9, 0.9) }); // image-only page
  await save(doc, 'empty2.pdf');
}

// ── 8. 3-page plain PDF for copy-to-all-pages ──
{
  const { doc } = await letterDoc(3);
  await save(doc, 'three.pdf');
}

console.log('fixtures done at', OUT);
