import type { Metadata } from 'next';
import PdfImageExtractClient from './PdfImageExtractClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Image Extractor Online — Pull Images from PDF'),
  description: buildSeoDescription('Extract every embedded image from a PDF at original quality — photos, logos, charts. ZIP download, PNG or JPEG. 100% browser-based, no signup, no upload, no watermark.'),
  keywords: [
    'pdf image extractor',
    'extract images from pdf',
    'export pdf images',
    'pdf to images',
    'get pictures from pdf',
    'pdf image export online',
    'extract photos from pdf',
    'pdf embedded images',
    'save images from pdf',
    'pdf image extraction tool',
    'extract logo from pdf',
    'pdf image ripper',
    'browser-based pdf image extractor',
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
    canonical: 'https://qrendless.pro/pdf-image-extract/',
    languages: {
      en: 'https://qrendless.pro/pdf-image-extract/',
      'x-default': 'https://qrendless.pro/pdf-image-extract/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Image Extractor Online — Pull Images from PDF'),
    description: buildSeoDescription('Extract every embedded image from a PDF at original quality. ZIP download, PNG or JPEG. 100% browser-based, no signup, no upload.'),
    url: 'https://qrendless.pro/pdf-image-extract/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Image Extractor — Pull Images from PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Image Extractor Online — Pull Images from PDF'),
    description: buildSeoDescription('Extract every embedded image from a PDF at original quality. ZIP download. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Image Extractor',
  description:
    'Free online PDF image extractor. Walks every page of your PDF, decodes each embedded image at its original pixel size, dedupes repeats, and packs everything into one ZIP with a gallery preview. PNG or JPEG output. 100% browser-based using pdf.js and JSZip — no server upload, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-image-extract/',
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
    'Extract every embedded image from any PDF',
    'Original pixel quality — not screenshots',
    'PNG (lossless) or JPEG (smaller) output',
    'Skip tiny icons and decorations (optional)',
    'Duplicate detection — reused images saved once',
    'Limit extraction to specific pages like 1-5, 8',
    'Gallery preview before download',
    'All images in one ZIP archive',
    '100% browser-based using pdf.js and JSZip',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF image extractor free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Extract from one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are the extracted images re-compressed or screenshots?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The images are decoded exactly as the PDF stores them. A screenshot would capture what the page looks like on screen; extraction gives you the real embedded image file at its true pixel size.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why did I get fewer images than I expected?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Two common reasons: "Skip tiny images" filters small icons, and repeated images are saved once. Also, some PDFs draw pictures as vector graphics or text — those are not images and cannot be extracted.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All extraction happens inside your browser using pdf.js and JSZip. There is no upload, no server, and no copy of your file saved anywhere.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Image Extractor', item: 'https://qrendless.pro/pdf-image-extract/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Image Extractor — Pull Images from PDF',
  description:
    'Extract every embedded image from a PDF at original quality — photos, logos, charts. ZIP download, PNG or JPEG. 100% browser-based, no signup, no upload.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfImageExtractPage() {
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
      <PdfImageExtractClient />
    </>
  );
}
