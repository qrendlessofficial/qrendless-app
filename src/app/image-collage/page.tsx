import type { Metadata } from 'next';
import ImageCollageClient from './ImageCollageClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Photo Collage Maker — Combine Photos into Grid Online | QREndless'),
  description: buildSeoDescription('Make photo collage online free. 2×2, 3×3, 2×3, 3×2 grids, Instagram sizes (1080×1080), contain/cover fit. No upload, 100% browser-based.'),
  keywords: [
    'photo collage maker',
    'make photo collage online',
    'free collage maker',
    'online photo collage',
    'combine photos into grid',
    '2x2 photo grid',
    '3x3 photo grid',
    'instagram grid maker',
    'instagram 1080x1080 collage',
    'photo collage no signup',
    'browser based collage tool',
    'grid photo layout',
    'picture collage online free',
    'photo collage generator',
    'image collage maker',
    'collage photos side by side',
    'create collage from photos',
    'photo grid template',
    'collage for instagram posts',
    'free online collage no watermark',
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
    canonical: 'https://qrendless.pro/image-collage/',
    languages: {
      en: 'https://qrendless.pro/image-collage/',
      'x-default': 'https://qrendless.pro/image-collage/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Photo Collage Maker — Combine Photos into Grid Online | QREndless'),
    description: buildSeoDescription('Make photo collage online free. 2×2, 3×3, 2×3, 3×2 grids, Instagram sizes (1080×1080), contain/cover fit. No upload, 100% browser-based.'),
    url: 'https://qrendless.pro/image-collage/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Photo Collage Maker — Combine Photos into Grid Online | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Photo Collage Maker — Combine Photos into Grid Online | QREndless'),
    description: buildSeoDescription('Make photo collage online free. 2×2, 3×3, 2×3, 3×2 grids, Instagram sizes (1080×1080), contain/cover fit. No upload, 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image Collage',
  description:
    'Free online photo collage maker. Combine multiple photos into a grid collage with 2×2, 3×3, 2×3, or 3×2 layouts. Fit mode (contain or cover), gap, background color, and Instagram-ready 1080×1080 export. Download as PNG, JPG, or WebP. 100% browser-based using the HTML5 Canvas API — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/image-collage/',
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
    'Grid layouts: 2×2, 3×3, 2×3, 3×2',
    'Fit mode: contain (no crop) or cover (fill cell)',
    'Adjustable gap and background color',
    'Instagram-ready 1080×1080 export size',
    'Add, remove, reorder images',
    'Live preview of the final collage',
    'Download as PNG, JPG, or WebP',
    '100% browser-based using HTML5 Canvas API',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the photo collage maker free to use online?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Make one collage or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I make a photo collage online for free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Open the tool in your browser, drag or pick the photos you want to combine, choose a grid layout (2×2, 3×3, 2×3, or 3×2), pick a fit mode (contain or cover), adjust gap and background color, then click Download to save your collage as PNG, JPG, or WebP.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are my photos uploaded to a server when I make a collage?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your photos never leave your device. All collage rendering happens inside your browser using the HTML5 Canvas API. There is no upload, no server, and no copy of your photos saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What grid layouts can I use for my photo collage?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Four layouts: 2×2 (4 photos), 3×3 (9 photos, perfect for the Instagram 9-grid), 2×3 (6 photos), and 3×2 (6 photos). Each cell can fit your image with contain (no crop) or cover (fill cell) mode.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I make an Instagram-sized 1080×1080 collage?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick the 1080×1080 export size and your collage is generated at exactly Instagram square post dimensions. Combined with the 3×3 grid it is the classic Instagram 9-grid swiping layout.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I use in the collage and download?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can add JPG, PNG, WebP, GIF (first frame), and BMP files to your collage. You can download the finished collage as PNG (best for graphics with transparency), JPG (smallest for photos), or WebP (modern, smallest file size).',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I reorder or remove photos in my collage?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Each added image has a reorder handle and a remove button. Drag to rearrange the order, click the X to remove an image from the grid. The preview updates instantly.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the collage have a watermark?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. There is never a watermark on your collage. The downloaded file is clean, full-resolution, and ready to post on Instagram, Facebook, or your website.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image Collage', item: 'https://qrendless.pro/image-collage/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Photo Collage Maker — Combine Photos into a Grid Online',
  description:
    'Free online photo collage maker. Combine multiple photos into 2×2, 3×3, 2×3, or 3×2 grid layouts. Contain or cover fit, gap, background color, Instagram 1080×1080 export. Download PNG, JPG, or WebP. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function Page() {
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
      <ImageCollageClient />
    </>
  );
}
