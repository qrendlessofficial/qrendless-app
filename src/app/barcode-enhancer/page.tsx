import type { Metadata } from 'next';
import BarcodeEnhancerClient from './BarcodeEnhancerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Barcode Enhancer — Fix Blurry Barcodes'),
  description: buildSeoDescription('Free barcode enhancer — fix blurry barcodes, upscale to 4K, repair quiet zones & error correction. Code 128, EAN-13, UPC-A. PNG, SVG, PDF. No sign-up.'),
  keywords: [
    'barcode enhancer',
    'barcode enhancer online free',
    'fix blurry barcode',
    'barcode upscaler',
    'upscale barcode',
    'barcode quality enhancer',
    'improve barcode quality',
    'barcode repair',
    'barcode quiet zone fix',
    'clean barcode image',
    'barcode resolution booster',
    'regenerate barcode online',
    'barcode enhancer free',
    'code 128 enhancer',
    'ean 13 enhancer',
    'upc enhancer',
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
    canonical: 'https://qrendless.pro/barcode-enhancer/',
    languages: {
      en: 'https://qrendless.pro/barcode-enhancer/',
      'x-default': 'https://qrendless.pro/barcode-enhancer/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Barcode Enhancer — Fix Blurry Barcodes'),
    description: buildSeoDescription('Free barcode enhancer — fix blurry barcodes, upscale to 4K, repair quiet zones. Code 128, EAN-13, UPC-A. PNG, SVG, PDF. No sign-up.'),
    url: 'https://qrendless.pro/barcode-enhancer/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Barcode Enhancer — Fix Blurry Barcodes | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Barcode Enhancer — Fix Blurry Barcodes'),
    description: buildSeoDescription('Free barcode enhancer — fix blurry barcodes, upscale to 4K, repair quiet zones. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Barcode Enhancer',
  description:
    'Free online barcode enhancer. Fix blurry, cropped, or low-quality barcodes by decoding them in your browser and regenerating a clean, high-resolution copy with correct quiet zones. Supports Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar, Data Matrix, QR, PDF417, and Aztec. 100% browser-based — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/barcode-enhancer/',
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Fix blurry barcodes by decoding and regenerating',
    'Upscale barcodes to 4K-class resolution',
    'Repair quiet zones and boost error correction',
    'Supports Code 128, EAN-13, UPC-A, Data Matrix, QR, PDF417 and more',
    'Export PNG, SVG (vector), PDF, and transparent PNG',
    '100% browser-based using ZXing and bwip-js',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the barcode enhancer free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free, no signup, no watermark, no daily limit.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my barcode uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Decoding (ZXing) and regeneration (bwip-js) both run entirely inside your browser. Your barcode image and the data inside it never leave your device.',
      },
    },
    {
      '@type': 'Question',
      name: 'Which barcode types are supported?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF, ITF-14, Codabar, Data Matrix, QR Code, PDF417, and Aztec — the types that cover retail, logistics, healthcare, and packaging.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the enhanced barcode scan the same?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes — and usually better. The regenerated barcode carries the exact same data, rendered cleanly with correct quiet zones, so scanners that failed on the blurry original typically succeed on the enhanced copy.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I export a vector barcode?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The SVG export produces an infinitely scalable vector barcode — perfect for print artwork, packaging design, and large-format signage.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Barcode Enhancer', item: 'https://qrendless.pro/barcode-enhancer/' },
  ],
};

export default function BarcodeEnhancerPage() {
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
      <BarcodeEnhancerClient />
    </>
  );
}
