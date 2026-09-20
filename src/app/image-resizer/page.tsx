import type { Metadata } from 'next';
import ImageResizerClient from './ImageResizerClient';

export const metadata: Metadata = {
  title: 'Free Image Resizer Online — Resize Images by Pixels or Percentage | QREndlessPro',
  description:
    'Free online image resizer. Resize images by pixels or percentage. Maintain aspect ratio. Download as PNG, JPG, or WebP. No signup, no watermark. 100% browser-based — your photos never leave your device.',
  keywords: [
    'image resizer',
    'resize image online',
    'free image resizer',
    'online image resizer',
    'resize image pixels',
    'resize image percentage',
    'resize jpg online',
    'resize png online',
    'resize webp',
    'image size reducer',
    'change image dimensions',
    'image scaler',
    'photo resizer online',
    'resize photo free',
    'picture resizer tool',
    'image dimensions changer',
    'bulk image resizer',
    'reduce image file size',
    'resize image without losing quality',
    'free online photo resizer no signup',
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
    canonical: 'https://qrendless.pro/image-resizer/',
    languages: {
      en: 'https://qrendless.pro/image-resizer/',
      'x-default': 'https://qrendless.pro/image-resizer/',
    },
  },
  openGraph: {
    title: 'Free Image Resizer Online — Resize Images by Pixels or Percentage | QREndlessPro',
    description:
      'Free online image resizer. Resize by pixels or percentage, keep aspect ratio, download PNG, JPG, or WebP. 100% browser-based, no signup, no watermark.',
    url: 'https://qrendless.pro/image-resizer/',
    siteName: 'QREndlessPro',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Free Image Resizer — Resize Images by Pixels or Percentage | QREndlessPro',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Image Resizer Online — Resize Images by Pixels or Percentage | QREndlessPro',
    description:
      'Free online image resizer. Resize by pixels or percentage. PNG, JPG, WebP download. 100% browser-based.',
    images: ['/og-image.png'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image Resizer',
  description:
    'Free online image resizer. Resize images by exact pixels (width x height) or by percentage (10% to 200%). Maintain aspect ratio with one click. Download as PNG, JPG, or WebP. 100% browser-based using the HTML5 Canvas API — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/image-resizer/',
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
    'Resize by exact pixel width and height',
    'Resize by percentage (10% to 200%)',
    'Maintain aspect ratio automatically',
    'Download as PNG, JPG, or WebP',
    'Live preview of original and resized image',
    'Show file size and dimensions before and after',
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
      name: 'Is the image resizer free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Resize one image or a thousand — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the image resizer work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your image into your browser using the HTML5 Canvas API. You set the new width or height (in pixels) or pick a percentage. The canvas redraws the image at the new size. You then download the resized file as PNG, JPG, or WebP. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my image uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your image never leaves your device. All resizing happens inside your browser using the Canvas API. There is no upload, no server, no copy of your photo saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I resize?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload JPG, PNG, WebP, GIF (first frame), and BMP files. You can download the resized image as PNG (best for graphics with transparency), JPG (smallest for photos), or WebP (modern, smallest file size).',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I resize by exact pixels?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Type the exact width or height in pixels. Tick the "Maintain aspect ratio" box and the other dimension fills in automatically so your image is not stretched or squished.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I resize by percentage?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Drag the slider from 10% to 200%. At 50% the image is half the original size. At 200% it is doubled. The aspect ratio is always kept when you use the percentage slider.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will resizing reduce image quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Resizing down (smaller) keeps quality high. Resizing up (larger) can look softer because the tool adds new pixels. PNG keeps full quality. JPG and WebP let you pick a quality level to balance size and sharpness.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I download the resized image?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick PNG, JPG, or WebP and click Download. The file saves to your device instantly. No watermark, no waiting, no email required.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image Resizer', item: 'https://qrendless.pro/image-resizer/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.png',
  url: 'https://qrendless.pro/og-image.png',
  name: 'Free Image Resizer — Resize Images by Pixels or Percentage',
  description:
    'Free online image resizer. Resize images by exact pixel width and height or by percentage (10% to 200%). Maintain aspect ratio. Download PNG, JPG, or WebP. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndlessPro',
  creator: { '@type': 'Organization', name: 'QREndlessPro' },
  copyrightNotice: 'QREndlessPro',
};

export default function ImageResizerPage() {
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
      <ImageResizerClient />
    </>
  );
}
