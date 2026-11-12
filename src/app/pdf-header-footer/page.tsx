import type { Metadata } from 'next';
import PdfHeaderFooterClient from './PdfHeaderFooterClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Header & Footer Online — Plus Bates Numbering'),
  description: buildSeoDescription('Add header and footer text to every PDF page — left, center, right, with {n}, {total}, {date} tokens. Bates numbering for many PDFs included. 100% browser-based, no signup, no watermark.'),
  keywords: [
    'pdf header footer',
    'add header to pdf',
    'add footer to pdf',
    'bates numbering online',
    'bates stamp pdf',
    'pdf page labels',
    'legal bates numbering',
    'pdf header and footer tool',
    'add page header pdf free',
    'stamp text on every pdf page',
    'bates number generator',
    'pdf continuous numbering',
    'browser-based pdf header footer',
    'free bates stamper',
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
    canonical: 'https://qrendless.pro/pdf-header-footer/',
    languages: {
      en: 'https://qrendless.pro/pdf-header-footer/',
      'x-default': 'https://qrendless.pro/pdf-header-footer/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Header & Footer Online — Plus Bates Numbering'),
    description: buildSeoDescription('Add header and footer text to every PDF page — left, center, right, with live tokens. Bates numbering for many PDFs. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-header-footer/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Header & Footer — Add Text to Every Page | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Header & Footer Online — Plus Bates Numbering'),
    description: buildSeoDescription('Add header and footer text to every PDF page. Bates numbering included. 100% browser-based, no signup.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Header & Footer',
  description:
    'Free online tool to add header and footer text to every page of a PDF — six slots (header/footer, left/center/right) with live tokens {n}, {total}, {date}. Includes legal-style Bates numbering with a continuous sequence across many PDFs. 100% browser-based using pdf-lib and JSZip — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-header-footer/',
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
    'Add header text (left, center, right) to every PDF page',
    'Add footer text (left, center, right) to every PDF page',
    'Live tokens: {n} page number, {total} page count, {date} today',
    'Bates numbering — prefix, suffix, start number, zero padding',
    'Continuous Bates sequence across many PDFs, ZIP download',
    '17 fonts, size 6-48 pt, custom color, 4 margin presets',
    'Live page-1 preview before you stamp',
    '100% browser-based using pdf-lib and JSZip',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF header & footer tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Stamp one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'What tokens can I use in the header or footer text?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Three tokens: {n} becomes the current page number, {total} becomes the total page count, and {date} becomes today\'s date. For example "Page {n} of {total}" prints "Page 3 of 24" on page 3.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is Bates numbering?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Bates numbering stamps a unique, zero-padded number on every page — like ABC-000001, ABC-000002 — used by law firms, hospitals, and government offices to cite pages exactly. Set the prefix, suffix, start number, and zero padding, and load many PDFs: the sequence runs continuously across all files.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All stamping happens inside your browser using pdf-lib. There is no upload, no server, and no copy of your file saved anywhere.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Header & Footer', item: 'https://qrendless.pro/pdf-header-footer/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Header & Footer — Add Text to Every Page',
  description:
    'Add header and footer text to every PDF page — left, center, right, with live tokens. Bates numbering for many PDFs. 100% browser-based, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfHeaderFooterPage() {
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
      <PdfHeaderFooterClient />
    </>
  );
}
