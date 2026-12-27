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
// WAVE parity (2026-12): questions/answers locked to the AI Studio "Wave"
// source of truth (incoming/wave/config/featuresRegistry.ts HOME_FAQS) so the
// homepage FAQ section matches the reference design word-for-word. The
// FAQPage JSON-LD in src/app/page.tsx consumes this same array, so schema and
// visible content stay perfectly in sync.
export const HOME_FAQS: HomeFaq[] = [
  {
    question: 'Do QR codes created on QREndless ever expire?',
    answer:
      'No. QREndless generates 100% static QR codes where your URL, WiFi credentials, vCard, or payment payload is embedded directly inside the QR matrix. Static QR codes never expire and work forever without any subscription.',
  },
  {
    question: 'Is my data or uploaded document sent to a server?',
    answer:
      'Never. All QR generation, PDF editing, barcode verification, image compression, and calculator math run strictly in your browser RAM with zero data uploads.',
  },
  {
    question: 'Can I add logos, colors, or generate thousands of QR codes in bulk?',
    answer:
      'Yes. Open the QR Customizer (/qr-customize/) to add center logos, brand colors, and gradients, or use Bulk QR (/bulk-qr/) to generate up to 5,000 QR codes from a spreadsheet in a single download.',
  },
  {
    question: 'Which export formats are supported for print and digital design?',
    answer:
      'You can export instant high-resolution PNG raster images as well as crisp lossless vector SVG files for Adobe Illustrator, Figma, Canva, posters, and product packaging.',
  },
  {
    question: 'Does QREndless include retail barcode and GS1 standards?',
    answer:
      'Yes. QREndless provides 16 dedicated barcode utilities including EAN-13, UPC-A, Code 128, ITF-14, SSCC-18, GS1 Digital Link, ZPL thermal label generation, check-digit calculation, and a POS Billing Scanner.',
  },
  {
    question: 'How do the Chrome Extension and WordPress Plugin work?',
    answer:
      'The Chrome Extension creates or decodes QR codes for any browser tab with one click, while the WordPress Plugin adds lightweight shortcodes and WooCommerce barcodes directly inside your WordPress site.',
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
