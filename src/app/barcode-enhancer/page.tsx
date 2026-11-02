import type { Metadata } from 'next';
import ContentPageShell from '@/components/shared/ContentPageShell';
import BarcodeEnhancerLandingPage from '@/components/barcode/EnhancerLandingPage';
import ToolSeoContent from '@/components/shared/ToolSeoContent';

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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <ContentPageShell>
        <BarcodeEnhancerLandingPage />
        <ToolSeoContent
          headingTag="h1"
          toolPath="/barcode-enhancer/"
          h1="Barcode Enhancer — Fix Blurry Barcodes & Upscale to 4K Free Online"
          description="Fix blurry, damaged or low-quality barcodes. Decodes 13 symbologies (Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar, Data Matrix, QR, PDF417, Aztec) and regenerates a clean, high-resolution copy with correct quiet zones. Print-ready PNG, SVG, PDF export — free & browser-based."
          features={[
            'Blur fix & sharpen',
            '4K upscale',
            '13 symbologies auto-detected',
            'Quiet zone addition',
            'Print-ready export',
            'PNG, SVG, PDF output',
          ]}
          useCases={[
            'Retail product labels',
            'Warehouse & logistics',
            'Inventory management',
            'Packaging print production',
            'Healthcare wristbands',
            'Ticketing & events',
          ]}
        />
      </ContentPageShell>
    </>
  );
}
