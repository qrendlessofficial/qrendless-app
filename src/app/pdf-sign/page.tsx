import type { Metadata } from 'next';
import PdfSignClient from './PdfSignClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('PDF Sign — Type, Draw or Upload a Signature'),
  description: buildSeoDescription(
    'Type, draw, or upload a signature and place it anywhere on your PDF. Flattened on save — works in every reader. Free and private.'
  ),
  keywords: [
    'sign pdf online',
    'add signature to pdf',
    'pdf signature tool',
    'electronic signature pdf',
    'draw signature on pdf',
    'typed signature pdf',
    'upload signature image pdf',
    'sign pdf free',
    'date stamp pdf',
    'check mark pdf',
    'cross mark pdf',
    'browser-based pdf signing',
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
    canonical: 'https://qrendless.pro/pdf-sign/',
    languages: {
      en: 'https://qrendless.pro/pdf-sign/',
      'x-default': 'https://qrendless.pro/pdf-sign/',
    },
  },
  openGraph: {
    title: buildSeoTitle('PDF Sign — Type, Draw or Upload a Signature'),
    description: buildSeoDescription(
      'Type, draw, or upload a signature and place it anywhere on your PDF. Flattened on save — works in every reader. Free and private.'
    ),
    url: 'https://qrendless.pro/pdf-sign/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'PDF Sign — Type, Draw or Upload a Signature | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('PDF Sign — Type, Draw or Upload a Signature'),
    description: buildSeoDescription(
      'Type, draw, or upload a signature and place it anywhere on your PDF. Flattened on save. 100% browser-based.'
    ),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Sign',
  description:
    'Free online PDF signing tool. Type your name in italic script, draw a signature with mouse, finger, or stylus, or upload a PNG or JPG image, then click the page preview to place it. Add a date stamp and check or cross marks. Everything is flattened into the page content with pdf-lib so the signed file works in every PDF reader. 100% browser-based — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-sign/',
  applicationCategory: 'UtilityApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Type a signature in italic script (Times Roman italic)',
    'Draw a signature with mouse, finger, or stylus',
    'Upload a PNG or JPG signature image',
    'Black or blue ink color',
    'Place the signature anywhere on any page by clicking',
    'Date stamp with today\u2019s date pre-filled',
    'Check marks and cross marks drawn as real lines',
    'Placed items list with per-item remove and page indicator',
    'Signature, date, and marks flattened on save',
    'Works in every PDF reader after download',
    '100% browser-based using pdf-lib',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is a typed or drawn signature legally binding?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'This tool creates a visible signature — text, an image, or marks — drawn into the PDF. Whether that counts as a legal signature depends on your country and the agreement. For digital certificates and audit trails, use specialised e-signature software.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my document private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Your PDF and your signature never leave your device. All signing happens inside your browser with pdf-lib. No upload, no server, no copies.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I sign several pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Flip pages with the arrows and click to place your signature, date, or marks anywhere. The list shows every placed item with its page, and you can remove any of them before applying.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does it work on scanned documents?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Scanned pages render on the preview like any other page, and your signature is drawn on top. Sign in the blank areas of the scan.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does it work on phones and tablets?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The draw pad accepts finger and stylus input, and everything else works by tapping. Open the Settings pill on small screens to pick your signature options.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Sign', item: 'https://qrendless.pro/pdf-sign/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'PDF Sign — Type, Draw or Upload a Signature',
  description:
    'Type, draw, or upload a signature and place it anywhere on your PDF. Flattened on save — works in every reader. Free and private.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfSignPage() {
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
      <PdfSignClient />
    </>
  );
}
