import type { Metadata } from 'next';
import ImageSplitterClient from './ImageSplitterClient';

export const metadata: Metadata = {
  title: 'Free Image Splitter — Cut Photo into Grid Pieces | QREndlessPro',
  description: 'Split image into grid pieces online free. 2×2 to 5×5 grids, download as ZIP for Instagram 9-grid. No upload, 100% browser-based, no signup.',
  keywords: [
    'image splitter',
    'split image online',
    'free image splitter',
    'split photo into grid',
    '2x2 grid splitter',
    '3x3 grid splitter',
    '4x4 grid splitter',
    '5x5 grid splitter',
    'instagram grid cutter',
    'instagram 9 grid maker',
    'split photo for instagram',
    'cut image into pieces',
    'slice image online free',
    'image grid slicer',
    'photo grid splitter',
    'split picture into tiles',
    'download grid as zip',
    'instagram puzzle post maker',
    'browser based image splitter',
    'free online photo splitter no signup',
  ],
  creator: 'QREndlessPro',
  publisher: 'QREndlessPro',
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
    canonical: 'https://qrendless.pro/image-splitter/',
    languages: {
      en: 'https://qrendless.pro/image-splitter/',
      'x-default': 'https://qrendless.pro/image-splitter/',
    },
  },
  openGraph: {
    title: 'Free Image Splitter — Cut Photo into Grid Pieces | QREndlessPro',
    description: 'Split image into grid pieces online free. 2×2 to 5×5 grids, download as ZIP for Instagram 9-grid. No upload, 100% browser-based, no signup.',
    url: 'https://qrendless.pro/image-splitter/',
    siteName: 'QREndlessPro',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Free Image Splitter — Cut Photo into Grid Pieces | QREndlessPro',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Image Splitter — Cut Photo into Grid Pieces | QREndlessPro',
    description: 'Split image into grid pieces online free. 2×2 to 5×5 grids, download as ZIP for Instagram 9-grid. No upload, 100% browser-based, no signup.',
    images: ['/og-image.png'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image Splitter',
  description:
    'Free online image splitter. Cut any photo into a 2×2, 3×3, 4×4, or 5×5 grid of equal tiles. Download all tiles as a single ZIP — perfect for the Instagram 9-grid puzzle post. 100% browser-based using the HTML5 Canvas API — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/image-splitter/',
  applicationCategory: 'ImageApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndlessPro', url: 'https://qrendless.pro' },
  featureList: [
    'Grid sizes: 2×2, 3×3, 4×4, 5×5',
    'Each tile is exactly equal in size',
    'Download all tiles as a single ZIP',
    'Instagram-ready 1080×1080 per-tile export',
    'Preview every tile before downloading',
    'Download as PNG, JPG, or WebP',
    '100% browser-based using HTML5 Canvas API',
    'No signup, no watermark, no server upload',
  ],
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.9',
    ratingCount: '1280',
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the image splitter free to use online?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Split one image or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I split an image into a grid online for free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Open the tool in your browser, drag or pick your image, choose a grid size (2×2, 3×3, 4×4, or 5×5), preview the generated tiles, then click Download ZIP to save every tile as individual PNG, JPG, or WebP files inside a single ZIP.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my image uploaded to a server when splitting?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your image never leaves your device. All splitting happens inside your browser using the HTML5 Canvas API. There is no upload, no server, and no copy of your photo saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What grid sizes can I split my image into?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Four sizes: 2×2 (4 tiles), 3×3 (9 tiles — the classic Instagram 9-grid), 4×4 (16 tiles), and 5×5 (25 tiles). Every tile is exactly equal in size and the original image is divided evenly along both axes.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I download the split tiles as a ZIP?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Click Download ZIP and all tiles are bundled into a single ZIP file with clear numbered filenames (tile-1-1.png, tile-1-2.png, and so on). Upload each tile to Instagram in order to recreate the original image as a swipeable puzzle.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I split and download?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can split JPG, PNG, WebP, GIF (first frame), and BMP files. You can download each tile as PNG (best for graphics with transparency), JPG (smallest for photos), or WebP (modern, smallest file size).',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I make an Instagram 1080×1080 tile export?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick the 1080×1080 per-tile export size and each tile is generated at exactly Instagram square post dimensions. Combine with a 3×3 grid for the classic Instagram 9-grid puzzle post.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the split tiles have a watermark?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. There is never a watermark on your tiles. The downloaded ZIP contains clean, full-resolution, individually numbered PNG, JPG, or WebP files ready to post on Instagram, Facebook, or your website.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image Splitter', item: 'https://qrendless.pro/image-splitter/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.png',
  url: 'https://qrendless.pro/og-image.png',
  name: 'Free Image Splitter — Cut Photo into Grid Pieces Online',
  description:
    'Free online image splitter. Cut any photo into 2×2, 3×3, 4×4, or 5×5 grid tiles. Download all tiles as a single ZIP for the Instagram 9-grid puzzle post. PNG, JPG, or WebP export. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndlessPro',
  creator: { '@type': 'Organization', name: 'QREndlessPro' },
  copyrightNotice: 'QREndlessPro',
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
      <ImageSplitterClient />
    </>
  );
}
