import type { Metadata } from 'next';
import ImageToBlurClient from './ImageToBlurClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image Blur Online — Gaussian, Box, Motion, Radial | QREndless'),
  description: buildSeoDescription('Blur image online free. 4 blur types: Gaussian, box, motion, radial (zoom). Adjustable radius 1-50px. JPG, PNG, WebP. No upload, 100% browser-based.'),
  keywords: [
    'image blur',
    'blur image online',
    'gaussian blur online',
    'box blur image',
    'motion blur filter',
    'radial blur zoom',
    'free image blur',
    'blur photo online',
    'blur background image',
    'image to blur converter',
    'online blur tool',
    'blur image no signup',
    'smooth blur filter',
    'zoom blur effect',
    'blur picture online free',
    'adjust blur radius',
    'blur image for privacy',
    'gaussian blur photo editor',
    'blur faces in photo',
    'image blur effect online',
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
    canonical: 'https://qrendless.pro/image-to-blur/',
    languages: {
      en: 'https://qrendless.pro/image-to-blur/',
      'x-default': 'https://qrendless.pro/image-to-blur/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image Blur Online — Gaussian, Box, Motion, Radial | QREndless'),
    description: buildSeoDescription('Blur image online free. 4 blur types: Gaussian, box, motion, radial (zoom). Adjustable radius 1-50px. JPG, PNG, WebP. No upload, 100% browser-based.'),
    url: 'https://qrendless.pro/image-to-blur/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image Blur Online — Gaussian, Box, Motion, Radial | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image Blur Online — Gaussian, Box, Motion, Radial | QREndless'),
    description: buildSeoDescription('Blur image online free. 4 blur types: Gaussian, box, motion, radial (zoom). Adjustable radius 1-50px. JPG, PNG, WebP. No upload, 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image to Blur',
  description:
    'Free online image blur tool. Blur any photo with 4 types: Gaussian, box, motion, and radial (zoom). Adjustable blur radius from 1px to 50px. 100% browser-based using the HTML5 Canvas API — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/image-to-blur/',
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
    '4 blur types: Gaussian, box, motion, radial (zoom)',
    'Adjustable blur radius from 1px to 50px',
    'Gaussian blur for smooth natural look',
    'Box blur for fast uniform average',
    'Motion blur for directional movement effect',
    'Radial (zoom) blur for center-focused effect',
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
      name: 'How do I blur an image online for free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Upload your image, pick one of 4 blur types (Gaussian, box, motion, or radial zoom), drag the radius slider from 1px to 50px to set blur strength, then download the result as PNG, JPG, or WebP. 100% free, no signup, no upload to a server — everything runs in your browser.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between Gaussian blur and box blur?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Box blur takes a simple average of all pixels in the radius — it is fast but can look slightly blocky. Gaussian blur weights pixels by distance from the center using a bell curve (Gaussian function), producing a smoother, more natural-looking blur. Use Gaussian for photos and box for quick uniform blurs.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I add motion blur to my photo?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Pick the Motion blur type. The tool smears pixels along a single direction, simulating camera or subject movement. Great for adding a sense of speed to sports photos, vehicles, or action scenes. Increase the radius for stronger streaks.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I create a radial zoom blur effect?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Choose the Radial (zoom) blur type. The tool blurs pixels outward from the image center, mimicking the look of a zoom lens during a long exposure. Perfect for emphasizing a central subject like a portrait or product shot.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I blur faces or license plates for privacy?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Set the blur type to Gaussian and increase the radius until faces or plates are no longer recognizable. The entire image is blurred by default — for selective blurring of specific areas, you would crop the face region, blur it separately, and overlay it back. The current tool blurs the whole image in one click.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is the image blur tool free and private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free, no signup, no watermark, no daily limit. Your image never leaves your device — all blurring runs locally in your browser using the HTML5 Canvas API. There is no server upload and no copy of your photo saved anywhere.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I blur?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload JPG, PNG, WebP, GIF (first frame), and BMP files. You can download the blurred image as PNG (best for graphics with transparency), JPG (smallest for photos), or WebP (modern, smallest file size).',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I adjust the blur strength?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Drag the radius slider from 1px (barely visible) to 50px (very strong). A radius of 5px gives a subtle softening, 15px a clear privacy blur, and 50px an extreme dreamy effect. The preview updates live as you drag.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image to Blur', item: 'https://qrendless.pro/image-to-blur/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image Blur Online — Gaussian, Box, Motion, Radial',
  description:
    'Free online image blur tool. 4 blur types: Gaussian, box, motion, radial (zoom). Adjustable blur radius 1px to 50px. 100% browser-based — no server upload, no signup, no watermark.',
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
      <ImageToBlurClient />
    </>
  );
}
