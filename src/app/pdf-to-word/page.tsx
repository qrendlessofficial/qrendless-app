import type { Metadata } from 'next';
import PdfToWordClient from './PdfToWordClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF to Word Converter Online — Editable DOCX'),
  description: buildSeoDescription('Convert any PDF to an editable Word document (.docx). Paragraphs, headings, and page breaks are kept. Opens in Word, Google Docs, and LibreOffice. 100% browser-based, no signup, no upload.'),
  keywords: [
    'pdf to word',
    'pdf to docx',
    'convert pdf to word',
    'pdf to word converter',
    'pdf to word free',
    'pdf to editable word',
    'pdf to word online',
    'word converter pdf',
    'pdf to microsoft word',
    'pdf to google docs',
    'edit pdf in word',
    'browser pdf to word',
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
    canonical: 'https://qrendless.pro/pdf-to-word/',
    languages: {
      en: 'https://qrendless.pro/pdf-to-word/',
      'x-default': 'https://qrendless.pro/pdf-to-word/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF to Word Converter Online — Editable DOCX'),
    description: buildSeoDescription('Convert any PDF to an editable Word document (.docx). Paragraphs, headings, and page breaks are kept. 100% browser-based, no upload, no signup.'),
    url: 'https://qrendless.pro/pdf-to-word/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF to Word Converter — Editable DOCX | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF to Word Converter Online — Editable DOCX'),
    description: buildSeoDescription('Convert any PDF to an editable Word document. Paragraphs and headings kept. 100% browser-based — the PDF is never uploaded.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF to Word',
  description:
    'Free online PDF to Word converter. Turns a PDF into an editable .docx file with paragraphs, headings, and page breaks. Opens in Microsoft Word, Google Docs, LibreOffice, and Apple Pages. 100% browser-based — no upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-to-word/',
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
    'Real .docx output editable in Word and Google Docs',
    'Paragraphs reconstructed from positioned text',
    'Automatic heading detection (can be turned off)',
    'One Word page per PDF page',
    'Word, paragraph, and heading statistics',
    'Scanned PDFs detected with a clear OCR hint',
    '100% browser-based using pdf.js and docx',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF to Word tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How close is the Word file to the original layout?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The text, paragraph structure, headings, and page breaks are preserved, and the file is fully editable. Complex multi-column layouts are flattened to one column, and images are not embedded. For pixel-perfect copies, keep the PDF; for editing, this is the fastest path.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I convert a scanned PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Scanned pages are pictures of text, so there is nothing to convert. Run the PDF through the OCR tool first to add a text layer, then convert to Word.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the .docx open in Google Docs?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The file is a standard .docx that opens in Microsoft Word, Google Docs, LibreOffice, and Apple Pages.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Conversion runs in your browser. The PDF is never uploaded, stored, or tracked.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF to Word', item: 'https://qrendless.pro/pdf-to-word/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF to Word Converter — Editable DOCX',
  description:
    'Convert any PDF to an editable Word document (.docx). Paragraphs, headings, and page breaks are kept. 100% browser-based, no signup, no upload.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfToWordPage() {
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
      <PdfToWordClient />
    </>
  );
}
