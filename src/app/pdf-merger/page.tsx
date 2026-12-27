import type { Metadata } from 'next';
import PdfMergerClient from './PdfMergerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Merger Online — Combine Multiple PDFs into One'),
  description: buildSeoDescription('Free online PDF merger. Combine multiple PDFs into one file in your browser. Reorder, add, or remove files. No signup, no watermark, no upload — 100% browser-based with pdf-lib.'),
  keywords: [
    'pdf merger',
    'merge pdf online',
    'free pdf merger',
    'online pdf merger',
    'combine pdf files',
    'merge pdfs into one',
    'combine pdf online',
    'pdf joiner',
    'join pdf files',
    'merge multiple pdfs',
    'pdf combiner',
    'combine pdf free',
    'merge pdf without losing quality',
    'pdf merge tool',
    'join pdf online',
    'merge pdf no signup',
    'browser-based pdf merger',
    'free pdf joiner',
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
    canonical: 'https://qrendless.pro/pdf-merger/',
    languages: {
      en: 'https://qrendless.pro/pdf-merger/',
      'x-default': 'https://qrendless.pro/pdf-merger/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Merger Online — Combine Multiple PDFs into One'),
    description: buildSeoDescription('Free online PDF merger. Combine multiple PDFs into one file in your browser. Reorder, add, or remove files. 100% browser-based — no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-merger/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Merger — Combine Multiple PDFs into One | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Merger Online — Combine Multiple PDFs into One'),
    description: buildSeoDescription('Free online PDF merger. Combine PDFs in your browser. Reorder files. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Merger',
  description:
    'Free online PDF merger. Combine multiple PDF files into one PDF in your browser. Reorder files before merging, add or remove files, then download one combined PDF. 100% browser-based using pdf-lib — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-merger/',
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
    'Combine multiple PDFs into one file',
    'Reorder files with up and down buttons',
    'Add or remove files at any time',
    'See page count and file size for each PDF',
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
      name: 'Is the PDF merger free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Merge two PDFs or twenty — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF merger work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads each PDF you add using the pdf-lib JavaScript library. It creates a new empty PDF, copies all pages from each file in the order you set, and saves the result as one combined PDF. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDFs never leave your device. All merging happens inside your browser using pdf-lib. There is no upload, no server, no copy of your files saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I reorder the PDFs before merging?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Use the up and down arrows next to each file in the list to change the order. The merged PDF will combine the files in the order shown on screen, top to bottom.',
      },
    },
    {
      '@type': 'Question',
      name: 'How many PDFs can I merge at once?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'There is no fixed limit. The limit is your device memory. Most phones and laptops can merge 20 to 50 PDFs at once. Very large or many large PDFs may take longer or use a lot of memory.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does merging reduce PDF quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Merging copies the pages as-is. The text, fonts, and images in each PDF stay exactly the same in the merged file. There is no recompression or quality loss.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I merge password-protected PDFs?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then merge that copy here.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the maximum PDF size I can merge?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Each file can be up to 100 MB, with a combined batch limit of 300 MB. This guard protects your browser tab from memory crashes — larger batches would exhaust device memory while merging. Split very large PDFs first, then merge the parts.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Merger', item: 'https://qrendless.pro/pdf-merger/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Merger — Combine Multiple PDFs into One',
  description:
    'Free online PDF merger. Combine multiple PDF files into one in your browser. Reorder, add, or remove files. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfMergerPage() {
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
      <PdfMergerClient />
    </>
  );
}
