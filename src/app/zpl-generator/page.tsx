import type { Metadata } from 'next';
import ZPLGeneratorClient from './ZPLGeneratorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free ZPL Generator — Zebra Programming Language Labels | QREndless'),
  description: buildSeoDescription('Free online ZPL (Zebra Programming Language) II generator. Generate ZPL labels for Zebra, Honeywell, and TSC industrial label printers. 10 barcode types (Code 128, EAN-13, UPC-A, ITF, Code 39, PDF417, Data Matrix, QR Code, GS1 DataBar, EAN-8). Live ZPL text + PNG preview via bwip-js. Copy ZPL or download .zpl file. 100% browser-based, no signup.'),
  keywords: [
    'zpl generator',
    'zpl barcode generator',
    'zebra zpl generator',
    'zpl ii generator',
    'zpl code online',
    'zebra printer label generator',
    'zpl preview online',
    'zpl simulator',
    'zpl label maker',
    'generate zpl code',
    'zpl code 128 generator',
    'zpl qr code generator',
    'zpl data matrix generator',
    'zpl ean 13 generator',
    'zebra programming language generator',
    'zpl file generator',
    'free zpl generator online',
    'zpl2 generator',
    'zpl generator online free',
    'zpl ii code generator',
    'zebra zpl label maker online',
    'zpl code creator for barcode',
    'zpl command generator online',
    'thermal label printer zpl generator',
    'zpl label designer free',
    'zpl programming language tutorial',
    'zpl ii commands reference',
    'zebra printer label code generator',
    'zpl barcode code 128 generator',
    'zpl label preview online',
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
    canonical: 'https://qrendless.pro/zpl-generator/',
    languages: {
      en: 'https://qrendless.pro/zpl-generator/',
      'x-default': 'https://qrendless.pro/zpl-generator/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free ZPL Generator — Zebra Programming Language Labels | QREndless'),
    description: buildSeoDescription('Generate ZPL II labels for Zebra, Honeywell, and TSC industrial label printers. 10 barcode types, live ZPL text + PNG preview, copy or download .zpl file. Free, no signup.'),
    url: 'https://qrendless.pro/zpl-generator/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Free ZPL Generator — QREndless' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free ZPL Generator — Zebra Programming Language Labels | QREndless'),
    description: buildSeoDescription('Generate ZPL II labels for Zebra / Honeywell / TSC printers. 10 barcode types, live preview, copy or download .zpl. Free, no signup.'),
    images: ['/og-image.jpg'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the ZPL generator free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no API key, no credit card. Generate unlimited ZPL labels free forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is ZPL?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'ZPL (Zebra Programming Language) is a page-description language used by Zebra, Honeywell, and TSC industrial label printers. ZPL II is the current version — a text-based format where each command starts with ^ (caret) followed by a 2-letter code and parameters.',
      },
    },
    {
      '@type': 'Question',
      name: 'What printers support ZPL II?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Zebra (ZT411, ZT421, ZD420, ZD621, GX420, GX421, etc.), Honeywell (PC42t, PC42d, PC43, PD43), TSC (TDP-225, TTP-2443, TTP-2610), and many others. ZPL II is the de-facto standard for industrial thermal label printers.',
      },
    },
    {
      '@type': 'Question',
      name: "What's a 'dot'?",
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'A dot is the smallest printable unit — equivalent to 1/DPI inches. At 203 DPI, 1 dot = 0.0049 inches (~0.125 mm). At 300 DPI, 1 dot = 0.0033 inches (~0.085 mm). At 600 DPI, 1 dot = 0.0017 inches (~0.042 mm).',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I send the .zpl file to my printer?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Three ways: (1) Zebra Setup Utilities — connect your printer via USB and "Send File". (2) Zebra Print Station mobile app — open the .zpl file from your phone. (3) Network spooler — COPY yourlabel.zpl \\\\printer-ip\\sharename from a Windows command prompt, or lp -d printername yourlabel.zpl from Linux/macOS.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is Labelary?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Labelary (labelary.com) is a free online ZPL viewer and simulator. We link to it so you can verify your generated ZPL renders correctly before printing — but you don\'t need to use it; the bwip-js preview in our tool shows the barcode portion of the label already.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my data private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. All ZPL generation runs in your browser. Your data, label dimensions, and barcode text never leave your device — no server, no logging, no tracking.',
      },
    },
    {
      '@type': 'Question',
      name: 'What barcode types are supported?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: '10 ZPL barcode types: Code 128 (^BC), EAN-13 (^BE), EAN-8 (^B8), UPC-A (^B9), ITF/Interleaved 2 of 5 (^B2), Code 39 (^B3), PDF417 (^B7), Data Matrix (^BX), QR Code (^BQ), GS1 DataBar (^BR).',
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'ZPL Generator',
  description:
    'Free online ZPL (Zebra Programming Language) II generator. Configure label dimensions, position, barcode type, and caption, then generate valid ZPL II text for Zebra, Honeywell, and TSC industrial label printers. 10 barcode types (Code 128, EAN-13, UPC-A, ITF, Code 39, PDF417, Data Matrix, QR Code, GS1 DataBar, EAN-8). Live ZPL text + PNG preview via bwip-js. Copy ZPL text or download the .zpl file. 100% browser-based, no signup.',
  url: 'https://qrendless.pro/zpl-generator/',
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
    { '@type': 'ListItem', position: 2, name: 'ZPL Generator', item: 'https://qrendless.pro/zpl-generator/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/images/barcode-tools/zpl-generator.png',
  url: 'https://qrendless.pro/images/barcode-tools/zpl-generator.png',
  name: 'ZPL Generator Illustration',
  description: 'Free ZPL II generator online creating Zebra printer label commands with barcode preview — ZPL code creator for thermal label printers.',
  width: '1344',
  height: '768',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function ZPLGeneratorPage() {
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
      <ZPLGeneratorClient />
    </>
  );
}
