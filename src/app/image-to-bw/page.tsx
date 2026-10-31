import type { Metadata } from 'next';
import ImageToBwClient from './ImageToBwClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image to Black & White — Grayscale, Threshold, Sepia | QREndless'),
  description: buildSeoDescription('Convert image to black and white online free. 4 modes: Grayscale, 1-bit threshold, high-contrast, sepia. Adjustable intensity + contrast. No upload, 100% browser-based.'),
  keywords: [
    'image to black and white',
    'convert image to grayscale',
    'black and white photo converter',
    'image to bw',
    'grayscale image online',
    '1-bit threshold image',
    'sepia filter online',
    'high contrast black and white',
    'photo to black and white',
    'make image black and white',
    'image to monochrome',
    'free grayscale converter',
    'image to sepia',
    'threshold image converter',
    'black and white filter online',
    'convert photo to grayscale',
    'image to 1-bit',
    'adjust contrast black and white',
    'online bw converter no signup',
    'black and white photo effect',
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
    canonical: 'https://qrendless.pro/image-to-bw/',
    languages: {
      en: 'https://qrendless.pro/image-to-bw/',
      'x-default': 'https://qrendless.pro/image-to-bw/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image to Black & White — Grayscale, Threshold, Sepia | QREndless'),
    description: buildSeoDescription('Convert image to black and white online free. 4 modes: Grayscale, 1-bit threshold, high-contrast, sepia. Adjustable intensity + contrast. No upload, 100% browser-based.'),
    url: 'https://qrendless.pro/image-to-bw/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image to Black & White — Grayscale, Threshold, Sepia | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image to Black & White — Grayscale, Threshold, Sepia | QREndless'),
    description: buildSeoDescription('Convert image to black and white online free. 4 modes: Grayscale, 1-bit threshold, high-contrast, sepia. Adjustable intensity + contrast. No upload, 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image to Black & White',
  description:
    'Free online image to black and white converter. Convert any photo to B&W with 4 modes: grayscale, 1-bit threshold, high-contrast, and sepia. Adjustable intensity and contrast sliders. 100% browser-based using the HTML5 Canvas API — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/image-to-bw/',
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
    '4 B&W modes: grayscale, 1-bit threshold, high-contrast, sepia',
    'Adjustable intensity slider for blending effect',
    'Adjustable contrast level for punchier results',
    '1-bit threshold (pure black & white)',
    'Sepia tone for vintage photo look',
    'Live preview before download',
    'Download as PNG, JPG, or WebP',
    '100% browser-based, no upload, no signup',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'How do I convert an image to black and white online for free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Upload your image, pick one of 4 B&W modes (grayscale, 1-bit threshold, high-contrast, or sepia), adjust the intensity and contrast sliders if needed, then download the result as PNG, JPG, or WebP. 100% free, no signup, no upload to a server — everything runs in your browser.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between grayscale and 1-bit threshold?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Grayscale produces a continuous-tone image with 256 levels of gray (0 to 255). 1-bit threshold reduces the image to only pure black and pure white — every pixel becomes either fully black or fully white based on a brightness cutoff. Grayscale looks like a normal black-and-white photo; 1-bit looks like a high-contrast stamp or stencil.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I add a sepia tone to my photo?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Choose the Sepia mode. The tool applies the classic sepia toning formula — a warm brown tint that mimics vintage photographic prints from the late 19th century. Use the intensity slider to dial the effect from subtle to strong.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I adjust the contrast of my black and white image?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Use the contrast slider to push grays toward pure black or pure white. Higher contrast gives a punchier, more dramatic look; lower contrast gives a flatter, softer image. The preview updates live as you drag.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is the black and white converter free and private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free, no signup, no watermark, no daily limit. Your image never leaves your device — all conversion runs locally in your browser using the HTML5 Canvas API. There is no server upload and no copy of your photo saved anywhere.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I convert to black and white?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload JPG, PNG, WebP, GIF (first frame), and BMP files. You can download the B&W image as PNG (best for graphics with transparency), JPG (smallest for photos), or WebP (modern, smallest file size).',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I make a high-contrast black and white image?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Pick the High-Contrast mode. The tool applies an S-curve that pushes midtones toward pure black and pure white, producing a punchy editorial look similar to Ansel Adams-style landscape photography. Combine with the contrast slider for even stronger effect.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I download the black and white image?',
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
    { '@type': 'ListItem', position: 2, name: 'Image to Black & White', item: 'https://qrendless.pro/image-to-bw/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image to Black & White — Grayscale, Threshold, Sepia',
  description:
    'Free online image to black and white converter. 4 B&W modes: grayscale, 1-bit threshold, high-contrast, sepia. Adjustable intensity and contrast. 100% browser-based — no server upload, no signup, no watermark.',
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
      <ImageToBwClient />
    </>
  );
}
