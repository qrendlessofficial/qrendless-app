import type { Metadata } from 'next';
import PdfMetadataClient from './PdfMetadataClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Metadata Editor Online — Edit PDF Properties | QREndless'),
  description: buildSeoDescription('Free online PDF metadata editor. Edit title, author, subject, keywords, creator, producer, and creation date in your browser. See page count, file size, PDF version, and encrypted status. 100% browser-based with pdf-lib.'),
  keywords: [
    'pdf metadata editor',
    'edit pdf metadata online',
    'free pdf metadata editor',
    'edit pdf properties',
    'pdf title editor',
    'pdf author editor',
    'pdf subject editor',
    'pdf keywords editor',
    'change pdf metadata',
    'view pdf metadata',
    'edit pdf info',
    'pdf document properties editor',
    'pdf creation date editor',
    'pdf creator editor',
    'pdf producer editor',
    'browser-based pdf metadata',
    'online pdf info editor',
    'free pdf properties editor',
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
    canonical: 'https://qrendless.pro/pdf-metadata/',
    languages: {
      en: 'https://qrendless.pro/pdf-metadata/',
      'x-default': 'https://qrendless.pro/pdf-metadata/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Metadata Editor Online — Edit PDF Properties | QREndless'),
    description: buildSeoDescription('Free online PDF metadata editor. Edit title, author, subject, keywords, creator, producer, and creation date. 100% browser-based using pdf-lib — no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-metadata/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Metadata Editor — Edit PDF Properties | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Metadata Editor Online — Edit PDF Properties | QREndless'),
    description: buildSeoDescription('Free online PDF metadata editor. Edit title, author, subject, keywords, dates. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Metadata Editor',
  description:
    'Free online PDF metadata editor. Edit title, author, subject, keywords, creator, producer, and creation date in your browser. See page count, file size, PDF version, and encrypted status. 100% browser-based using pdf-lib — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-metadata/',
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
    'Edit PDF title, author, subject, keywords',
    'Edit creator, producer, and creation date',
    'See page count, file size, PDF version, encrypted status',
    '100% browser-based using pdf-lib',
    'No signup, no watermark, no server upload',
    'Drag-drop, click, or paste to upload',
    'Works on phone, tablet, and desktop',
    'Download PDF with updated metadata',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF metadata editor free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Edit one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF metadata editor work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It reads the current metadata (title, author, subject, keywords, creator, producer, creation date) and shows it in editable fields. You change what you want, click Update, and pdf-lib writes the new metadata into the PDF. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All metadata reading and writing happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What metadata fields can I edit?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can edit the title, author, subject, keywords (comma-separated), creator, producer, and creation date. The tool also shows read-only info: page count, file size, PDF version, and whether the PDF is encrypted. The read-only fields come from the PDF structure itself and cannot be changed by simple editing.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between Creator and Producer?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Creator is the original app that made the PDF (for example, "Microsoft Word" or "Adobe InDesign"). Producer is the library or engine that wrote the PDF file (for example, "pdf-lib" or "Adobe PDF Library"). Both are text fields that you can change to anything you like.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I format the keywords?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Type your keywords as a comma-separated list, like "invoice, 2025, q1, finance". The tool splits on commas and saves each item as one keyword in the PDF. Extra spaces around each item are trimmed automatically.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I clear metadata to make a PDF more private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Delete the text in any field you want to clear, then click Update Metadata. Empty fields are saved as empty strings. To also strip Producer and Creator, our PDF Compressor tool has an Extreme mode that removes these automatically — link in the related tools section.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I edit metadata on a password-protected PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool cannot open or write to password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then edit the metadata on that copy here.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Metadata Editor', item: 'https://qrendless.pro/pdf-metadata/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Metadata Editor — Edit PDF Properties',
  description:
    'Free online PDF metadata editor. Edit title, author, subject, keywords, creator, producer, and creation date. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfMetadataPage() {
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
      <PdfMetadataClient />
    </>
  );
}
