import type { Metadata } from 'next';
import PdfSanitizeClient from './PdfSanitizeClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Sanitizer — Remove Hidden Information & Metadata'),
  description: buildSeoDescription('Inspect any PDF for hidden data — metadata, comments, embedded files, JavaScript, automatic actions, thumbnails — then remove only what you approve. 100% browser-based, no signup, no upload.'),
  keywords: [
    'pdf sanitizer',
    'remove metadata from pdf',
    'remove hidden information pdf',
    'clean pdf metadata',
    'remove javascript from pdf',
    'pdf privacy tool',
    'strip pdf metadata',
    'remove pdf attachments',
    'sanitize pdf online',
    'pdf metadata cleaner',
    'scrub pdf data',
    'pdf hidden data remover',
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
    canonical: 'https://qrendless.pro/pdf-sanitize/',
    languages: {
      en: 'https://qrendless.pro/pdf-sanitize/',
      'x-default': 'https://qrendless.pro/pdf-sanitize/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Sanitizer — Remove Hidden Information & Metadata'),
    description: buildSeoDescription('Inspect any PDF for hidden data — metadata, comments, attachments, scripts — then remove only what you approve. 100% browser-based, no upload, no signup.'),
    url: 'https://qrendless.pro/pdf-sanitize/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Sanitizer — Remove Hidden Information | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Sanitizer — Remove Hidden Information & Metadata'),
    description: buildSeoDescription('Inspect any PDF for hidden data, then remove only what you approve. 100% browser-based — the PDF is never uploaded.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Sanitizer',
  description:
    'Free online PDF sanitizer. Inspects a PDF for hidden information — document metadata, annotations, embedded files, document-level JavaScript, automatic actions, and page thumbnails — then removes only the categories you approve, with a per-category removal report. 100% browser-based using pdf-lib — no upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-sanitize/',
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
    'Inspect-before-clean summary with counts',
    'Metadata: author, title, subject, keywords, producer, creator',
    'Annotations: comments, highlights, notes',
    'Embedded files and document JavaScript',
    'Automatic document and page actions',
    'Stored page thumbnails',
    'Per-category approval checkboxes',
    'Per-category removal report after saving',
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
      name: 'Is the PDF sanitizer free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Clean one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'What hidden information does it find?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Document metadata (author, title, subject, keywords, producer, creator), annotations such as comments and highlights, embedded files, document-level JavaScript, automatic document and page actions, and page thumbnails.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is redaction the same as sanitizing?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Sanitizing removes hidden data. To permanently hide visible text or images, use the PDF Redact tool — it covers and removes content pixel-deep.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will sanitizing break my PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Every removal is done with safe, targeted pdf-lib operations and wrapped in protective error handling. The rest of the document — text, images, pages, and fonts — is untouched.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Inspection and cleaning run in your browser. The PDF is never uploaded, stored, or tracked.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Sanitizer', item: 'https://qrendless.pro/pdf-sanitize/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Sanitizer — Remove Hidden Information',
  description:
    'Inspect any PDF for hidden data — metadata, comments, attachments, scripts — then remove only what you approve. 100% browser-based, no signup, no upload.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfSanitizePage() {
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
      <PdfSanitizeClient />
    </>
  );
}
