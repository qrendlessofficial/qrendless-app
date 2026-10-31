import type { Metadata } from 'next';
import SSCCGeneratorClient from './SSCCGeneratorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free SSCC-18 Generator — Serial Shipping Container Code | QREndless'),
  description: buildSeoDescription('Free online SSCC-18 generator. Generate Serial Shipping Container Codes for pallets, cartons, and shipping containers. Enter your GS1 Company Prefix + extension + starting serial + count — get up to 1000 SSCC-18 codes with auto-computed mod-10 check digits. CSV + TXT export, live barcode preview via bwip-js. No signup.'),
  keywords: [
    'sscc generator',
    'sscc-18 generator',
    'serial shipping container code',
    'gs1 sscc generator',
    'sscc barcode generator',
    'pallet barcode generator',
    'sscc check digit',
    'logistics barcode generator',
    'sscc18',
    'sscc-18 barcode',
    'sscc label generator',
    'gs1 ai 00 generator',
    'pallet label generator',
    'sscc 18 code generator',
    'sscc number generator',
    'free sscc generator',
    'sscc 18 generator free online',
    'serial shipping container code generator',
    'sscc 18 barcode generator',
    'gs1 logistics unit barcode',
    'sscc 18 check digit calculator',
    'pallet label barcode generator',
    'sscc 18 label maker online',
    'gs1 company prefix lookup',
    'sscc 18 serial number generator',
    'warehouse barcode label creator',
    'sscc 18 batch generator',
    'logistics unit identifier generator',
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
    canonical: 'https://qrendless.pro/sscc-generator/',
    languages: {
      en: 'https://qrendless.pro/sscc-generator/',
      'x-default': 'https://qrendless.pro/sscc-generator/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free SSCC-18 Generator — Serial Shipping Container Code | QREndless'),
    description: buildSeoDescription('Generate valid Serial Shipping Container Codes for pallets, cartons, and shipping containers. Enter your GS1 Company Prefix + extension + serial + count — get up to 1000 SSCC-18 codes with auto-computed mod-10 check digits. CSV + TXT export, live barcode preview. Free, no signup.'),
    url: 'https://qrendless.pro/sscc-generator/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Free SSCC-18 Generator — QREndless' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free SSCC-18 Generator — Serial Shipping Container Code | QREndless'),
    description: buildSeoDescription('Generate SSCC-18 codes for pallets and shipping containers. Mod-10 check digit, CSV/TXT export, live preview. Free, no signup.'),
    images: ['/og-image.jpg'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the SSCC-18 generator free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no API key, no credit card. Generate unlimited SSCC-18 codes free forever — for personal, commercial, or enterprise use. The tool runs entirely in your browser, so there is no server cost to pass on to you.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is an SSCC-18?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The Serial Shipping Container Code (SSCC-18) is an 18-digit GS1 identification number used to identify logistic units (pallets, cartons, shipping containers). It is required by major retailers (Walmart, Target, Costco, Tesco) for ASN (Advance Shipping Notice) compliance and is scanned at every step of the supply chain — from receiving to sortation to delivery confirmation.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the structure of an SSCC-18?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'SSCC-18 = 1-digit extension digit + 7-digit GS1 Company Prefix + 9-digit serial number + 1-digit mod-10 check digit. The GS1 Application Identifier (00) is prepended for human-readable display: (00)0XXXXXXXXXXXXXXX. The full 18-digit code is what gets encoded into the barcode (typically GS1-128 / Code-128 with AI 00).',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the extension digit?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The extension digit is a single digit (0-9) that increases the capacity of the SSCC-18. It is typically 0 for standard use, but you can use 1-9 to segment different product lines, facilities, or shipping lanes. For example, you might use extension 0 for domestic pallets and extension 1 for international pallets, doubling your serial capacity without changing your GS1 Company Prefix.',
      },
    },
    {
      '@type': 'Question',
      name: 'Where do I get a GS1 Company Prefix?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'From your local GS1 Member Organization — GS1 US (gs1us.org), GS1 UK (gs1uk.org), GS1 Germany (gs1-germany.de), etc. Prefixes are licensed annually and range from 6-12 digits depending on your company size. This tool assumes a 7-digit prefix (the most common length for small-to-mid-size companies); if you have a 6-digit prefix you can pad the serial with one extra leading digit, and if you have an 8-12 digit prefix your serial segment is correspondingly shorter.',
      },
    },
    {
      '@type': 'Question',
      name: 'How is the check digit computed?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The check digit is computed using the mod-10 (sometimes called the "GS1 check digit") algorithm. Starting from the rightmost payload digit (the position immediately to the left of the check digit) and moving left, multiply alternately by 3, then 1, then 3, then 1, and so on. Sum the products. The check digit = (10 - (sum mod 10)) mod 10. This produces a single digit 0-9 that makes the full SSCC-18 mathematically self-validating — scanners reject any mistyped or misread code.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are the generated SSCC-18 codes globally unique?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes — as long as your GS1 Company Prefix is valid (i.e., licensed to you by a GS1 Member Organization) and your serial numbers do not repeat within the same prefix, every SSCC-18 is globally unique. The GS1 system guarantees uniqueness through the combination of company prefix + serial number. The check digit provides additional integrity but does not contribute to uniqueness.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my data private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. All generation runs entirely in your browser using pure JavaScript arithmetic. No data is sent to any server, no API is called, no logging, no tracking, no cookies. Your GS1 Company Prefix and serial numbers never leave your device. You can use this tool offline once the page is loaded.',
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'SSCC-18 Generator',
  description:
    'Free online SSCC-18 (Serial Shipping Container Code) generator. Generate batches of up to 1000 SSCC-18 codes from your GS1 Company Prefix + extension digit + starting serial number. Auto-computes the mod-10 check digit for every code. CSV + TXT export for warehouse management systems. Live barcode preview via bwip-js. 100% browser-based, no signup, no rate limit.',
  url: 'https://qrendless.pro/sscc-generator/',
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
    { '@type': 'ListItem', position: 2, name: 'SSCC-18 Generator', item: 'https://qrendless.pro/sscc-generator/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/images/barcode-tools/sscc-generator.png',
  url: 'https://qrendless.pro/images/barcode-tools/sscc-generator.png',
  name: 'SSCC-18 Generator Illustration',
  description: 'Free SSCC-18 serial shipping container code generator producing pallet barcode labels — GS1 logistics unit barcode creator.',
  width: '1344',
  height: '768',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function SSCCGeneratorPage() {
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
      <SSCCGeneratorClient />
    </>
  );
}
