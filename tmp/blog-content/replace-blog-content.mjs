/**
 * Script to replace blog post content fields in blog-data.ts
 * Usage: node replace-blog-content.mjs
 */
import { readFileSync, writeFileSync } from 'fs';

const BLOG_FILE = '/home/z/my-project/src/lib/blog-data.ts';
const CONTENT_DIR = '/home/z/my-project/tmp/blog-content';

const SLUGS = [
  'qr-codes-for-events',
  'do-qr-codes-expire',
  'email-qr-code',
  'static-vs-dynamic-qr-code',
  'qr-code-vs-barcode',
  'vcard-qr-code',
];

let fileContent = readFileSync(BLOG_FILE, 'utf8');

for (const slug of SLUGS) {
  const newContent = readFileSync(`${CONTENT_DIR}/${slug}.txt`, 'utf8').trim();
  
  // Find the slug in the file, then find its content field
  // Pattern: slug: 'SLUG', ... content: `...`,
  // We need to find the content: `...` for this specific slug
  
  const slugIndex = fileContent.indexOf(`slug: '${slug}'`);
  if (slugIndex === -1) {
    console.error(`Could not find slug: ${slug}`);
    continue;
  }
  
  // Find the content: ` after this slug
  const contentStart = fileContent.indexOf("content: `", slugIndex);
  if (contentStart === -1) {
    console.error(`Could not find content field for slug: ${slug}`);
    continue;
  }
  
  // The content starts after "content: `"
  const contentBodyStart = contentStart + "content: `".length;
  
  // Find the closing `, for this content field
  // We need to find the next `, that is at the start of a line (with optional whitespace)
  // Actually, we need to find the backtick that closes the template literal
  // The pattern is: content ends with `    `,` (backtick, comma, end of object)
  
  // Find the next occurrence of `\n    \`,` after contentBodyStart
  const contentEndPattern = '\n    `,';
  const contentEnd = fileContent.indexOf(contentEndPattern, contentBodyStart);
  if (contentEnd === -1) {
    console.error(`Could not find end of content for slug: ${slug}`);
    continue;
  }
  
  const oldContent = fileContent.substring(contentBodyStart, contentEnd);
  const newContentWithNewlines = '\n' + newContent + '\n    ';
  
  // Replace the content
  fileContent = fileContent.substring(0, contentBodyStart) + newContentWithNewlines + fileContent.substring(contentEnd);
  
  console.log(`Replaced content for: ${slug} (old: ${oldContent.length} chars, new: ${newContent.length} chars)`);
}

writeFileSync(BLOG_FILE, fileContent, 'utf8');
console.log('Done! File written successfully.');
