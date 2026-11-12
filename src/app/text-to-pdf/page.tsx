import type { Metadata } from 'next';
import TextToPdfClient from './TextToPdfClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Text to PDF Converter Online — Turn Plain Text Into a PDF'),
  description: buildSeoDescription('Paste any text and turn it into a clean, printable PDF. Pick page size, font, margins, line spacing, page numbers, and a title. 100% browser-based — no upload, no signup.'),
  keywords: [
    'text to pdf',
    'txt to pdf',
    'convert text to pdf',
    'text to pdf converter',
    'plain text to pdf',
    'create pdf from text',
    'notepad to pdf',
    'txt file to pdf',
    'make pdf from notes',
    'text document to pdf',
    'free text to pdf online',
    'paste text to pdf',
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
    canonical: 'https://qrendless.pro/text-to-pdf/',
    languages: {
      en: 'https://qrendless.pro/text-to-pdf/',
      'x-default': 'https://qrendless.pro/text-to-pdf/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Text to PDF Converter Online — Turn Plain Text Into a PDF'),
    description: buildSeoDescription('Paste any text and turn it into a clean, printable PDF. Page size, font, margins, spacing, page numbers, title. 100% browser-based, no signup.'),
    url: 'https://qrendless.pro/text-to-pdf/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Text to PDF — Turn Plain Text Into a PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Text to PDF Converter Online — Turn Plain Text Into a PDF'),
    description: buildSeoDescription('Paste any text and turn it into a clean, printable PDF. 100% browser-based, no upload, no signup.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Text to PDF Converter',
  description:
    'Free online text to PDF converter. Paste text or load a .txt file, choose page size (A4, Letter, Legal, A5), orientation, font (Helvetica, Times Roman, Courier), font size, margins, line spacing, page numbers, and a title. Real selectable text with proper word wrap. 100% browser-based using pdf-lib — no upload, no signup, no watermark.',
  url: 'https://qrendless.pro/text-to-pdf/',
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
    'Turn pasted text or .txt files into a PDF',
    'Real selectable text — not screenshots',
    'A4, Letter, Legal, or A5 page size',
    'Portrait or landscape orientation',
    'Helvetica, Times Roman, or Courier fonts',
    'Font size from 8 to 24 pt',
    'Narrow, normal, or wide margins',
    'Line spacing 1.0, 1.15, or 1.5',
    'Optional page numbers and first-page title',
    '100% browser-based — text never uploaded',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the text to PDF converter free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one note or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'Which characters and languages work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The built-in PDF fonts (Helvetica, Times Roman, Courier) cover English and most European languages (the WinAnsi set). Characters they cannot draw — emoji, Chinese, Arabic, and similar — are replaced with "?" so the PDF always builds cleanly.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why does the layout look different from my text editor?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The PDF uses real fonts and real word wrap. Lines break where they fit on the page for your chosen font, size, margins, and line spacing — not where your editor broke them. That is what makes the text selectable and searchable in the PDF.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my text uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your text never leaves your device. The PDF is built inside your browser with pdf-lib. There is no upload, no server, and no copy saved anywhere. 100% private.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Text to PDF', item: 'https://qrendless.pro/text-to-pdf/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Text to PDF — Turn Plain Text Into a PDF',
  description:
    'Paste text or load a .txt file and turn it into a clean PDF. Page size, font, margins, spacing, page numbers, and title. 100% browser-based, no signup, no upload.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function TextToPdfPage() {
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
      <TextToPdfClient />
    </>
  );
}
