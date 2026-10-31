import type { Metadata } from 'next';
import ImageToOilPaintingClient from './ImageToOilPaintingClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image to Oil Painting — Photo to Art Effect Online | QREndless'),
  description: buildSeoDescription('Convert photo to oil painting online free. 3 styles: Oil (Kuwahara), Watercolor, Impasto with grain. Adjustable brush size. No upload, 100% browser-based.'),
  keywords: [
    'image to oil painting',
    'photo to oil painting',
    'convert photo to painting',
    'oil painting filter online',
    'kuwahara filter',
    'watercolor filter online',
    'impasto effect',
    'photo to art converter',
    'free oil painting effect',
    'image to painting online',
    'canvas grain effect',
    'brush size art filter',
    'photo to oil painting online free',
    'image art effect',
    'oil painting style image',
    'watercolor photo effect',
    'impasto texture filter',
    'art effect image converter',
    'online photo to painting no signup',
    'make photo look like oil painting',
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
    canonical: 'https://qrendless.pro/image-to-oil-painting/',
    languages: {
      en: 'https://qrendless.pro/image-to-oil-painting/',
      'x-default': 'https://qrendless.pro/image-to-oil-painting/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image to Oil Painting — Photo to Art Effect Online | QREndless'),
    description: buildSeoDescription('Convert photo to oil painting online free. 3 styles: Oil (Kuwahara), Watercolor, Impasto with grain. Adjustable brush size. No upload, 100% browser-based.'),
    url: 'https://qrendless.pro/image-to-oil-painting/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image to Oil Painting — Photo to Art Effect Online | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image to Oil Painting — Photo to Art Effect Online | QREndless'),
    description: buildSeoDescription('Convert photo to oil painting online free. 3 styles: Oil (Kuwahara), Watercolor, Impasto with grain. Adjustable brush size. No upload, 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image to Oil Painting',
  description:
    'Free online image to oil painting converter. Turn any photo into art with 3 styles: Oil (Kuwahara), Watercolor (soft + desaturated), and Impasto (heavy texture + canvas grain). Adjustable brush size. 100% browser-based using the HTML5 Canvas API — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/image-to-oil-painting/',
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
    '3 painting styles: Oil (Kuwahara), Watercolor, Impasto',
    'Oil (Kuwahara) for classic painterly effect',
    'Watercolor for soft desaturated look',
    'Impasto for heavy texture with canvas grain',
    'Adjustable brush size slider',
    'Live preview of painting effect',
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
      name: 'How do I convert a photo to an oil painting online for free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Upload your image, pick one of 3 painting styles (Oil, Watercolor, or Impasto), adjust the brush size slider, then download the result as PNG, JPG, or WebP. 100% free, no signup, no upload to a server — everything runs in your browser.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the Kuwahara filter used for in image processing?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The Kuwahara filter is an edge-preserving smoothing filter. It splits each pixel neighborhood into four quadrants, computes the mean and variance of each, and picks the mean from the quadrant with the lowest variance. The result is a painterly effect that smooths flat regions while keeping sharp edges — mimicking the look of classical oil paintings.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I make my photo look like a watercolor painting?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Pick the Watercolor style. The tool applies a soft desaturated smoothing pass that mimics the translucent washes of watercolor paint on paper. Best on landscape and still-life photos with soft gradients. Use a larger brush size for looser, more impressionistic results.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between oil, watercolor, and impasto effects?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Oil (Kuwahara) preserves edges while smoothing interiors — gives a classic Renaissance oil look. Watercolor softens and desaturates — gives a light, translucent wash effect. Impasto adds heavy texture and canvas grain — mimics thick paint applied with a palette knife, like Van Gogh. Pick Oil for portraits, Watercolor for landscapes, Impasto for dramatic textured art.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I adjust the brush size of the oil painting effect?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Use the brush size slider to control how large each smoothing kernel is. Smaller brush size keeps more detail and produces finer strokes. Larger brush size produces looser, more impressionistic results with broader color regions. The preview updates live as you drag.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is the image to oil painting tool free and private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free, no signup, no watermark, no daily limit. Your image never leaves your device — all painting effects run locally in your browser using the HTML5 Canvas API. There is no server upload and no copy of your photo saved anywhere.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I convert to oil painting?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload JPG, PNG, WebP, GIF (first frame), and BMP files. You can download the painted image as PNG (best for graphics with transparency), JPG (smallest for photos), or WebP (modern, smallest file size).',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I download the oil painting image?',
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
    { '@type': 'ListItem', position: 2, name: 'Image to Oil Painting', item: 'https://qrendless.pro/image-to-oil-painting/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image to Oil Painting — Photo to Art Effect Online',
  description:
    'Free online image to oil painting converter. 3 painting styles: Oil (Kuwahara), Watercolor, Impasto with canvas grain. Adjustable brush size. 100% browser-based — no server upload, no signup, no watermark.',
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
      <ImageToOilPaintingClient />
    </>
  );
}
