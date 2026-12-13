// ═══════════════════════════════════════════════════════════════════════════
// Homepage FAQ + freshness data — SINGLE SOURCE OF TRUTH
// ═══════════════════════════════════════════════════════════════════════════
// Shared by BOTH:
//   1. src/app/page.tsx — FAQPage + WebPage JSON-LD schemas (server-rendered)
//   2. src/components/qr/PremiumHomePage.tsx — visible FAQ section (SSR'd)
//
// Keeping the visible questions/answers and the schema in one module
// guarantees the Google rich-result requirement that FAQPage markup must
// match the visible page content exactly — the two can never drift apart.
//
// SAGE AEO/GEO audit items fixed by this module:
//   • ✕ No FAQPage schema detected        → FAQPage JSON-LD on the homepage
//   • ✕ No speakable schema property      → WebPage speakable → .qre-speakable
//   • ⚠ No publication date detected      → datePublished + dateModified below
//   • ⚠ Partial author information        → author Organization in WebPage
//   • PAA-style Q&A sequences             → answers are 40-60 words, snippet-size

export interface HomeFaq {
  question: string;
  answer: string;
}

// Every answer is a 40-60 word paragraph — the ideal length for featured
// snippets, People-Also-Ask boxes, and voice-assistant answers.
export const HOME_FAQS: HomeFaq[] = [
  {
    question: 'Is QREndless free to use?',
    answer:
      'Yes — every tool on QREndless is completely free. There is no sign-up, no subscription, no watermark, and no daily usage cap. All processing happens inside your own browser, so you can create as many QR codes, calculations, or file conversions as you need without ever paying or registering.',
  },
  {
    question: 'Do QR codes created on QREndless expire?',
    answer:
      'No — every QR code you create here is static and never expires. The data is encoded directly into the image itself, so there is no redirect server that can shut down and no account that can be lost. Print it on packaging or a business card and it keeps scanning for life.',
  },
  {
    question: 'Is my data uploaded to a server?',
    answer:
      'No. QREndless is 100% browser-based: your text, files, and images are processed entirely on your own device using JavaScript and WebAssembly. Nothing is uploaded, stored, or logged on a server, which makes the tools safe for confidential contracts, financial documents, personal photos, and private business information.',
  },
  {
    question: 'What export formats are supported?',
    answer:
      'QR codes export as PNG, SVG, PDF, JPEG, WebP, EPS, or transparent PNG — seven formats in total. SVG and EPS are vector formats that stay sharp at any print size, PNG and JPEG suit screens and social media, and PDF is ready for professional print shops. Documents and images keep their native formats.',
  },
  {
    question: 'Do I need an account to start?',
    answer:
      'No account is needed anywhere on the site. Open the page, choose a tool, and start working immediately — there is no email verification, no password to remember, and no personal information to hand over. The tool is fully functional the moment the page finishes loading, even offline once installed as a PWA.',
  },
  {
    question: 'Can I create QR codes in bulk?',
    answer:
      'Yes — Bulk QR mode generates up to 5,000 unique codes in a single run from pasted lists or CSV files. Every row can use a different QR type, and the results download as a ZIP archive, a printable grid PDF, or ready-to-print label sheets in your own layout.',
  },
];

// ─── Freshness dates (real data, not fabricated) ────────────────────────────
// datePublished = the project's first public commit (git log --reverse).
// dateModified  = the date of the last material content update to this page.
// Rendered visibly as a <time> element and used in WebPage JSON-LD — the
// honest recency signal SAGE/LLMs look for.
export const HOME_DATE_PUBLISHED = '2026-05-31';
export const HOME_LAST_UPDATED = '2026-12-13';

// Formatted form for the visible "Last updated" line (kept in sync by hand).
export const HOME_LAST_UPDATED_LABEL = 'December 13, 2026';
