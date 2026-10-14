import { PDFDocument } from 'pdf-lib';
import { readFileSync } from 'fs';
const bytes = readFileSync('/home/z/my-project/tmp/out-allpages.pdf');
const doc = await PDFDocument.load(bytes);
console.log('Pages:', doc.getPageCount());
for (let i = 0; i < doc.getPageCount(); i++) {
  const p = doc.getPage(i);
  const { width, height } = p.getSize();
  const rot = p.getRotation().angle;
  // Extract text roughly via content stream
  const content = await p.node.normalizedEntries?.() ?? null;
  console.log(`Page ${i+1}: ${width}x${height} rot=${rot}`);
}
