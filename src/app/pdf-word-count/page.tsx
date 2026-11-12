import type { Metadata } from 'next';
import PdfWordCountClient from './PdfWordCountClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Word Counter Online — Words & Characters per Page'),
  description: buildSeoDescription('Count words and characters in any PDF, per page and in total. Count only some pages, copy the totals, or download a TXT or CSV report. 100% browser-based — no upload.'),
  keywords: [
    'pdf word count',
    'count words in pdf',
    'pdf word counter',
    'words per page pdf',
    'pdf character count',
    'count characters in pdf',
    'pdf text statistics',
    'pdf page word count',
    'word count tool pdf',
    'pdf word count online',
    'browser pdf word counter',
    'pdf words and characters',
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
    canonical: 'https://qrendless.pro/pdf-word-count/',
    languages: {
      en: 'https://qrendless.pro/pdf-word-count/',
      'x-default': 'https://qrendless.pro/pdf-word-count/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Word Counter Online — Words & Characters per Page'),
    description: buildSeoDescription('Count words and characters in any PDF, per page and in total. Copy the totals or download TXT and CSV reports. 100% browser-based, no signup, no upload.'),
    url: 'https://qrendless.pro/pdf-word-count/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Word Counter — Words and Characters per Page | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Word Counter Online — Words & Characters per Page'),
    description: buildSeoDescription('Count words and characters in any PDF. Per-page table and totals. 100% browser-based — the PDF is never uploaded.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Word Count',
  description:
    'Free online PDF word counter. Counts words and characters on every page and for the whole document — with and without spaces. Limit counting to specific pages, flag image-only pages, then copy the totals or download a TXT or CSV report. 100% browser-based using pdf.js — no upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-word-count/',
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
    'Count words and characters on every page',
    'Characters without spaces and with spaces',
    'Document totals plus a per-page table',
    'Limit counting to specific pages like 1-3, 5',
    'Image-only or empty pages are flagged',
    'Copy totals to your clipboard with one click',
    'Download the report as TXT or CSV',
    '100% browser-based using pdf.js',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF word counter free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Count one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the word counter count words?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'It reads each page\'s text with pdf.js inside your browser, splits the text on spaces and line breaks, and counts the pieces. It also counts characters with and without spaces. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why does a page say "Image-only or empty"?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'That page has no extractable text. Scanned pages are pictures of text rather than real text, so there is nothing to count unless the PDF has an OCR text layer.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Counting runs in your browser. The PDF is never uploaded, stored, or tracked.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Word Count', item: 'https://qrendless.pro/pdf-word-count/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Word Counter — Words and Characters per Page',
  description:
    'Count words and characters in any PDF, per page and in total. Copy the totals or download TXT and CSV reports. 100% browser-based, no signup, no upload.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfWordCountPage() {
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
      <PdfWordCountClient />
    </>
  );
}
