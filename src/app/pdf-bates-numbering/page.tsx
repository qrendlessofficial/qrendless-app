import type { Metadata } from 'next';
import PdfBatesNumberingClient from './PdfBatesNumberingClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Bates Numbering Generator — Stamp Legal PDFs Online'),
  description: buildSeoDescription('Add Bates numbers to any PDF: prefix, padded sequential numbers, suffix, nine positions, font size, and opacity. Perfect for legal discovery, court filings, and invoices. 100% browser-based, no signup.'),
  keywords: [
    'bates numbering',
    'bates number generator',
    'bates stamp pdf',
    'bates labeling',
    'sequential page numbers pdf',
    'legal numbering pdf',
    'discovery numbering',
    'bates stamping online',
    'bates numbers free',
    'pdf sequential numbering',
    'court exhibit numbering',
    'invoice numbering pdf',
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
    canonical: 'https://qrendless.pro/pdf-bates-numbering/',
    languages: {
      en: 'https://qrendless.pro/pdf-bates-numbering/',
      'x-default': 'https://qrendless.pro/pdf-bates-numbering/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Bates Numbering Generator — Stamp Legal PDFs Online'),
    description: buildSeoDescription('Add Bates numbers to any PDF: prefix, padded sequence, suffix, nine positions, size, and opacity. 100% browser-based, no upload, no signup.'),
    url: 'https://qrendless.pro/pdf-bates-numbering/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Bates Numbering Generator for PDFs | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Bates Numbering Generator — Stamp Legal PDFs Online'),
    description: buildSeoDescription('Stamp sequential Bates numbers on any PDF with prefix, padding, and suffix. 100% browser-based — the PDF is never uploaded.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Bates Numbering',
  description:
    'Free online Bates numbering generator. Stamps every PDF page with a unique sequential number — prefix, padded number, suffix — at any of nine positions, with font size, opacity, and margin controls. Page rotation is handled so stamps stay upright. 100% browser-based using pdf-lib — no upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-bates-numbering/',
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
    'Sequential Bates numbers on every page',
    'Custom prefix and suffix (like ABC-000001-XYZ)',
    'Start number and 1-10 digit padding',
    'Nine stamp positions on the page',
    'Font size, opacity, and margin controls',
    'Live stamp preview before applying',
    'Rotated pages handled — stamps stay upright',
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
      name: 'Is the Bates numbering tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Stamp one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is Bates numbering?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'A sequential page-numbering system used in legal, medical, and business fields. Each page gets a unique number like ABC-000001, so any page in a production can be referenced unambiguously.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does numbering continue across pages of any size?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pages are stamped in order with the next number, no matter their size or orientation. Rotated pages are handled so the stamp stays upright and readable.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I stamp only some pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Bates numbering is sequential by design, so all pages are stamped in order. To number only specific pages with a fixed label, use the PDF Header & Footer or Add Text tools instead.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Stamping runs in your browser with pdf-lib. The PDF is never uploaded, stored, or tracked.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Bates Numbering', item: 'https://qrendless.pro/pdf-bates-numbering/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Bates Numbering Generator for PDFs',
  description:
    'Stamp sequential Bates numbers on any PDF with prefix, padding, suffix, and nine positions. 100% browser-based, no signup, no upload.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfBatesNumberingPage() {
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
      <PdfBatesNumberingClient />
    </>
  );
}
