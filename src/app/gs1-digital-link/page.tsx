import type { Metadata } from 'next';
import GS1DigitalLinkClient from './GS1DigitalLinkClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free GS1 Digital Link Generator — Sunrise 2027 QR Codes | QREndless'),
  description: buildSeoDescription('Free GS1 Digital Link generator. Build GS1 Digital Link URLs that encode GTIN, batch, expiry, serial, and 30+ Application Identifiers as path components. Render as a QR code ready for retail checkout and supply-chain tracking. Sunrise 2027 compliant. 100% browser-based, no signup.'),
  keywords: [
    'gs1 digital link',
    'gs1 digital link generator',
    'gs1 digital link qr code',
    'gs1 digital link url',
    'sunrise 2027',
    'gs1 2d barcode',
    'smart barcode',
    'gtin qr code',
    'product qr code gs1',
    'gs1 application identifier',
    'ai 01 gtin',
    'ai 17 expiration date',
    'ai 10 batch number',
    'ai 21 serial number',
    'gs1 digital link resolver',
    'id.gs1.org',
    '2d barcode retail',
    'gs1 digital link example',
    'gs1 digital link generator online',
    'sunrise 2027 qr code generator',
    'gs1 digital link url converter',
    'convert gtin to digital link',
    'gs1 2d barcode generator',
    'gs1 digital link syntax example',
    'gs1 digital link resolver url',
    'gs1 digital link ai list',
    'gs1 digital link qr code free',
    'what is gs1 digital link',
    'gs1 digital link standard 2027',
    'gs1 digital link for retail',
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
    canonical: 'https://qrendless.pro/gs1-digital-link/',
    languages: {
      en: 'https://qrendless.pro/gs1-digital-link/',
      'x-default': 'https://qrendless.pro/gs1-digital-link/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free GS1 Digital Link Generator — Sunrise 2027 QR Codes | QREndless'),
    description: buildSeoDescription('Build GS1 Digital Link URLs that encode GTIN, batch, expiry, serial, and 30+ Application Identifiers. Render as a QR code ready for retail checkout. Sunrise 2027 compliant. Free, no signup.'),
    url: 'https://qrendless.pro/gs1-digital-link/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Free GS1 Digital Link Generator — QREndless' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free GS1 Digital Link Generator — Sunrise 2027 QR Codes | QREndless'),
    description: buildSeoDescription('Encode GTIN + batch + expiry + serial in one GS1 Digital Link URL. Render as a QR code. Sunrise 2027 compliant. Free, no signup.'),
    images: ['/og-image.jpg'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the GS1 Digital Link generator free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no API key, no credit card. Generate unlimited GS1 Digital Link URLs free forever — for personal, commercial, or enterprise use. The tool runs 100% in your browser, so there are no server costs to recoup.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the GS1 Digital Link?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The GS1 Digital Link is a URL structure (published in the GS1 General Specifications) that encodes GS1 identification keys — GTIN, batch, expiry, serial, location — as path components. The format is https://id.gs1.org/{AI}/{value}/{AI}/{value}/... — for example https://id.gs1.org/01/01234567890123/10/ABC123/17/251231 encodes a GTIN (AI 01), a batch (AI 10), and an expiration date (AI 17). It allows any 2D code (QR, Data Matrix) to carry structured GS1 data and link to online resources.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is Sunrise 2027?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'GS1\'s Sunrise 2027 initiative mandates that retailers worldwide accept 2D codes (QR or Data Matrix) at point-of-sale by 2027, replacing the linear barcode on product packaging. The GS1 Digital Link is the URL structure that powers these 2D codes — the same QR code that scans at checkout can also link to product information, allergens, recall notices, and recycling instructions when scanned by a smartphone.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is an Application Identifier (AI)?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'An Application Identifier is a 2-4 digit prefix that tells scanners what kind of data follows. AI 01 = GTIN (Global Trade Item Number), AI 10 = Batch or lot number, AI 17 = Expiration date, AI 21 = Serial number, AI 00 = SSCC (Serial Shipping Container Code), AI 414 = Identification of a physical location (GLN), and so on. There are 30+ AIs in the GS1 system — every AI has its own format rules (digit count, character set, date format YYMMDD, etc.).',
      },
    },
    {
      '@type': 'Question',
      name: "What's the difference between id.gs1.org and a custom domain?",
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'id.gs1.org is the canonical GS1 resolver — any GS1 Digital Link URL starting with id.gs1.org will resolve through GS1\'s official service. You can also use your own domain (e.g., yourbrand.com/01/.../10/.../17/...) and host a resolver — this is called "GS1 Digital Link resolver hosting" and gives you full control over the landing page experience. Many brands use their own domain so the consumer sees a branded URL when they scan the QR code.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the QR code work at retail checkout?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes — if the GTIN encoded is a valid, registered GTIN-13 or GTIN-14 and the retailer\'s scanner supports GS1 Digital Link (which is the Sunrise 2027 mandate), the QR code will scan and the GTIN will be sent to the POS exactly like a linear barcode. The scanner reads the URL, parses the /01/{GTIN}/ path component, and sends it as a GTIN to the point-of-sale system. The other AIs (batch, expiry, serial) travel with the code for traceability and consumer scanning.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my GTIN and batch data private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. All URL generation and QR rendering runs in your browser. Your GTIN, batch, serial, and expiry never leave your device — no server, no logging, no tracking. The QR code is rendered locally by the qrcode JavaScript library; the URL is computed locally from the AI values you enter. You can use this tool offline once the page has loaded.',
      },
    },
    {
      '@type': 'Question',
      name: 'How accurate is the URL format?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: "100%. The URL structure follows the GS1 Digital Link standard (gs1.org/standards/digital-link) verbatim. Every AI code, value format, and ordering rule is per the published spec. The tool also validates the GTIN check digit (mod-10 algorithm), the SSCC check digit, the date AIs (11/12/13/15/16/17/7003 must be YYMMDD or YYMMDDHHMM), and the GLN AIs (410-417 must be 13 digits with a valid check digit) before accepting the input.",
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'GS1 Digital Link Generator',
  description:
    'Free online GS1 Digital Link generator. Build GS1 Digital Link URLs that encode GTIN, batch, expiry, serial, and 30+ GS1 Application Identifiers as path components. Render as a QR code ready for retail checkout and supply-chain tracking. Sunrise 2027 compliant. Live URL + QR preview, copy-to-clipboard, PNG download, HTML embed snippet. No signup, no API key.',
  url: 'https://qrendless.pro/gs1-digital-link/',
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
    { '@type': 'ListItem', position: 2, name: 'GS1 Digital Link Generator', item: 'https://qrendless.pro/gs1-digital-link/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/images/barcode-tools/gs1-digital-link.png',
  url: 'https://qrendless.pro/images/barcode-tools/gs1-digital-link.png',
  name: 'GS1 Digital Link Generator Illustration',
  description: 'Free GS1 Digital Link generator creating QR code that resolves to product information page via smartphone scan — Sunrise 2027 ready 2D barcode.',
  width: '1344',
  height: '768',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function GS1DigitalLinkPage() {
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
      <GS1DigitalLinkClient />
    </>
  );
}
