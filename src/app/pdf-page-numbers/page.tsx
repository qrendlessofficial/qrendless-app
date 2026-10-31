import type { Metadata } from 'next';
import PdfPageNumbersClient from './PdfPageNumbersClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Page Numbers Online — Add Numbers to PDF | QREndless'),
  description: buildSeoDescription('Free online PDF page numberer. Add page numbers to any PDF in your browser. Pick position, font size, and format. No signup, no watermark, no upload — 100% browser-based with pdf-lib.'),
  keywords: [
    'pdf page numbers',
    'add page numbers to pdf',
    'free pdf page numbers',
    'online pdf page numbers',
    'number pdf pages',
    'pdf numbering tool',
    'add numbers to pdf online',
    'pdf page numbering',
    'insert page numbers in pdf',
    'pdf footer page numbers',
    'pdf header page numbers',
    'put page numbers on pdf',
    'pdf page number generator',
    'pdf page numbers no signup',
    'browser-based pdf page numbers',
    'free pdf page numberer',
    'pdf page count numbers',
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
    canonical: 'https://qrendless.pro/pdf-page-numbers/',
    languages: {
      en: 'https://qrendless.pro/pdf-page-numbers/',
      'x-default': 'https://qrendless.pro/pdf-page-numbers/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Page Numbers Online — Add Numbers to PDF | QREndless'),
    description: buildSeoDescription('Free online PDF page numberer. Add page numbers to any PDF in your browser. Pick position, font size, and format. 100% browser-based with pdf-lib — no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-page-numbers/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Page Numbers — Add Numbers to PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Page Numbers Online — Add Numbers to PDF | QREndless'),
    description: buildSeoDescription('Free online PDF page numberer. Add page numbers in your browser. Six positions, three formats. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Page Numbers',
  description:
    'Free online PDF page numberer. Add page numbers to any PDF in your browser using pdf-lib. Pick position (top or bottom, left, center, or right), font size, and format (1, Page 1, 1 of N, 1/N). 100% browser-based — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-page-numbers/',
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
    'Add page numbers to every page of a PDF',
    'Six positions: top-left, top-center, top-right, bottom-left, bottom-center, bottom-right',
    'Four formats: 1, Page 1, 1 of N, 1/N',
    'Pick font size from 8 to 24 points',
    'Pick start page (skip cover or title page)',
    '100% browser-based using pdf-lib',
    'No signup, no watermark, no server upload',
    'Drag-drop, click, or paste to upload',
    'Works on phone, tablet, and desktop',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF page numberer free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Add page numbers to one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF page numberer work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library. It then loops through every page and draws a small text string (the page number) at the position you pick. The font, size, and format are applied on every page. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All page-numbering happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What positions can I pick for page numbers?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can pick from six positions: top-left, top-center, top-right, bottom-left, bottom-center, and bottom-right. Bottom-center is the most common choice. The tool adds a small margin from the page edge so the number does not get cut off in print.',
      },
    },
    {
      '@type': 'Question',
      name: 'What number formats can I use?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Pick from four formats: plain number (1, 2, 3...), "Page 1", "1 of N" (where N is the total page count), or "1/N". All formats use the page number that matches the page position in the document. You can also pick a start page if you want to skip the cover or title page.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I pick the font size?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The font size slider runs from 8 to 24 points. The default is 12 points. A bigger size is good for big pages or posters. A smaller size is good for dense documents with little white space at the edges.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I skip the first page (cover or title)?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Set the start page to 2 (or any number) to begin numbering from that page. Page 1 (the cover) stays clean with no number. The numbers themselves can still start from 1, so the second physical page shows "1".',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the page numbers reduce PDF quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Adding page numbers is a small text-overlay operation. The original text, images, and fonts in your PDF stay exactly as they were. Only a few new text objects (the numbers) are added on top. No re-render, no recompression, no quality loss.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Page Numbers', item: 'https://qrendless.pro/pdf-page-numbers/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Page Numbers — Add Numbers to PDF',
  description:
    'Free online PDF page numberer. Add page numbers in your browser. Six positions, four formats. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfPageNumbersPage() {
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
      <PdfPageNumbersClient />
    </>
  );
}
