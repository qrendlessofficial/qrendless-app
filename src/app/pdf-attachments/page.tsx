import type { Metadata } from 'next';
import PdfAttachmentsClient from './PdfAttachmentsClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Attachments Tool — Add, Download or Remove Embedded Files'),
  description: buildSeoDescription('See every file embedded inside a PDF, download any attachment to your device, attach new files of any type, or strip all attachments out in one click. 100% browser-based — nothing is uploaded, no signup, no watermark.'),
  keywords: [
    'pdf attachments',
    'add attachment to pdf',
    'extract pdf attachments',
    'download embedded files pdf',
    'remove attachments from pdf',
    'pdf embedded files',
    'attach file to pdf online',
    'pdf file attachment extractor',
    'delete pdf attachments',
    'view pdf attachments',
    'embed files in pdf',
    'pdf portfolio files',
    'browser-based pdf attachment tool',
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
    canonical: 'https://qrendless.pro/pdf-attachments/',
    languages: {
      en: 'https://qrendless.pro/pdf-attachments/',
      'x-default': 'https://qrendless.pro/pdf-attachments/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Attachments Tool — Add, Download or Remove Embedded Files'),
    description: buildSeoDescription('See every file embedded inside a PDF, download any attachment, attach new files, or strip them all out. 100% browser-based, no signup, no upload.'),
    url: 'https://qrendless.pro/pdf-attachments/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Attachments Tool — Add, Download or Remove Embedded Files | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Attachments Tool — Add, Download or Remove Embedded Files'),
    description: buildSeoDescription('See, download, add or remove the files embedded inside a PDF. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Attachments Tool',
  description:
    'Free online PDF attachments manager. Lists every file embedded inside your PDF, lets you download each one to your device, queue new files of any type to attach, or strip all attachments out in one click. Saves a standard PDF with embedded files that readers like Acrobat show in the attachments panel. 100% browser-based using pdf.js and pdf-lib — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-attachments/',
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
    'List every file embedded inside a PDF',
    'Download any attachment straight to your device',
    'Attach new files of any type — XML, CSV, spreadsheets, images, anything',
    'Remove all embedded files in one click',
    'Keeps the pages, text and look of the PDF untouched',
    'Attachments ride along inside the PDF when you share it',
    '100% browser-based using pdf.js and pdf-lib',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'What are PDF attachments?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Attachments are whole files that ride along inside a PDF — like email attachments. Spreadsheets, XML data, source documents or images can be embedded in the file, and readers like Adobe Acrobat show them in the attachments side panel. The visible pages never change.',
      },
    },
    {
      '@type': 'Question',
      name: 'Which file types can I attach to a PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Any file type. The tool embeds the raw bytes with a sensible MIME type guessed from the extension — spreadsheets, CSVs, XML, images, ZIPs, whatever you need. The PDF standard does not restrict embedded file types.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will people who receive my PDF see the attachments?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, in readers that support attachments — Adobe Acrobat and most desktop readers show an attachments panel. Some minimal mobile viewers ignore them, but the files stay inside the PDF and any standard reader can extract them.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does removing attachments change how the pages look?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Only the embedded file entries are deleted. Pages, text, images, links and form fields are untouched — the document looks exactly the same.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF and your attachments never leave your device. All listing, embedding and saving happens inside your browser using pdf.js and pdf-lib. There is no upload, no server, and no copy of your files saved anywhere.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Attachments', item: 'https://qrendless.pro/pdf-attachments/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Attachments Tool — Add, Download or Remove Embedded Files',
  description:
    'See every file embedded inside a PDF, download any attachment, attach new files, or strip them all out. 100% browser-based, no signup, no upload.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfAttachmentsPage() {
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
      <PdfAttachmentsClient />
    </>
  );
}
