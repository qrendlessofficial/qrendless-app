import type { Metadata } from 'next';
import ImageConverterClient from './ImageConverterClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image Converter — JPG, PNG, WebP, TIFF, AVIF & More'),
  description: buildSeoDescription('Convert images online free between JPG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG and PDF. AVIF and HEIC input supported. Batch, ZIP, no upload, no signup.'),
  keywords: [
    'image converter',
    'convert image online',
    'jpg to png',
    'png to jpg',
    'png to webp',
    'jpg to webp',
    'webp to png',
    'webp to jpg',
    'heic to jpg',
    'heic to png',
    'avif to png',
    'avif to jpg',
    'tiff to jpg',
    'tiff to png',
    'image format converter online free',
    'photo converter',
    'convert heic to jpeg online',
    'gif to png converter',
    'batch image converter',
    'no upload image converter',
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
    canonical: 'https://qrendless.pro/image-converter/',
    languages: {
      en: 'https://qrendless.pro/image-converter/',
      'x-default': 'https://qrendless.pro/image-converter/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image Converter — JPG, PNG, WebP, TIFF, AVIF, HEIC & More'),
    description: buildSeoDescription('Convert images online free between JPG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG and PDF. AVIF and HEIC input supported. Batch, ZIP, no upload, no signup.'),
    url: 'https://qrendless.pro/image-converter/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image Converter — Convert JPG, PNG, WebP, TIFF, AVIF and HEIC Files | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image Converter — JPG, PNG, WebP, TIFF, AVIF & More'),
    description: buildSeoDescription('Convert images online free between JPG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG and PDF. AVIF and HEIC input supported. Batch, ZIP, no upload, no signup.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image Converter',
  description:
    'Free online image format converter. Convert JPEG, PNG, WebP, GIF, BMP, TIFF, AVIF, SVG, ICO and HEIC files to JPG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG or PDF — entirely in the browser. Magic-byte format sniffing, animated GIF passthrough, unlimited batch, ZIP download, no upload, no signup, no watermark.',
  url: 'https://qrendless.pro/image-converter/',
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
    'Convert between 10 output formats: JPEG, PNG, WebP, AVIF, GIF, BMP, TIFF, ICO, SVG, PDF',
    'Input from JPEG, PNG/APNG, WebP, GIF, BMP, TIFF, AVIF, SVG, ICO and HEIC (Safari native decode)',
    'Magic-byte format sniffing — mislabeled files still convert correctly',
    'Animated GIF and animated WebP passthrough when converting to GIF',
    'Quality slider for JPEG and WebP targets',
    'Optional longest-side resize before conversion',
    'Unlimited mixed-format batch with live progress and Stop control',
    'Download individually or as one deduplicated ZIP',
    '100% browser-based — no server upload, no signup, no watermark',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the image converter free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free — no signup, no watermark, no daily limit, no file-count cap and no email required.',
      },
    },
    {
      '@type': 'Question',
      name: 'Which formats can it convert from?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'JPEG/JFIF, PNG/APNG, WebP (animated included), GIF, BMP, TIFF (first page of multi-page files), AVIF, SVG, ICO, and HEIC/HEIF on Safari, iPhone and iPad, which decode HEIC natively. Formats are detected from magic bytes, so mislabeled files still work.',
      },
    },
    {
      '@type': 'Question',
      name: 'Which formats can it convert to?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'JPEG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG and PDF. AVIF, HEIC and JPEG XL output is impossible in browsers without WebAssembly, which this site’s security policy blocks — the formats remain fully supported on the input side.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does converting keep GIF animations?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes — when the output is GIF, animated GIF and animated WebP sources are re-encoded frame by frame with their original timing. Converting an animation to a still format keeps the first frame and tells you so.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my file uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Decoding and encoding run in your browser tab. You can load the page, go offline, and every conversion still works.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I convert many images at once?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Drop mixed formats into one batch — files are processed sequentially with live progress so the page never freezes, and the whole result set exports as one ZIP.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image Converter', item: 'https://qrendless.pro/image-converter/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image Converter — Convert JPG, PNG, WebP, TIFF, AVIF and HEIC Files',
  description:
    'Free online image format converter between JPG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG and PDF with AVIF and HEIC input support. Magic-byte sniffing, animated GIF passthrough, unlimited batch, 100% browser-based.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function ImageConverterPage() {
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
      <ImageConverterClient />
    </>
  );
}
