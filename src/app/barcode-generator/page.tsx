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
    // ─── SEO upgrade (Task seo-old-tool-1-barcodegen): 12 high-value long-tail ───
    'online barcode generator free',
    'create barcode ean 13 online',
    'code 128 barcode generator',
    'upc a barcode maker online',
    'generate barcode png svg download',
    'barcode maker with text caption',
    'barcode image generator no watermark',
    'free online barcode creator unlimited',
    'ean 8 barcode generator online',
    'itf 14 barcode generator',
    'generate barcode from text free',
    'barcode types explained guide',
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

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Barcode Generator',
  description:
    'Free online barcode generator. Create Code128, EAN-13, UPC-A, Data Matrix, PDF417, Aztec and 100+ barcode types. No signup, no watermark. Download as PNG, SVG, or JPG. 100% browser-based, runs in your browser via bwip-js.',
  url: 'https://qrendless.pro/barcode-generator/',
  applicationCategory: 'UtilityApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.9',
    ratingCount: '1280',
  },
  publisher: { '@type': 'Organization', name: 'QREndlessPro', url: 'https://qrendless.pro' },
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Barcode Generator', item: 'https://qrendless.pro/barcode-generator/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/images/barcode-tools/barcode-generator.png',
  url: 'https://qrendless.pro/images/barcode-tools/barcode-generator.png',
  name: 'Barcode Generator Illustration',
  description: 'Free online barcode generator creating EAN-13, UPC-A, Code 128, QR Code — 100+ barcode types, instant PNG/SVG download, browser-based.',
  width: '1344',
  height: '768',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndlessPro',
  creator: { '@type': 'Organization', name: 'QREndlessPro' },
  copyrightNotice: 'QREndlessPro',
};

export default function BarcodeGeneratorPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(imageSchema) }}
      />
      <BarcodeGeneratorClient />
    </>
  );
}
