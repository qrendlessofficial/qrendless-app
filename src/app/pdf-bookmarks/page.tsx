import type { Metadata } from 'next';
import PdfBookmarksClient from './PdfBookmarksClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Bookmarks Editor — Add, Rename or Remove Bookmarks'),
  description: buildSeoDescription('Read, rename, reorder, nest or delete the bookmarks inside any PDF, then save a fresh outline that every reader shows in its sidebar. Two levels, page targets, full control. 100% browser-based — no signup, no upload, no watermark.'),
  keywords: [
    'pdf bookmarks editor',
    'add bookmarks to pdf',
    'edit pdf outline',
    'rename pdf bookmarks',
    'remove bookmarks from pdf',
    'pdf table of contents',
    'create pdf outline',
    'pdf bookmark maker',
    'nest pdf bookmarks',
    'delete pdf bookmarks',
    'pdf outline editor online',
    'add table of contents to pdf',
    'browser-based pdf bookmark tool',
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
    canonical: 'https://qrendless.pro/pdf-bookmarks/',
    languages: {
      en: 'https://qrendless.pro/pdf-bookmarks/',
      'x-default': 'https://qrendless.pro/pdf-bookmarks/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Bookmarks Editor — Add, Rename or Remove Bookmarks'),
    description: buildSeoDescription('Read, rename, reorder, nest or delete the bookmarks inside any PDF, then save a fresh outline for every reader sidebar. 100% browser-based, no signup, no upload.'),
    url: 'https://qrendless.pro/pdf-bookmarks/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Bookmarks Editor — Add, Rename or Remove Bookmarks | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Bookmarks Editor — Add, Rename or Remove Bookmarks'),
    description: buildSeoDescription('Add, rename, nest or remove the bookmarks inside any PDF. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Bookmarks Editor',
  description:
    'Free online PDF bookmarks editor. Reads the outline stored inside your PDF, shows every bookmark with its target page, and lets you rename entries, fix page numbers, reorder with one click, indent items under a parent, add new bookmarks or delete old ones. Saving writes a standard /Outlines tree that Acrobat, Preview and every major reader show in the sidebar. 100% browser-based using pdf.js and pdf-lib — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-bookmarks/',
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
    'Read the bookmarks (outline) already inside a PDF',
    'Rename any bookmark inline with the pencil button',
    'Fix or set the target page of every bookmark',
    'Reorder bookmarks up and down with one click',
    'Nest bookmarks one level under a parent entry',
    'Add new bookmarks and delete old ones',
    'Saves a standard outline that every PDF reader shows',
    'Handles up to two outline levels — top level and indented',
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
      name: 'What are bookmarks in a PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Bookmarks (also called the outline) are the clickable table of contents that PDF readers show in a sidebar. Each entry jumps straight to a page. They are stored inside the PDF file itself, so they travel with the document.',
      },
    },
    {
      '@type': 'Question',
      name: 'My PDF has no bookmarks — can I add them?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The editor starts with an empty list and an "Add bookmark" button. Add one entry per section, set its title and page number, and save — your PDF gets a proper clickable table of contents.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I nest bookmarks under other bookmarks?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, one level deep. Switch an entry from "Top level" to "Indented" and it nests under the bookmark above it — the classic Chapters and Sections structure readers show as a tree.',
      },
    },
    {
      '@type': 'Question',
      name: 'A bookmark shows "?" as its page — what does that mean?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'That bookmark pointed to a named destination or an external web link, which has no simple page number. Type the right page number yourself, or delete the entry. Entries left without a page jump to page 1 when saved.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the bookmarks show up in every PDF reader?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The tool writes a standard outline tree — the same structure Acrobat, Preview, Chrome, Firefox and phone readers all read. Some viewers hide the sidebar until you open it, but the bookmarks are there.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All reading and saving happens inside your browser using pdf.js and pdf-lib. There is no upload, no server, and no copy of your file saved anywhere.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Bookmarks Editor', item: 'https://qrendless.pro/pdf-bookmarks/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Bookmarks Editor — Add, Rename or Remove Bookmarks',
  description:
    'Read, rename, reorder, nest or delete the bookmarks inside any PDF, then save a fresh outline for every reader sidebar. 100% browser-based, no signup, no upload.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfBookmarksPage() {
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
      <PdfBookmarksClient />
    </>
  );
}
