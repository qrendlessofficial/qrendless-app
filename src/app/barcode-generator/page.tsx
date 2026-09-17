import type { Metadata } from 'next';
import BarcodeGeneratorClient from './BarcodeGeneratorClient';

export const metadata: Metadata = {
  title: 'Free Barcode Generator — 100+ Barcode Types Online | QREndlessPro',
  description: 'Free online barcode generator. Create Code128, EAN-13, UPC-A, Data Matrix, PDF417, Aztec and 100+ barcode types. No signup, no watermark. Download as PNG or SVG. 100% browser-based.',
  keywords: [
    'barcode generator',
    'free barcode generator',
    'online barcode generator',
    'Code128 generator',
    'EAN-13 generator',
    'UPC barcode generator',
    'Data Matrix generator',
    'PDF417 generator',
    'Aztec barcode generator',
    'barcode maker',
    'create barcode online',
    'barcode creator free',
    'GS1 DataBar generator',
    'QR code generator',
    '2D barcode generator',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/barcode-generator/',
    languages: {
      'en': 'https://qrendless.pro/barcode-generator/',
      'x-default': 'https://qrendless.pro/barcode-generator/',
    },
  },
  openGraph: {
    title: 'Free Barcode Generator — 100+ Barcode Types Online | QREndlessPro',
    description: 'Free online barcode generator. Create Code128, EAN-13, UPC-A, Data Matrix, PDF417 and 100+ barcode types. No signup. Download PNG or SVG. 100% browser-based.',
    url: 'https://qrendless.pro/barcode-generator/',
    siteName: 'QREndlessPro',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'QREndlessPro Free Barcode Generator' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Barcode Generator — 100+ Barcode Types Online | QREndlessPro',
    description: 'Free online barcode generator. 100+ types. No signup. Download PNG or SVG.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: 'Is the barcode generator free?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. No signup, no API key, no watermark. Generate unlimited barcodes in 100+ types. Free forever.' } },
    { '@type': 'Question', name: 'What barcode types are supported?', acceptedAnswer: { '@type': 'Answer', text: 'Code128, Code39, EAN-13, UPC-A, Data Matrix, PDF417, Aztec, GS1 DataBar, postal codes, and 100+ more types. All generated in your browser.' } },
    { '@type': 'Question', name: 'Can I download barcodes as SVG?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. Download as PNG (raster) or SVG (vector, scalable for print). Both formats are free.' } },
    { '@type': 'Question', name: 'Does it work offline?', acceptedAnswer: { '@type': 'Answer', text: 'The barcode generator runs 100% in your browser. If you install QREndlessPro as a PWA, it works offline after first load.' } },
  ],
};

export default function BarcodeGeneratorPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <BarcodeGeneratorClient />
    </>
  );
}
