const fs = require('fs');
const { createCanvas } = require('canvas');
(async () => {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data = new Uint8Array(fs.readFileSync('/tmp/my-project/wm-synth-out.pdf'));
  const doc = await pdfjs.getDocument({ data, standardFontDataUrl: 'node_modules/pdfjs-dist/standard_fonts/' }).promise;
  const page = await doc.getPage(1);
  const vp = page.getViewport({ scale: 1.2 });
  const canvas = createCanvas(vp.width, vp.height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, vp.width, vp.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  fs.writeFileSync('/tmp/my-project/wm-synth-render.png', canvas.toBuffer('image/png'));
  console.log('rendered', Math.round(vp.width), 'x', Math.round(vp.height));
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
