import type { Metadata } from 'next';
import ImageCompressorClient from './ImageCompressorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image Compressor — Compress JPG, PNG to Target KB'),
  description: buildSeoDescription('Compress images online free. Hit an exact KB target or pick quality. JPG, PNG, WebP, GIF, BMP, TIFF, AVIF, SVG, ICO, HEIC in — batch, ZIP, no upload.'),
  keywords: [
    'image compressor',
    'compress image online',
    'compress jpg',
    'compress png',
    'compress jpeg to 100kb',
    'compress image to 200kb',
    'reduce image file size',
    'photo compressor online free',
    'image size reducer',
    'compress webp',
    'bulk image compressor',
    'batch image compression',
    'shrink image size',
    'picture compressor kb',
    'compress photo without losing quality',
    'image optimizer free',
    'no upload image compressor',
    'browser image compression',
    'compress images offline',
    'free image compressor no signup',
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
    canonical: 'https://qrendless.pro/image-compressor/',
    languages: {
      en: 'https://qrendless.pro/image-compressor/',
      'x-default': 'https://qrendless.pro/image-compressor/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image Compressor — Compress JPG, PNG to an Exact KB Target'),
    description: buildSeoDescription('Compress images online free. Hit an exact KB target or pick quality. JPG, PNG, WebP, GIF, BMP, TIFF, AVIF, SVG, ICO, HEIC in — batch, ZIP, no upload.'),
    url: 'https://qrendless.pro/image-compressor/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image Compressor — Compress JPG, PNG and WebP to an Exact KB Target | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image Compressor — Compress JPG, PNG to Target KB'),
    description: buildSeoDescription('Compress images online free. Hit an exact KB target or pick quality. JPG, PNG, WebP, GIF, BMP, TIFF, AVIF, SVG, ICO, HEIC in — batch, ZIP, no upload.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image Compressor',
  description:
    'Free online image compressor. Compress JPG, PNG, WebP, GIF, BMP, TIFF, AVIF, SVG, ICO and HEIC files in the browser — quality-slider mode or an exact KB target with automatic binary search. Unlimited batch, ZIP download, 100% browser-based with no server upload, no signup and no watermark.',
  url: 'https://qrendless.pro/image-compressor/',
  applicationCategory: 'ImageApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Quality-slider compression for JPEG and WebP',
    'Exact target file size mode (KB) with automatic quality binary search',
    'Optional proportional downscale when a target cannot be reached',
    'Keep Original format mode per file (AVIF to WebP and HEIC to JPEG fallbacks)',
    'Unlimited batch processing with live progress and a Stop button',
    'Download results individually or as one deduplicated ZIP',
    'Optional longest-side resize before encoding',
    '100% browser-based using Canvas API and pure-JS encoders',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the image compressor free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free with no signup, no watermark, no daily limit and no file-count cap. One image or a thousand — same price: zero.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I compress?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Input: JPEG/JFIF, PNG/APNG, WebP, GIF, BMP, TIFF (first page of multi-page files), AVIF, SVG, ICO and HEIC (on Safari/iPhone/iPad/Mac, which decodes HEIC natively). Output: JPEG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG, PDF — or Keep Original to stay in each file’s own format.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does Target Size mode work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The engine binary-searches the JPEG/WebP quality value — up to 7 probe encodes per file — for the highest quality that stays under your KB budget. If even the lowest quality is too big, it downscales proportionally and searches again. For lossless formats it searches for the largest size that fits.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my image uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Compression runs in your browser with the Canvas API and pure-JavaScript encoders. There is no upload, no queue, no copy of your file anywhere.',
      },
    },
    {
      '@type': 'Question',
      name: 'How many images can I compress at once?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'There is no limit. Files are processed sequentially so the page never freezes, and you can keep adding files while earlier ones are processing. Each file is capped at 50 MB to keep your browser tab safe.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does compressing reduce image quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'JPEG and WebP at 80–90% are visually indistinguishable from the original for photos. PNG, GIF, BMP and TIFF re-encodes are lossless — pixels stay identical unless you enable the resize option.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image Compressor', item: 'https://qrendless.pro/image-compressor/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image Compressor — Compress JPG, PNG to an Exact KB Target',
  description:
    'Free online image compressor with quality-slider and exact-KB-target modes. JPG, PNG, WebP, GIF, BMP, TIFF, AVIF, SVG, ICO and HEIC input. Unlimited batch, ZIP download, 100% browser-based.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function ImageCompressorPage() {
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
      <ImageCompressorClient />
    </>
  );
}
