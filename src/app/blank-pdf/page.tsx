import type { Metadata } from 'next';
import BlankPdfClient from './BlankPdfClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Blank PDF Maker Online — Create Empty PDF Pages'),
  description: buildSeoDescription('Create a blank PDF with 1 to 10,000 empty pages. Choose A4, Letter, Legal, A5, or A3, portrait or landscape, optional page numbers. 100% browser-based — no upload, no signup.'),
  keywords: [
    'blank pdf',
    'empty pdf',
    'create blank pdf',
    'make empty pdf pages',
    'blank pdf maker',
    'pdf with blank pages',
    'a4 blank pdf',
    'add blank pages to pdf',
    'blank page pdf generator',
    'empty pdf file online',
    'blank pdf for notes',
    'printable blank pdf',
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
    canonical: 'https://qrendless.pro/blank-pdf/',
    languages: {
      en: 'https://qrendless.pro/blank-pdf/',
      'x-default': 'https://qrendless.pro/blank-pdf/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Blank PDF Maker Online — Create Empty PDF Pages'),
    description: buildSeoDescription('Create a blank PDF with 1 to 10,000 empty pages. A4, Letter, Legal, A5, or A3. Portrait or landscape. 100% browser-based, no signup.'),
    url: 'https://qrendless.pro/blank-pdf/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Blank PDF Maker — Create Empty PDF Pages | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Blank PDF Maker Online — Create Empty PDF Pages'),
    description: buildSeoDescription('Create a blank PDF with 1 to 10,000 empty pages. 100% browser-based, no upload, no signup.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Blank PDF Maker',
  description:
    'Free online blank PDF maker. Create a PDF with 1 to 10,000 empty pages at exact sizes — A4, Letter, Legal, A5, or A3 — in portrait or landscape, with optional bottom-center page numbers. 100% browser-based using pdf-lib — no upload, no signup, no watermark.',
  url: 'https://qrendless.pro/blank-pdf/',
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
    'Create 1 to 10,000 blank pages in one PDF',
    'Exact page sizes: A4, Letter, Legal, A5, A3',
    'Portrait or landscape orientation',
    'Optional bottom-center page numbers',
    'Live preview of the page layout',
    'Tiny file size — empty pages cost almost nothing',
    'Built with pdf-lib in your browser',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the blank PDF maker free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no limit on how many files you make.',
      },
    },
    {
      '@type': 'Question',
      name: 'What can I use blank PDF pages for?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Printer tests, notebooks and journals, sketching canvases you import into drawing apps, spare pages for signatures or stamps, or padding a document to a fixed page count.',
      },
    },
    {
      '@type': 'Question',
      name: 'How many pages can I create at once?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Up to 10,000 blank pages in a single PDF. The file is built in seconds because empty pages are tiny — 100 A4 pages are only a few kilobytes.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is anything uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The PDF is built inside your browser with pdf-lib. Nothing is uploaded, nothing is stored, nothing is tracked.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Blank PDF Maker', item: 'https://qrendless.pro/blank-pdf/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Blank PDF Maker — Create Empty PDF Pages',
  description:
    'Create a blank PDF with 1 to 10,000 empty pages. A4, Letter, Legal, A5, or A3. Portrait or landscape, optional page numbers. 100% browser-based, no signup.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function BlankPdfPage() {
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
      <BlankPdfClient />
    </>
  );
}
