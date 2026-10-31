import type { Metadata } from 'next';
import BulkBarcodeClient from './BulkBarcodeClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Bulk Barcode Generator — 100+ Barcodes from CSV | QREndless'),
  description: buildSeoDescription('Free bulk barcode generator. Paste 100+ barcodes or upload a CSV, pick a type (Code128, EAN-13, UPC-A, Data Matrix, PDF417…), and download them all at once as a ZIP of PNGs or a print-ready grid PDF. 100% browser-based, no signup.'),
  keywords: [
    'bulk barcode generator',
    'batch barcode generator',
    'barcode generator CSV',
    'mass barcode generator',
    'barcode generator ZIP',
    'bulk barcode maker',
    'multiple barcode generator',
    'bulk barcode PNG',
    'barcode generator PDF grid',
    'batch barcode creator',
    'barcode generator from list',
    'barcode generator 100',
    'bulk barcode generator free online',
    'generate multiple barcodes at once',
    'barcode csv generator online',
    'bulk barcode maker csv input',
    'generate 1000 barcodes at once',
    'batch barcode generator online',
    'bulk ean 13 generator free',
    'bulk upc a generator online',
    'barcode bulk generator excel csv',
    'mass barcode generator online',
    'bulk barcode download zip',
    'barcode batch creation tool',
  ],
  creator: 'QREndless',
  publisher: 'QREndless',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://qrendless.pro/bulk-barcode/',
    languages: {
      en: 'https://qrendless.pro/bulk-barcode/',
      'x-default': 'https://qrendless.pro/bulk-barcode/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Bulk Barcode Generator — 100+ Barcodes from CSV | QREndless'),
    description: buildSeoDescription('Paste 100+ barcodes or upload a CSV. Generate Code128, EAN-13, UPC-A, Data Matrix, PDF417 in bulk. Download as ZIP or grid PDF. 100% browser-based, free.'),
    url: 'https://qrendless.pro/bulk-barcode/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Free Bulk Barcode Generator — QREndless' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Bulk Barcode Generator — 100+ Barcodes from CSV | QREndless'),
    description: buildSeoDescription('Generate 100+ barcodes from a CSV or list. Download as ZIP of PNGs or grid PDF. Free, browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the bulk barcode generator free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no API key, no watermark. Generate as many barcodes as you want in one batch — 100, 500, 1,000 — all for free.',
      },
    },
    {
      '@type': 'Question',
      name: 'How many barcodes can I generate at once?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool processes as many lines as your browser can render. For best performance, keep batches under ~500 barcodes — the ZIP download will include one PNG per barcode and a grid PDF with all of them laid out.',
      },
    },
    {
      '@type': 'Question',
      name: 'What barcode types can I generate in bulk?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF-14, Data Matrix, PDF417, Aztec, GS1-128, GS1 Data Matrix, ISBN, and 100+ more — all from the same dropdown, all rendered in your browser via bwip-js.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I upload a CSV file with barcode data?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Click "Upload CSV" and select a CSV file containing one barcode per line (or one value in the first column). The tool parses it client-side — no data leaves your browser. You can also paste a list directly into the textarea.',
      },
    },
    {
      '@type': 'Question',
      name: 'What download formats are supported?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Two formats: (1) a ZIP archive with one PNG per barcode — perfect for importing into your inventory system or printing individually; (2) a single grid PDF with all barcodes laid out in rows and columns — print-ready.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my data safe?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Every barcode is rendered 100% in your browser via bwip-js (WebAssembly). No CSV upload, no list data, no barcode text ever leaves your device. The ZIP and PDF are generated client-side too.',
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Bulk Barcode Generator',
  description:
    'Free bulk barcode generator. Paste a list or upload a CSV with up to 100+ barcode values and download them all at once as a ZIP of PNGs or a print-ready grid PDF. Supports Code128, EAN-13, UPC-A, Data Matrix, PDF417, and 100+ more.',
  url: 'https://qrendless.pro/bulk-barcode/',
  applicationCategory: 'UtilityApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Bulk Barcode Generator', item: 'https://qrendless.pro/bulk-barcode/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/images/barcode-tools/bulk-barcode.png',
  url: 'https://qrendless.pro/images/barcode-tools/bulk-barcode.png',
  name: 'Bulk Barcode Generator Illustration',
  description: 'Free bulk barcode generator creating hundreds of barcodes at once from CSV data — batch EAN-13, UPC-A, Code 128 download as ZIP.',
  width: '1344',
  height: '768',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function BulkBarcodePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(imageSchema) }}
      />
      <BulkBarcodeClient />
    </>
  );
}
