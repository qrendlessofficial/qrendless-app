import type { Metadata } from 'next';
import PdfCompressorClient from './PdfCompressorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Compressor Online — Reduce PDF File Size | QREndless'),
  description: buildSeoDescription('Free online PDF compressor. Reduce PDF file size in your browser. Pick Extreme, Recommended, or Less compression. No signup, no watermark, no upload — 100% browser-based with pdf-lib.'),
  keywords: [
    'pdf compressor',
    'compress pdf online',
    'free pdf compressor',
    'online pdf compressor',
    'reduce pdf size',
    'shrink pdf',
    'compress pdf file',
    'pdf size reducer',
    'make pdf smaller',
    'compress pdf free',
    'pdf optimizer',
    'pdf file size reducer online',
    'compress pdf without losing quality',
    'reduce pdf file size online',
    'compress pdf to email',
    'pdf compressor no signup',
    'browser-based pdf compressor',
    'free pdf size reducer',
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
    canonical: 'https://qrendless.pro/pdf-compressor/',
    languages: {
      en: 'https://qrendless.pro/pdf-compressor/',
      'x-default': 'https://qrendless.pro/pdf-compressor/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Compressor Online — Reduce PDF File Size | QREndless'),
    description: buildSeoDescription('Free online PDF compressor. Reduce PDF file size in your browser. Three compression levels. 100% browser-based with pdf-lib — no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-compressor/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Compressor — Reduce PDF File Size | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Compressor Online — Reduce PDF File Size | QREndless'),
    description: buildSeoDescription('Free online PDF compressor. Reduce PDF size in your browser. Three levels. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Compressor',
  description:
    'Free online PDF compressor. Reduce PDF file size by re-saving the PDF with compressed object streams and a compact cross-reference table. Three compression levels: Extreme, Recommended, Less. 100% browser-based using pdf-lib — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-compressor/',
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
    'Reduce PDF file size in your browser',
    'Three compression levels: Extreme, Recommended, Less',
    'Re-saves PDF with compressed object streams',
    'Shows original and compressed file size',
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
      name: 'Is the PDF compressor free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Compress one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF compressor work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF in your browser using the pdf-lib JavaScript library. It then re-saves the PDF using compressed object streams and a compact cross-reference table. This removes redundant objects and can shrink the file. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All compression happens inside your browser using the pdf-lib library. There is no upload, no server copy of your file saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between Extreme, Recommended, and Less?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Extreme re-saves the PDF with compressed object streams and also strips extra metadata (Producer, Creator, Trapped) for the smallest file. Recommended re-saves with compressed object streams but keeps the metadata. Less re-saves without object streams — the smallest savings but the safest if a PDF has unusual objects.',
      },
    },
    {
      '@type': 'Question',
      name: 'How much can the PDF size be reduced?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'It depends on how the original PDF was made. PDFs exported from Word, PowerPoint, or a scanner often shrink a lot. PDFs already saved with compressed object streams may only shrink a little. You will see the original and the compressed size before you download.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does compression reduce PDF quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. This tool does not recompress images or rewrite text. It only re-saves the PDF structure using compressed object streams. The visible content — text, fonts, and images — stays exactly the same as the original.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I compress a password-protected PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then compress that copy here.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the maximum PDF size I can compress?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'There is no hard limit set by the tool. The limit is your device memory. Most modern phones and laptops can handle PDFs up to about 100 MB. Very large PDFs may take longer to process and may use a lot of memory while loading.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Compressor', item: 'https://qrendless.pro/pdf-compressor/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Compressor — Reduce PDF File Size',
  description:
    'Free online PDF compressor. Reduce PDF size in your browser. Three compression levels. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfCompressorPage() {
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
      <PdfCompressorClient />
    </>
  );
}
