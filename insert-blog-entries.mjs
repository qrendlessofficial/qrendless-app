import { readFileSync, writeFileSync } from 'fs';

const blogDataPath = '/home/z/my-project/src/lib/blog-data.ts';
const emailHtmlPath = '/home/z/my-project/email-qr-code-post.html';
const barcodeHtmlPath = '/home/z/my-project/blog-qr-vs-barcode-content.html';
const vcardHtmlPath = '/home/z/my-project/vcard-qr-code-content.html';

// Read all files
let blogData = readFileSync(blogDataPath, 'utf8');
const emailContent = readFileSync(emailHtmlPath, 'utf8');
const barcodeContent = readFileSync(barcodeHtmlPath, 'utf8');
const vcardContent = readFileSync(vcardHtmlPath, 'utf8');

// Escape backticks in content (for template literals)
function escapeForTemplateLiteral(str) {
  return str.replace(/`/g, '\\`');
}

// Also escape ${} sequences that would be interpreted as template literal expressions
function escapeTemplateExpr(str) {
  return str.replace(/\$\{/g, '\\${');
}

const emailSafe = escapeTemplateExpr(escapeForTemplateLiteral(emailContent.trim()));
const barcodeSafe = escapeTemplateExpr(escapeForTemplateLiteral(barcodeContent.trim()));
const vcardSafe = escapeTemplateExpr(escapeForTemplateLiteral(vcardContent.trim()));

// Build the 3 new entries
const emailEntry = `  {
    slug: 'email-qr-code',
    icon: Mail,
    title: 'Email QR Code: How to Create a Mailto QR With Subject & Body',
    description: 'Create an email QR code that opens a pre-filled email with recipient, subject, and body. Step-by-step guide, mailto formatting, use cases & mobile testing.',
    category: 'Technical',
    readTime: '18 min read',
    publishedAt: '2026-09-20',
    coverImage: '/blog/email-qr-code-hero.png',
    coverImageAlt: 'Email QR code — scan with your phone to open a pre-filled email with recipient, subject, and body',
    contentImage: '/blog/email-qr-code-content.png',
    contentImageAlt: 'How email QR codes work — create mailto QR code, scan with phone camera, email app opens with pre-filled fields',
    content: \`
${emailSafe}
    \`,
  },`;

const barcodeEntry = `  {
    slug: 'qr-code-vs-barcode',
    icon: GitCompareArrows,
    title: 'QR Code vs Barcode: Key Differences, Uses & Which to Pick',
    description: 'QR code vs barcode — compare data capacity, error correction, cost & scanning. Learn when to use each for retail, inventory, marketing & more.',
    category: 'Fundamentals',
    readTime: '22 min read',
    publishedAt: '2026-09-22',
    coverImage: '/blog/qr-code-vs-barcode-hero.png',
    coverImageAlt: 'QR code vs barcode comparison — 2D QR code matrix next to 1D linear barcode with scanning and capacity differences',
    contentImage: '/blog/qr-code-vs-barcode-content.png',
    contentImageAlt: 'QR code vs barcode technical comparison — data capacity, error correction, scanning speed, and industry recommendations',
    content: \`
${barcodeSafe}
    \`,
  },`;

const vcardEntry = `  {
    slug: 'vcard-qr-code',
    icon: Contact,
    title: 'vCard QR Code: Create a Digital Business Card That Works',
    description: 'Create a vCard QR code for your business card. Learn vCard vs meCard format, design best practices, NFC comparison, and how to share contact info with a scan.',
    category: 'Business',
    readTime: '20 min read',
    publishedAt: '2026-09-25',
    coverImage: '/blog/vcard-qr-code-hero.png',
    coverImageAlt: 'vCard QR code on a business card — scan to save contact information to your phone instantly',
    contentImage: '/blog/vcard-qr-code-content.png',
    contentImageAlt: 'vCard QR code format breakdown — vCard vs meCard fields, how to create and scan digital business card QR codes',
    content: \`
${vcardSafe}
    \`,
  },`;

const newEntries = `\n${emailEntry}\n${barcodeEntry}\n${vcardEntry}\n`;

// Find the closing ]; of BLOG_POSTS array
// The last entry ends with },  and then ]; follows
const closingPattern = /\n\];\n/;
const match = blogData.match(closingPattern);
if (!match) {
  throw new Error('Could not find closing ]; of BLOG_POSTS array');
}

const insertIndex = match.index;
// The last entry already has a trailing comma, so we just insert the new entries
const newBlogData = blogData.slice(0, insertIndex) + newEntries + blogData.slice(insertIndex);

writeFileSync(blogDataPath, newBlogData, 'utf8');
console.log('Successfully inserted 3 blog entries into blog-data.ts');
console.log('File size:', newBlogData.length, 'bytes');
