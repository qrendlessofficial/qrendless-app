import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import { writeFileSync } from 'fs';
const doc = await PDFDocument.create();
const font = await doc.embedFont(StandardFonts.Helvetica);
// Unrotated page is LANDSCAPE 842x595, but /Rotate 90 makes it display as PORTRAIT 595x842
const p = doc.addPage([842, 595]);
p.setRotation(degrees(90));
p.drawText('ROTATED PAGE TEST', { x: 300, y: 300, size: 24, font, color: rgb(0.1,0.1,0.6) });
const bytes = await doc.save();
writeFileSync('/home/z/my-project/tmp/test-rotated.pdf', bytes);
console.log('Created rotated test PDF,', bytes.length, 'bytes');
