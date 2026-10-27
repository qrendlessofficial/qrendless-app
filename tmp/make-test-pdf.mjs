import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { writeFileSync } from 'fs';

const doc = await PDFDocument.create();
const font = await doc.embedFont(StandardFonts.Helvetica);
// Page 1: A4 portrait
const p1 = doc.addPage([595, 842]);
p1.drawText('Page One - A4 Portrait', { x: 60, y: 780, size: 20, font, color: rgb(0.2,0.2,0.2) });
p1.drawRectangle({ x: 40, y: 40, width: 515, height: 762, borderWidth: 1, borderColor: rgb(0.8,0.8,0.8) });
// Page 2: A4 portrait different content
const p2 = doc.addPage([595, 842]);
p2.drawText('Page Two', { x: 60, y: 780, size: 20, font, color: rgb(0.2,0.2,0.2) });
p2.drawRectangle({ x: 40, y: 40, width: 515, height: 762, borderWidth: 1, borderColor: rgb(0.8,0.8,0.8) });
const bytes = await doc.save();
writeFileSync('/home/z/my-project/tmp/test-2page.pdf', bytes);
console.log('Created test-2page.pdf,', bytes.length, 'bytes');
