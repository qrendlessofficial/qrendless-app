import type { Metadata } from 'next';
import PdfSplitterClient from './PdfSplitterClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Splitter Online — Extract Pages from PDF'),
  description: buildSeoDescription('Free online PDF splitter. Split a PDF by page ranges, into individual pages, or every N pages. Download as ZIP. No signup, no watermark, no upload — 100% browser-based with pdf-lib and JSZip.'),
  keywords: [
    'pdf splitter',
    'split pdf online',
    'free pdf splitter',
    'online pdf splitter',
    'extract pages from pdf',
    'split pdf into pages',
    'pdf page extractor',
    'divide pdf',
    'split pdf by pages',
    'pdf separator',
    'break pdf apart',
    'split pdf free',
    'pdf page ranges',
    'extract page from pdf',
    'split pdf no signup',
    'browser-based pdf splitter',
    'free pdf page extractor',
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
    canonical: 'https://qrendless.pro/pdf-splitter/',
    languages: {
      en: 'https://qrendless.pro/pdf-splitter/',
      'x-default': 'https://qrendless.pro/pdf-splitter/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Splitter Online — Extract Pages from PDF'),
    description: buildSeoDescription('Free online PDF splitter. Split by page ranges, individual pages, or every N pages. Download as ZIP. 100% browser-based — no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-splitter/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Splitter — Extract Pages from PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Splitter Online — Extract Pages from PDF'),
    description: buildSeoDescription('Free online PDF splitter. Split by ranges or individual pages. ZIP download. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Splitter',
  description:
    'Free online PDF splitter. Split a PDF by page ranges (e.g. 1-3, 5-7, 10), into individual pages (one PDF per page), or every N pages. Download all splits as a single ZIP. 100% browser-based using pdf-lib and JSZip — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-splitter/',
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
    'Split PDF by page ranges (e.g. 1-3, 5-7, 10)',
    'Split into individual pages — one PDF per page',
    'Split every N pages — chunks of N pages each',
    'Download all splits as one ZIP archive',
    '100% browser-based using pdf-lib and JSZip',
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
      name: 'Is the PDF splitter free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Split one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF splitter work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF using the pdf-lib JavaScript library. It reads the page count, then splits the PDF into smaller PDFs based on your settings — page ranges, one page per file, or chunks of N pages. Each split is zipped with JSZip so you download one ZIP archive.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All splitting happens inside your browser using pdf-lib and JSZip. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What are page ranges?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'A page range tells the tool which pages to put in each split. For example, 1-3 means pages 1 through 3. 5-7 means pages 5 through 7. A single number like 10 means just page 10. You can mix them: 1-3, 5-7, 10 creates three splits.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I split every page into its own PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick the "Split into individual pages" option. The tool will create one small PDF for each page of your PDF. For a 10-page PDF you get 10 small PDFs, all in one ZIP.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I split every N pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick the "Split every N pages" option and type a number N. The tool will create a new split every N pages. For a 10-page PDF with N=3 you get 4 splits: pages 1-3, 4-6, 7-9, and 10.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I split a PDF by file size (KB or MB)?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Open the Size tab and type the maximum size per file — switch between KB and MB with the toggle, or tap − / + to step the value up and down. The tool measures the real size of every page in your browser, groups pages so each file stays under your limit, and shows a live preview of the exact files before you split. If the PDF is already smaller than your limit, the tool tells you instead of splitting.',
      },
    },
    {
      '@type': 'Question',
      name: 'What does the Smart split option do?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Smart finds natural split points for you — no numbers to type. It reads the text of every page in your browser and starts a new file wherever a new document or section begins: repeating first-line headers (invoice or receipt batches), chapter or section headings like "Chapter 2" or "1. Introduction", and blank separator pages. It shows you a preview of what it found before you download; if no structure is found, it tells you and suggests Custom ranges or Fixed chunks instead.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does splitting reduce PDF quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Splitting copies pages as-is into new PDFs. The text, fonts, and images stay exactly the same as the original. There is no recompression or quality loss.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I split a password-protected PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then split that copy here.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Splitter', item: 'https://qrendless.pro/pdf-splitter/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Splitter — Extract Pages from PDF',
  description:
    'Free online PDF splitter. Split by page ranges, individual pages, or every N pages. Download as ZIP. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfSplitterPage() {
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
      <PdfSplitterClient />
    </>
  );
}
