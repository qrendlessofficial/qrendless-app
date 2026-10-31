import type { Metadata } from 'next';
import PdfPageRemoverClient from './PdfPageRemoverClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Page Remover Online — Delete Pages from PDF | QREndless'),
  description: buildSeoDescription('Free online PDF page remover. Delete one or many pages from a PDF in your browser. See page thumbnails, click the pages to remove, download the trimmed PDF. No signup, no watermark, no server upload — 100% browser-based with pdf-lib.'),
  keywords: [
    'pdf page remover',
    'remove pages from pdf',
    'delete pdf pages',
    'remove pdf pages online',
    'free pdf page remover',
    'delete pages from pdf',
    'pdf page delete',
    'remove pages pdf',
    'pdf page remover online',
    'delete specific pdf pages',
    'pdf page remover free',
    'remove blank pages from pdf',
    'trim pdf pages',
    'cut pdf pages',
    'remove last page from pdf',
    'pdf page remover no signup',
    'pdf page remover browser based',
    'remove middle pages from pdf',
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
    canonical: 'https://qrendless.pro/pdf-page-remover/',
    languages: {
      en: 'https://qrendless.pro/pdf-page-remover/',
      'x-default': 'https://qrendless.pro/pdf-page-remover/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Page Remover Online — Delete Pages from PDF | QREndless'),
    description: buildSeoDescription('Free online PDF page remover. Delete pages from a PDF in your browser. See thumbnails, click the pages to remove. 100% browser-based with pdf-lib — no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-page-remover/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Page Remover — Delete Pages from PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Page Remover Online — Delete Pages from PDF | QREndless'),
    description: buildSeoDescription('Free online PDF page remover. Delete pages from a PDF in your browser. See thumbnails first. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Page Remover',
  description:
    'Free online PDF page remover. Upload a PDF, see thumbnails of every page, click the pages you want to delete, then download a new PDF without those pages. 100% browser-based using pdf-lib — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-page-remover/',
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
    'Delete one or many pages from a PDF',
    'See page thumbnails before deleting',
    'Click a page to mark it for removal',
    'Keeps the rest of the pages in order',
    'Works on any PDF size',
    '100% browser-based using pdf-lib',
    'No signup, no watermark, no server upload',
    'Works on phone, tablet, and desktop',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF page remover free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Delete pages from one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF page remover work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. You see thumbnails of every page. You click the pages you want to delete. When you click Remove Pages, the tool calls pdfDoc.removePage(index) for each page you picked, then saves the new PDF. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All page removal happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I delete more than one page?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. You can click as many pages as you want. The tool will remove every page you marked, all in one pass. The remaining pages keep their original order.',
      },
    },
    {
      '@type': 'Question',
      name: 'What happens if I try to delete all pages?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'A PDF must have at least one page. If you mark every page for removal, the tool will warn you and stop. Pick at least one page to keep, then click Remove Pages again.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are the deleted pages really gone?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The new PDF you download is a fresh file that does not contain the pages you removed. If you want them back, just upload the original PDF again — the tool never changes your original file, only the new one you download.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will deleting pages reduce the file size?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Usually yes. Pages you remove also remove their text, images, and resources. A PDF with fewer pages is almost always smaller than the same PDF with more pages. The exact savings depend on what was on the removed pages.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I delete pages from a password-protected PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, then delete pages from that copy here.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Page Remover', item: 'https://qrendless.pro/pdf-page-remover/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Page Remover — Delete Pages from PDF',
  description:
    'Free online PDF page remover. Delete pages from a PDF in your browser. See thumbnails first. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfPageRemoverPage() {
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
      <PdfPageRemoverClient />
    </>
  );
}
