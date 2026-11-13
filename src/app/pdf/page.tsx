import type { Metadata } from 'next';
import PdfHomePageClient from './PdfHomePageClient';

export const metadata: Metadata = {
  title: 'Free PDF Tools — 45 Browser-Based PDF Tools | QREndless', // 57 raw (≤60)
  // P4: description trimmed 160 → 139 chars (≤155 limit).
  description:
    '45 free online PDF tools — compress, merge, split, convert, edit, protect, redact. 100% browser-based, no sign-up, no upload, no watermark.',
  keywords: [
    'free pdf tools',
    'online pdf tools',
    'browser-based pdf tools',
    'no signup pdf tools',
    'pdf compressor',
    'pdf merger',
    'pdf splitter',
    'pdf converter',
    'pdf editor',
    '100% private pdf tools',
    'pdf tools no watermark',
    'pdf tools no upload',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/pdf/',
    languages: {
      'en': 'https://qrendless.pro/pdf/',
      'x-default': 'https://qrendless.pro/pdf/',
    },
  },
  openGraph: {
    title: 'Free PDF Tools — 45 Browser-Based PDF Tools | QREndless', // 57 raw (≤60)
    description:
      '45 free online PDF tools — compress, merge, split, convert, edit, protect, redact. 100% browser-based, no sign-up, no upload, no watermark.',
    url: 'https://qrendless.pro/pdf/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free PDF Tools — 45 Browser-Based PDF Tools | QREndless', // 57 raw (≤60)
    description:
      '45 free online PDF tools — compress, merge, split, convert, edit, protect, redact. 100% browser-based, no sign-up, no upload, no watermark.',
  },
  robots: { index: true, follow: true },
};

// JSON-LD structured data for SEO (helps search engines understand the page)
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Free Online PDF Tools',
  description:
    '45 free browser-based PDF tools — compress, merge, split, convert, edit, protect, redact. No sign-up, no upload, no watermark.',
  numberOfItems: 45,
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'PDF Compressor', url: 'https://qrendless.pro/pdf-compressor/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Merger', url: 'https://qrendless.pro/pdf-merger/' },
    { '@type': 'ListItem', position: 3, name: 'PDF Splitter', url: 'https://qrendless.pro/pdf-splitter/' },
    { '@type': 'ListItem', position: 4, name: 'PDF to JPG', url: 'https://qrendless.pro/pdf-to-jpg/' },
    { '@type': 'ListItem', position: 5, name: 'JPG to PDF', url: 'https://qrendless.pro/jpg-to-pdf/' },
    { '@type': 'ListItem', position: 6, name: 'PDF Rotator', url: 'https://qrendless.pro/pdf-rotator/' },
    { '@type': 'ListItem', position: 7, name: 'PDF to HTML', url: 'https://qrendless.pro/pdf-to-html/' },
    { '@type': 'ListItem', position: 8, name: 'HTML to PDF', url: 'https://qrendless.pro/html-to-pdf/' },
    { '@type': 'ListItem', position: 9, name: 'PDF Crop', url: 'https://qrendless.pro/pdf-crop/' },
    { '@type': 'ListItem', position: 10, name: 'PDF Page Remover', url: 'https://qrendless.pro/pdf-page-remover/' },
    { '@type': 'ListItem', position: 11, name: 'PDF Page Reorder', url: 'https://qrendless.pro/pdf-page-reorder/' },
    { '@type': 'ListItem', position: 12, name: 'PDF Watermark', url: 'https://qrendless.pro/pdf-watermark/' },
    { '@type': 'ListItem', position: 13, name: 'PDF Page Numbers', url: 'https://qrendless.pro/pdf-page-numbers/' },
    { '@type': 'ListItem', position: 14, name: 'PDF Protect', url: 'https://qrendless.pro/pdf-protect/' },
    { '@type': 'ListItem', position: 15, name: 'PDF Unlock', url: 'https://qrendless.pro/pdf-unlock/' },
    { '@type': 'ListItem', position: 16, name: 'PDF Metadata', url: 'https://qrendless.pro/pdf-metadata/' },
    { '@type': 'ListItem', position: 17, name: 'PDF Organizer', url: 'https://qrendless.pro/pdf-organizer/' },
    { '@type': 'ListItem', position: 18, name: 'PDF Redact', url: 'https://qrendless.pro/pdf-redact/' },
    { '@type': 'ListItem', position: 19, name: 'PDF Compare', url: 'https://qrendless.pro/pdf-compare/' },
    { '@type': 'ListItem', position: 20, name: 'PDF to Markdown', url: 'https://qrendless.pro/pdf-to-markdown/' },
    { '@type': 'ListItem', position: 21, name: 'PDF Extract Pages', url: 'https://qrendless.pro/pdf-extract-pages/' },
    { '@type': 'ListItem', position: 22, name: 'Add Text to PDF', url: 'https://qrendless.pro/pdf-add-text/' },
    { '@type': 'ListItem', position: 23, name: 'PDF Viewer', url: 'https://qrendless.pro/pdf-viewer/' },
    { '@type': 'ListItem', position: 24, name: 'Image to PDF', url: 'https://qrendless.pro/image-to-pdf/' },
    { '@type': 'ListItem', position: 25, name: 'PDF Booklet', url: 'https://qrendless.pro/pdf-booklet/' },
    { '@type': 'ListItem', position: 26, name: 'PDF Form Filler', url: 'https://qrendless.pro/pdf-form-filler/' },
    { '@type': 'ListItem', position: 27, name: 'PDF Grayscale', url: 'https://qrendless.pro/pdf-grayscale/' },
    { '@type': 'ListItem', position: 28, name: 'PDF Header & Footer', url: 'https://qrendless.pro/pdf-header-footer/' },
    { '@type': 'ListItem', position: 29, name: 'PDF Image Extract', url: 'https://qrendless.pro/pdf-image-extract/' },
    { '@type': 'ListItem', position: 30, name: 'PDF Annotate', url: 'https://qrendless.pro/pdf-annotate/' },
    { '@type': 'ListItem', position: 31, name: 'PDF Sign', url: 'https://qrendless.pro/pdf-sign/' },
    { '@type': 'ListItem', position: 32, name: 'PDF OCR', url: 'https://qrendless.pro/pdf-ocr/' },
    { '@type': 'ListItem', position: 33, name: 'Text to PDF', url: 'https://qrendless.pro/text-to-pdf/' },
    { '@type': 'ListItem', position: 34, name: 'Blank PDF Maker', url: 'https://qrendless.pro/blank-pdf/' },
    { '@type': 'ListItem', position: 35, name: 'PDF Word Count', url: 'https://qrendless.pro/pdf-word-count/' },
    { '@type': 'ListItem', position: 36, name: 'PDF Link Editor', url: 'https://qrendless.pro/pdf-links/' },
    { '@type': 'ListItem', position: 37, name: 'PDF Attachments', url: 'https://qrendless.pro/pdf-attachments/' },
    { '@type': 'ListItem', position: 38, name: 'PDF Bookmarks', url: 'https://qrendless.pro/pdf-bookmarks/' },
    { '@type': 'ListItem', position: 39, name: 'Add Image to PDF', url: 'https://qrendless.pro/pdf-add-image/' },
    { '@type': 'ListItem', position: 40, name: 'PDF Form Maker', url: 'https://qrendless.pro/pdf-form-maker/' },
    { '@type': 'ListItem', position: 41, name: 'PDF to Word', url: 'https://qrendless.pro/pdf-to-word/' },
    { '@type': 'ListItem', position: 42, name: 'PDF to Text', url: 'https://qrendless.pro/pdf-to-text/' },
    { '@type': 'ListItem', position: 43, name: 'PDF Bates Numbering', url: 'https://qrendless.pro/pdf-bates-numbering/' },
    { '@type': 'ListItem', position: 44, name: 'PDF Background', url: 'https://qrendless.pro/pdf-background/' },
    { '@type': 'ListItem', position: 45, name: 'PDF Sanitize', url: 'https://qrendless.pro/pdf-sanitize/' },
  ],
};

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Are these PDF tools really free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. All 45 PDF tools on QREndless are 100% free with no sign-up, no watermark, and no upload limits. Use them as many times as you want, on as many files as you want, forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do these PDF tools upload my files to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Every PDF tool runs entirely inside your browser using pdf-lib, pdf.js, and JSZip. Your PDF files never leave your device. There is no server upload, no tracking, no copy of your file saved anywhere.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do I need to install any software?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. All you need is a modern web browser (Chrome, Firefox, Safari, Edge, Brave, or any other). The tools work on desktop, laptop, tablet, and mobile. No install, no plugin, no extension.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do these tools work on Mac, Windows, and Linux?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Because the tools run in your browser, they work on any operating system — macOS, Windows, Linux, ChromeOS, iOS, Android. The only requirement is a modern web browser.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I use these tools offline?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'After the page loads, the tools work offline because all processing happens locally in your browser. You need an internet connection only to load the page the first time.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is there a file size or page limit?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'There is no artificial limit. The only limit is your device memory. Files up to a few hundred MB and PDFs with thousands of pages work fine on most modern computers.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will my PDF have a watermark after editing?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. None of our tools add a watermark to your PDF. The only exception is the PDF Watermark tool, which adds a watermark only if you explicitly type one in.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I use these tools for commercial use?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The tools are free for personal and commercial use. Process contracts, invoices, reports, slide decks — anything you need for your work or business.',
      },
    },
  ],
};

export default function PdfHomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <PdfHomePageClient />
    </>
  );
}
