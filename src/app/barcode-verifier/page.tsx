import type { Metadata } from 'next';
import BarcodeVerifierClient from './BarcodeVerifierClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Barcode Verifier — Soft ISO Quality Grade Online | QREndless'),
  description: buildSeoDescription('Free online soft barcode verifier. Upload any barcode image and get a soft A-F ISO-style quality grade with 6-parameter breakdown (Decode, Contrast, Quiet Zone, Modulation, Defects, Edge Acuity). Decoded via ZXing, analyzed via Canvas pixel analysis. Soft verification — not ISO 15415/15416 certified. 100% browser-based, no signup.'),
  keywords: [
    'barcode verifier',
    'iso barcode verifier online',
    'soft barcode verification',
    'barcode quality grade',
    'iso 15415 online',
    'iso 15416 online',
    'barcode quality checker',
    'barcode print quality',
    'verify barcode online',
    'barcode grade calculator',
    'barcode verifier free',
    'barcode quality test',
    'barcode grading tool',
    'barcode scan quality',
    'a-f barcode grade',
    'barcode inspection online',
    'barcode verifier online free',
    'iso 15415 barcode verification',
    'barcode quality grade checker',
    'barcode verification software free',
    'barcode grade a b c d f',
    'barcode quality check online',
    'soft barcode verification tool',
    'iso 15416 verification online',
    'barcode print quality test',
    'ansi barcode grade checker',
    'barcode verifier scan grade',
    'barcode quality parameters checker',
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
    canonical: 'https://qrendless.pro/barcode-verifier/',
    languages: {
      en: 'https://qrendless.pro/barcode-verifier/',
      'x-default': 'https://qrendless.pro/barcode-verifier/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Barcode Verifier — Soft ISO Quality Grade Online | QREndless'),
    description: buildSeoDescription('Upload any barcode image and get a soft A-F ISO-style quality grade with 6-parameter breakdown. Decoded via ZXing, analyzed via Canvas pixel analysis. Soft verification — not ISO 15415/15416 certified. Free, no signup.'),
    url: 'https://qrendless.pro/barcode-verifier/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Free Barcode Verifier — QREndless' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Barcode Verifier — Soft ISO Quality Grade Online | QREndless'),
    description: buildSeoDescription('Soft A-F grade with 6-parameter breakdown. ZXing decode + Canvas pixel analysis. 100% browser-based, no signup.'),
    images: ['/og-image.jpg'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the barcode verifier free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no API key, no credit card. Verify unlimited barcode images free forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is ISO 15415 / 15416 verification?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'ISO/IEC 15415 (for 2D barcodes like Data Matrix and QR) and ISO/IEC 15416 (for 1D barcodes like Code 128 and EAN-13) are the international standards for barcode print-quality verification. They require a calibrated hardware verifier with controlled 45° lighting, specific aperture, and specific distance.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is this tool ISO-certified?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'NO. This tool performs SOFT verification — it analyzes the image using ZXing (decode) + Canvas pixel analysis (contrast, quiet zone, modulation, defects, edge acuity) and produces a soft A-F grade. For ISO compliance audits, you MUST use a hardware verifier (e.g., Axicon 7015, Cognex 5300).',
      },
    },
    {
      '@type': 'Question',
      name: 'How accurate is the soft verification?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Soft verification catches most common print-quality issues (low contrast, narrow quiet zone, modulation problems) but does NOT replace a hardware verifier for compliance audits. Use this tool as a pre-print check; use a hardware verifier for audits.',
      },
    },
    {
      '@type': 'Question',
      name: 'What parameters are graded?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: '6 parameters: Decode (did ZXing decode it?), Contrast (bar-space luminance difference), Quiet Zone (empty space on either side), Modulation (min bar/space difference), Defects (extra marks/voids), Edge Acuity (transition sharpness). Overall grade = minimum per-parameter grade.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats are supported?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'PNG, JPG, WebP, GIF, BMP. Recommended: high-resolution (≥ 300 DPI equivalent), even lighting, no skew, no motion blur. Low-quality images will get lower grades.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my image private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The image never leaves your browser. All decode (ZXing) and pixel analysis (Canvas getImageData) runs in JavaScript on your device — no upload, no server, no logging.',
      },
    },
    {
      '@type': 'Question',
      name: 'What grade do I need to pass?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Most major retailers mandate grade C or better (Walmart, Target, Costco). Aerospace (ATA Spec 2000) mandates B. Pharmaceutical DSCSA mandates B. For your specific requirement, check with your retailer or industry body.',
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Barcode Verifier',
  description:
    'Free online soft barcode verifier. Upload any barcode image (PNG, JPG, WebP, GIF, BMP) and get a soft A-F ISO-style quality grade with 6-parameter breakdown (Decode, Contrast, Quiet Zone, Modulation, Defects, Edge Acuity). Decoded via ZXing (100+ formats) and analyzed via Canvas pixel analysis. Soft verification — not ISO 15415/15416 certified. 100% browser-based, no signup.',
  url: 'https://qrendless.pro/barcode-verifier/',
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
    { '@type': 'ListItem', position: 2, name: 'Barcode Verifier', item: 'https://qrendless.pro/barcode-verifier/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/images/barcode-tools/barcode-verifier.png',
  url: 'https://qrendless.pro/images/barcode-tools/barcode-verifier.png',
  name: 'Barcode Verifier Illustration',
  description: 'Free online barcode verifier software scanning and grading barcode quality with A to F grade scale — soft ISO 15415 verification tool.',
  width: '1344',
  height: '768',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function BarcodeVerifierPage() {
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
      <BarcodeVerifierClient />
    </>
  );
}
