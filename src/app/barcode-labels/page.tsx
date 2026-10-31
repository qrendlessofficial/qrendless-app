import type { Metadata } from 'next';
import BarcodeLabelsClient from './BarcodeLabelsClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Barcode Label Generator — Avery Labels with Barcodes | QREndless'),
  description: buildSeoDescription('Free barcode label generator. Pick an Avery label size (5160, 5163, 5164, 5167, 22806), enter your data + barcode type, and generate a print-ready PDF with barcodes positioned on the label grid. 100% browser-based, no signup.'),
  keywords: [
    'barcode label generator',
    'barcode label maker',
    'Avery barcode labels',
    'print barcode labels',
    'barcode label sheet',
    'barcode label template',
    'Avery 5160 barcode',
    'Avery 8160 barcode',
    'barcode labels PDF',
    'barcode label printer',
    'barcode label software',
    'Avery 5163 barcode',
    'barcode label generator free online',
    'avery 5160 barcode template',
    'avery 5163 barcode labels',
    'avery 5164 barcode labels',
    'print barcode labels online free',
    'barcode label maker avery 5160',
    'barcode label sheet generator',
    'free barcode label printer online',
    'barcode label pdf generator',
    'barcode label template a4',
    'generate barcode labels for printing',
    'barcode label designer free online',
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
    canonical: 'https://qrendless.pro/barcode-labels/',
    languages: {
      en: 'https://qrendless.pro/barcode-labels/',
      'x-default': 'https://qrendless.pro/barcode-labels/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Barcode Label Generator — Avery Labels with Barcodes | QREndless'),
    description: buildSeoDescription('Generate print-ready barcode labels on Avery 5160, 5163, 5164, 5167, or 22806 templates. Enter data + barcode type, get a PDF. 100% browser-based, free.'),
    url: 'https://qrendless.pro/barcode-labels/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Free Barcode Label Generator — QREndless' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Barcode Label Generator — Avery Labels with Barcodes | QREndless'),
    description: buildSeoDescription('Generate print-ready Avery barcode labels (5160, 5163, 5164, 5167, 22806). 100% browser-based, free.'),
    images: ['/og-image.jpg'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the barcode label generator free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no API key, no credit card. Generate as many label sheets as you want — completely free, no watermark, no ads on the PDF output.',
      },
    },
    {
      '@type': 'Question',
      name: 'Which Avery label templates are supported?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Avery 5160 / 8160 (3×10 = 30 labels, 1"×2.625"), Avery 5163 / 8163 (2×5 = 10 labels, 2"×4"), Avery 5164 / 8164 (1×3 = 3 labels, 3.33"×4"), Avery 5167 / 8167 (4×20 = 80 labels, 0.5"×1.75"), and Avery 22806 (2×5 = 10 round labels, 2" diameter).',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I repeat the same barcode on every label?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Type one barcode value into the textarea and the tool fills every label on the sheet with that same value. Alternatively, type one value per line and each label gets a different barcode — the tool cycles through your list across all label positions.',
      },
    },
    {
      '@type': 'Question',
      name: 'What barcode types can I put on a label?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF-14, Data Matrix, PDF417, Aztec, GS1-128, ISBN, and 100+ more types — all rendered in your browser via bwip-js.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I print the labels?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Click "Generate Labels PDF" — the tool produces a Letter-size (8.5"×11") PDF with barcodes positioned in the exact label grid. Print the PDF on an actual Avery label sheet with scaling set to 100% (no "fit to page") so positions align with the die-cut labels.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my data safe?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Every barcode label is rendered 100% in your browser via bwip-js (WebAssembly). No data, no barcode values, no PDF content ever leaves your device. The PDF is generated client-side with jsPDF.',
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Barcode Label Generator',
  description:
    'Free barcode label generator. Pick an Avery label size (5160, 5163, 5164, 5167, 22806), enter your data + barcode type, and generate a print-ready PDF with barcodes positioned on the label grid. 100% browser-based.',
  url: 'https://qrendless.pro/barcode-labels/',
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
    { '@type': 'ListItem', position: 2, name: 'Barcode Label Generator', item: 'https://qrendless.pro/barcode-labels/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/images/barcode-tools/barcode-labels.png',
  url: 'https://qrendless.pro/images/barcode-tools/barcode-labels.png',
  name: 'Barcode Label Generator Illustration',
  description:
    'Free barcode label generator for Avery 5160, 5163, 5164 templates — print barcode labels on A4 and Letter sheets.',
  width: '1344',
  height: '768',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function BarcodeLabelsPage() {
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
      <BarcodeLabelsClient />
    </>
  );
}
