// PDF/barcode/QR/camera fixtures. Run: cd /home/z/my-project && NODE_PATH=/home/z/my-project/node_modules node audit/scripts/gen_fixtures_pdf.cjs
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const bwipjs = require('bwip-js');
const QRCode = require('qrcode');
const fs = require('fs');
const F = '/home/z/my-project/audit/fixtures';
async function makePdf(name, pages, heavy = false) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) {
    const p = doc.addPage([595, 842]);
    for (let l = 0; l < (heavy ? 40 : 5); l++)
      p.drawText(`Page ${i} line ${l} — fixture content for testing`, { x: 40, y: 800 - l * 18, size: 10, font, color: rgb(0, 0, 0) });
  }
  fs.writeFileSync(`${F}/${name}`, await doc.save());
}
(async () => {
  await makePdf('sample-1p.pdf', 1); await makePdf('sample-20p.pdf', 20); await makePdf('sample-heavy-100p.pdf', 100, true);
  const bc = (sym, text, out, opts = {}) => new Promise((res, rej) => bwipjs.toBuffer({ bcid: sym, text, scale: 4, height: 12, includetext: true, ...opts }, (e, png) => e ? rej(e) : (fs.writeFileSync(`${F}/${out}`, png), res())));
  await bc('ean13', '4006381333931', 'barcode-ean13-valid.png');
  await bc('upca', '012345678905', 'barcode-upca-valid.png');
  await bc('code128', 'QRENDLESS-TEST-12345', 'barcode-code128-valid.png');
  await bc('code39', 'TESTCODE39', 'barcode-code39-valid.png');
  await bc('qrcode', 'https://qrendless.pro/', 'qr-url-valid.png', { scale: 6 });
  await bc('qrcode', 'https://qrendless.pro/some/very/long/path?with=query&params=1&more=2&even=longer#anchor', 'qr-url-long.png', { scale: 6 });
  await bc('datamatrix', 'DM-TEST-42', 'barcode-datamatrix-valid.png');
  const sharp = require('sharp');
  const buf = fs.readFileSync(`${F}/barcode-ean13-valid.png`);
  const meta = await sharp(buf).metadata();
  await sharp(buf).extract({ left: 0, top: 0, width: Math.floor(meta.width / 2.5), height: meta.height }).toFile(`${F}/barcode-ean13-truncated.png`);
  await sharp({ create: { width: 400, height: 300, channels: 3, background: '#ffffff' } }).png().toFile(`${F}/blank-white.png`);
  const { execSync } = require('child_process');
  for (const [img, out] of [['qr-url-valid.png', 'cam-qr.y4m'], ['barcode-ean13-valid.png', 'cam-ean13.y4m'], ['barcode-code128-valid.png', 'cam-code128.y4m']])
    execSync(`ffmpeg -y -loop 1 -i ${F}/${img} -t 10 -r 15 -vf "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:white" -pix_fmt yuv420p ${F}/${out}`, { stdio: 'ignore' });
  console.log('pdf/barcode/camera fixtures done');
})().catch((e) => { console.error(e); process.exit(1); });
