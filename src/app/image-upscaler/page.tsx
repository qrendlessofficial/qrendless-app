import type { Metadata } from 'next';
import ImageUpscalerClient from './ImageUpscalerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image Upscaler — Enlarge Photo 2x, 3x, 4x Online | QREndless'),
  description: buildSeoDescription('Upscale images online free. Enlarge photos 2x, 3x, or 4x with smooth, sharp, or Lanczos resampling + edge enhance. No upload, 100% browser-based.'),
  keywords: [
    'image upscaler',
    'upscale image online',
    'enlarge photo',
    'free image upscaler',
    'image resizer up',
    'upscale photo 2x 3x 4x',
    'increase image resolution',
    'lanczos resampling',
    'bicubic upscale',
    'nearest neighbor upscale',
    'photo enlarger online',
    'image scaler up',
    'upscale image without losing quality',
    'increase image size',
    'image enlarger free',
    'upscale jpg png webp',
    'edge enhance upscale',
    'sharpen upscaled image',
    'online image upscaler no signup',
    'make image bigger',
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
    canonical: 'https://qrendless.pro/image-upscaler/',
    languages: {
      en: 'https://qrendless.pro/image-upscaler/',
      'x-default': 'https://qrendless.pro/image-upscaler/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image Upscaler — Enlarge Photo 2x, 3x, 4x Online | QREndless'),
    description: buildSeoDescription('Upscale images online free. Enlarge photos 2x, 3x, or 4x with smooth, sharp, or Lanczos resampling + edge enhance. No upload, 100% browser-based.'),
    url: 'https://qrendless.pro/image-upscaler/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image Upscaler — Enlarge Photo 2x, 3x, 4x Online | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image Upscaler — Enlarge Photo 2x, 3x, 4x Online | QREndless'),
    description: buildSeoDescription('Upscale images online free. Enlarge photos 2x, 3x, or 4x with smooth, sharp, or Lanczos resampling + edge enhance. No upload, 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image Upscaler',
  description:
    'Free online image upscaler. Enlarge photos 2x, 3x, or 4x with three resampling methods: smooth (bicubic), sharp (nearest-neighbor), and Lanczos (3-lobe high quality). Optional edge-enhance toggle for crisp results. 100% browser-based using the HTML5 Canvas API — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/image-upscaler/',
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
    'Upscale 2x, 3x, or 4x with one click',
    '3 resampling methods: smooth (bicubic), sharp (nearest), Lanczos (3-lobe)',
    'Smooth bicubic for natural photos',
    'Sharp nearest-neighbor for pixel art',
    'Lanczos 3-lobe for high-quality results',
    'Edge-enhance toggle for crisp edges',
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
      name: 'How do I upscale an image online for free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Upload your image, pick a scale factor (2x, 3x, or 4x), choose a resampling method (smooth, sharp, or Lanczos), toggle edge-enhance on if you want crisper results, then download the upscaled image as PNG, JPG, or WebP. 100% free, no signup, no upload to a server — everything runs in your browser.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the best method to enlarge a photo without losing quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'For photos and natural images, use the Lanczos method with edge-enhance enabled. Lanczos uses a 3-lobe sinc kernel that preserves detail and reduces ringing artifacts better than bicubic. For pixel art or screenshots with hard edges, use Sharp (nearest-neighbor) to keep pixels crisp and blocky.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is Lanczos resampling and when should I use it?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Lanczos resampling uses a sinc-function windowed kernel (typically 3-lobe) that minimizes aliasing and ringing. It produces sharper results than bicubic with less halos around edges. Use it for high-quality photo enlargements where you want maximum detail preservation — at the cost of slightly slower processing.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I upscale a photo 4x without it getting blurry?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Upscaling always invents new pixels, so some softness is unavoidable. To minimize blur at 4x, use the Lanczos method and turn on edge-enhance. Edge-enhance detects high-frequency details and sharpens them locally, recovering apparent sharpness in hair, fabric, and text regions.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between bicubic and nearest-neighbor upscaling?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Bicubic computes new pixel values by averaging the 16 nearest pixels with a smooth curve — produces soft, natural-looking results ideal for photos. Nearest-neighbor simply copies the single closest pixel — produces hard, blocky edges ideal for pixel art, screenshots, and diagrams where you want every original pixel preserved.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is the image upscaler free and private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free, no signup, no watermark, no daily limit. Your image never leaves your device — all upscaling runs locally in your browser using the HTML5 Canvas API. There is no server upload and no copy of your photo saved anywhere.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I upscale?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload JPG, PNG, WebP, GIF (first frame), and BMP files. You can download the upscaled image as PNG (best for graphics with transparency), JPG (smallest for photos), or WebP (modern, smallest file size).',
      },
    },
    {
      '@type': 'Question',
      name: 'How does edge enhance improve upscaled images?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Edge-enhance applies an unsharp-mask-style filter after upscaling. It detects pixel gradients (edges) and boosts local contrast along them, simulating the perception of sharpness. The result: hair, text, and outlines look crisper without introducing the halos or ringing that pure sharpening would cause.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image Upscaler', item: 'https://qrendless.pro/image-upscaler/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image Upscaler — Enlarge Photo 2x, 3x, 4x Online',
  description:
    'Free online image upscaler. Enlarge photos 2x, 3x, or 4x with smooth (bicubic), sharp (nearest-neighbor), or Lanczos resampling + edge enhance. 100% browser-based — no server upload, no signup, no watermark.',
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
      <ImageUpscalerClient />
    </>
  );
}
