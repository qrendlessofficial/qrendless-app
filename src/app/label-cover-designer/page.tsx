import type { Metadata } from 'next';
import LabelSheetStudioClient from './LabelSheetStudioClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Label Sheet Maker — Avery, A4 & Thermal Batch Labels'),
  description: buildSeoDescription('Design one label, paste your product rows, print a whole batch. Avery 5160/5163 sheets, A4 grids, thermal rolls, round stickers — real scannable barcodes and QR codes, print-perfect PDF. 100% browser-based, no signup.'),
  keywords: [
    'label designer online free',
    'label maker online',
    'shipping label maker',
    'product label designer',
    'barcode label maker',
    'thermal label template',
    'zebra label designer',
    'dymo label template',
    '4x6 shipping label template',
    'price tag maker',
    'jar label template',
    'bottle label designer',
    'qr code label design',
    'add barcode to label',
    'upc label maker',
    'ean-13 label template',
    'sticker designer online',
    'hang tag maker',
    'address label template',
    'print ready label pdf',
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
    canonical: 'https://qrendless.pro/label-cover-designer/',
    languages: {
      en: 'https://qrendless.pro/label-cover-designer/',
      'x-default': 'https://qrendless.pro/label-cover-designer/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Label Sheet Maker — Avery, A4 & Thermal Batch Labels'),
    description: buildSeoDescription('Design one label, paste your product rows, print a whole batch. Avery 5160/5163 sheets, A4 grids, thermal rolls, round stickers — real scannable barcodes and QR codes, print-perfect PDF. 100% browser-based, no signup.'),
    url: 'https://qrendless.pro/label-cover-designer/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Label & Cover Designer — Product, Shipping & Barcode Labels with QR | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Label Sheet Maker — Avery, A4 & Thermal Batch Labels'),
    description: buildSeoDescription('Design one label, paste your product rows, print a whole batch. Avery 5160/5163 sheets, A4 grids, thermal rolls, round stickers — real scannable barcodes and QR codes, print-perfect PDF. 100% browser-based, no signup.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Label Sheet Studio — Batch Label & Barcode Sheet Maker',
  description:
    'Free online label sheet maker for real label paper: Avery 5160/5161/5163/5164 US Letter sheets, 24/65/8-up A4 grids, thermal roll dies (Zebra, DYMO, Brother, Xprinter) and round jar stickers. Design one label, paste your product rows or CSV, and print a print-perfect PDF with real scannable barcodes (Code 128, EAN-13, UPC-A, Code 39, ITF-14) and QR codes. 100% browser-based — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/label-cover-designer/',
  applicationCategory: 'DesignApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Real sheet presets: Avery 5160 (30-up), 5161 (20-up), 5163 (10-up), 5164 (6-up) on US Letter; 24-up (70×36 mm), 65-up (38.1×21.2 mm) and 8-up parcel (99×67.5 mm) A4 grids',
    'Thermal roll dies at exact size: 4×6", 4×2", 3×2", 2×2", 58×40 mm and 58×30 mm (Zebra, DYMO, Brother, Xprinter)',
    'Round sticker presets: Ø63.5 mm (12-up) and Ø38.1 mm (24-up) jar / lid / seal stickers',
    'Batch rows: one label per product, or N copies of one design',
    'CSV paste import — title, subtitle, price, barcode, qr (comma, semicolon or tab separated)',
    'Real scannable barcodes via bwip-js: Code 128, EAN-13, UPC-A, Code 39, ITF-14',
    'Real QR codes via the QREndless QR engine with ECC levels L → H',
    'Structured label editor: brand line, title, subtitle, price, logo upload, 50+ Google fonts, colors, borders, divider, alignment',
    'Print-perfect PDF at true page scale (≈203 or ≈305 DPI) — prints at 100% "Actual size"',
    'PNG export of every sheet in one click',
    'Auto-saved projects in browser storage — 100% private, nothing uploads',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Which sheet layouts and label papers does the tool support?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'US Letter: Avery 5160 (30 up), 5161 (20 up), 5163 (10 up) and 5164 (6 up). A4: 24-up (70×36 mm), 65-up (38.1×21.2 mm) and 8-up parcel (99×67.5 mm). Thermal rolls: 4×6", 4×2", 3×2", 2×2", 58×40 mm and 58×30 mm dies at exact size for Zebra, DYMO, Brother and Xprinter printers. Plus round stickers Ø63.5 mm (12 up) and Ø38.1 mm (24 up).',
      },
    },
    {
      '@type': 'Question',
      name: 'Are the barcodes real and scannable?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Barcodes are rendered by bwip-js — the industry-standard symbology library — at the correct module aspect ratio. Code 128, EAN-13, UPC-A, Code 39 and ITF-14 are supported. Print at 100% scale and test-scan one label before running the whole batch.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I print so labels line up with my die-cut paper?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'In the print dialog choose "Actual size" / 100% (never "Fit to page"), select US Letter or A4 to match your preset, and turn off printer scaling. Run one test sheet on plain paper first and hold it against your label paper against a light.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the CSV format for batch rows?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'One row per label with the columns: title, subtitle, price, barcode, qr. The header line is optional, and commas, semicolons or tabs all work — so you can paste straight from Excel, Google Sheets or Numbers. Up to 500 labels per batch.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I print on a thermal label printer?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick a thermal roll preset and the export is a page at the exact die size — for example 101.6 × 152.4 mm for 4×6" rolls. Export the PDF or PNG at high quality and your printer driver treats it like a native roll label.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my design uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The studio is 100% browser-based. Labels, logos, CSV data and exports never leave your device, and the project auto-saves in your own browser storage. Nothing is transmitted, stored, or logged anywhere.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Label & Cover Designer', item: 'https://qrendless.pro/label-cover-designer/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Label Sheet Studio — Batch Label & Barcode Sheet Maker',
  description:
    'Free online label sheet maker: Avery 5160/5163 sheets, A4 grids, thermal rolls and round stickers. Design one label, paste your product rows, print a print-perfect PDF with real barcodes and QR codes. 100% browser-based.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function Page() {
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
      <LabelSheetStudioClient />
    </>
  );
}
