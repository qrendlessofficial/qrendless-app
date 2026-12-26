import type { Metadata } from 'next';
import PdfOcrClient from './PdfOcrClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF OCR Online — Make Scanned PDFs Searchable'),
  description: buildSeoDescription('Run OCR on scanned PDFs in your browser and download a searchable PDF, plain text, or both. Skip pages that already have text. 100% private — no signup, no upload, no watermark.'),
  keywords: [
    'pdf ocr',
    'pdf ocr online free',
    'make scanned pdf searchable',
    'searchable pdf converter',
    'ocr pdf to text',
    'recognize text in pdf',
    'scanned pdf to searchable pdf',
    'pdf text recognition',
    'extract text from scanned pdf',
    'pdf ocr no upload',
    'browser-based pdf ocr',
    'tesseract pdf ocr online',
    'convert scan to searchable pdf',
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
    canonical: 'https://qrendless.pro/pdf-ocr/',
    languages: {
      en: 'https://qrendless.pro/pdf-ocr/',
      'x-default': 'https://qrendless.pro/pdf-ocr/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF OCR Online — Make Scanned PDFs Searchable'),
    description: buildSeoDescription('Run OCR on scanned PDFs in your browser. Download a searchable PDF, plain text, or both. 100% private — no upload.'),
    url: 'https://qrendless.pro/pdf-ocr/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF OCR — Make Scanned PDFs Searchable | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF OCR Online — Make Scanned PDFs Searchable'),
    description: buildSeoDescription('Run OCR on scanned PDFs in your browser. Searchable PDF or plain text output. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF OCR — Make Scanned PDFs Searchable',
  description:
    'Free online PDF OCR tool. Reads scanned pages at high resolution with tesseract.js, skips pages that already have a text layer, and builds a searchable PDF with an invisible text layer — plus a plain text export or a ZIP of both. Six languages, page ranges, average confidence reporting. 100% browser-based — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-ocr/',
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
    'Read scanned pages and add an invisible, selectable text layer',
    'Searchable PDF keeps the original page image untouched',
    'Plain text (.txt) export, page-separated with blank lines',
    'Or both files packed into one ZIP archive',
    'Six languages: English, Spanish, French, German, Portuguese, Italian',
    'Run OCR on all pages or a range like 1-5, 8',
    'Skip pages that already have text — copied unchanged',
    'Average confidence score and low-confidence word count',
    '100% browser-based using tesseract.js, pdf.js and pdf-lib',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'What is OCR?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'OCR stands for Optical Character Recognition. It reads the letters in a picture of a page and turns them into real, selectable text. Scanned PDFs are pictures — OCR adds the text layer they are missing.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. The OCR engine and its language data are downloaded to your browser on first use, and your page images are read locally. There is no upload, no server, and no copy of your file saved anywhere.',
      },
    },
    {
      '@type': 'Question',
      name: 'Which languages are supported?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'English, Spanish, French, German, Portuguese, and Italian. Pick the language that matches the printed text in your PDF for the best accuracy.',
      },
    },
    {
      '@type': 'Question',
      name: 'What happens to pages that already have text?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'They are skipped and copied into the result unchanged. Digital PDFs already carry a text layer, so OCR would only waste time. With "Skip pages that already have text" on, only real scanned pages are processed.',
      },
    },
    {
      '@type': 'Question',
      name: 'How can I improve the accuracy?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Start with clean, straight scans at around 300 DPI. Straighten tilted pages, avoid shadows and blur, and pick the correct language. The results panel shows an average confidence score so you can spot weak pages.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why is internet needed the first time?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The OCR engine and the language file (about 10-15 MB) load from a public CDN on first use. After that your browser caches them, so later runs are faster and no re-download is needed.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF OCR', item: 'https://qrendless.pro/pdf-ocr/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF OCR — Make Scanned PDFs Searchable',
  description:
    'Run OCR on scanned PDFs in your browser and download a searchable PDF, plain text, or both. Skip pages that already have text. 100% private — no signup, no upload, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfOcrPage() {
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
      <PdfOcrClient />
    </>
  );
}
