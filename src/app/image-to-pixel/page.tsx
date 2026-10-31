import type { Metadata } from 'next';
import ImageToPixelClient from './ImageToPixelClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image to Pixel Art — 8 Styles (Game Boy, NES, Dither) | QREndless'),
  description: buildSeoDescription('Convert image to pixel art online free. 8 styles: Classic, Game Boy, NES, 1-bit, Floyd-Steinberg dither, Bayer, CGA, palette. No upload, 100% browser-based.'),
  keywords: [
    'image to pixel art',
    'pixelate image',
    'image to pixel converter',
    '8-bit image converter',
    'game boy filter',
    'nes pixel art',
    'floyd-steinberg dither',
    'bayer ordered dither',
    '1-bit image converter',
    'cga 4-color filter',
    'pixel art generator',
    'retro pixel filter',
    'photo to pixel art',
    'image to 8-bit art',
    'pixelate photo online',
    'dithering image effect',
    'pixel art maker online',
    'free pixel art converter',
    'retro game filter online',
    'image to pixel art no signup',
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
    canonical: 'https://qrendless.pro/image-to-pixel/',
    languages: {
      en: 'https://qrendless.pro/image-to-pixel/',
      'x-default': 'https://qrendless.pro/image-to-pixel/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image to Pixel Art — 8 Styles (Game Boy, NES, Dither) | QREndless'),
    description: buildSeoDescription('Convert image to pixel art online free. 8 styles: Classic, Game Boy, NES, 1-bit, Floyd-Steinberg dither, Bayer, CGA, palette. No upload, 100% browser-based.'),
    url: 'https://qrendless.pro/image-to-pixel/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image to Pixel Art — 8 Styles (Game Boy, NES, Dither) | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image to Pixel Art — 8 Styles (Game Boy, NES, Dither) | QREndless'),
    description: buildSeoDescription('Convert image to pixel art online free. 8 styles: Classic, Game Boy, NES, 1-bit, Floyd-Steinberg dither, Bayer, CGA, palette. No upload, 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image to Pixel Art',
  description:
    'Free online image to pixel art converter. Turn any photo into retro pixel art with 8 styles: Classic, Game Boy DMG, NES, 1-bit threshold, Floyd-Steinberg dither, Bayer ordered dither, CGA 4-color, and palette quantize. 100% browser-based using the HTML5 Canvas API — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/image-to-pixel/',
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
    '8 pixel art styles: Classic, Game Boy, NES, 1-bit, Floyd-Steinberg, Bayer, CGA, palette',
    'Game Boy DMG 4-shade green palette for authentic retro look',
    'NES 8-color retro game palette',
    'Floyd-Steinberg error-diffusion dithering',
    'Bayer ordered 4x4 dithering',
    '1-bit threshold (pure black & white)',
    'Adjustable pixel size and palette',
    'Download as PNG, JPG, or WebP',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'How do I convert an image to pixel art online for free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Upload your image, pick one of 8 pixel art styles (Classic, Game Boy, NES, 1-bit, Floyd-Steinberg dither, Bayer, CGA, or palette), adjust the pixel size, then download the result as PNG, JPG, or WebP. 100% free, no signup, no upload to a server — everything runs in your browser.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is Floyd-Steinberg dithering and when should I use it?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Floyd-Steinberg dithering is an error-diffusion algorithm that spreads quantization error to neighboring pixels, producing organic-looking gradients in a limited color palette. Use it when you want smooth shading with retro pixel aesthetics — great for portraits and photos with subtle gradients.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I make my photo look like a Game Boy screen?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Choose the Game Boy style to apply the classic 4-shade DMG green palette to your image. The result mimics the original 1989 handheld display — perfect for retro game art, memes, and nostalgic social posts.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I turn a photo into NES-style 8-color pixel art?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Pick the NES style. Your image is quantized to the 8-color NES hardware palette with pixel grid sampling. The result looks like an 8-bit Nintendo Entertainment System sprite or background tile.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between ordered dithering and error diffusion?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Ordered dithering (Bayer) uses a fixed threshold matrix producing a regular dot pattern — looks clean and predictable, like a Game Boy screen. Error diffusion (Floyd-Steinberg) pushes quantization error to neighbors producing organic noise that better preserves gradients. Pick Bayer for clean retro look, Floyd-Steinberg for natural shading.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is the image to pixel art tool free and private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free, no signup, no watermark, no daily limit. Your image never leaves your device — all pixelation runs locally in your browser using the HTML5 Canvas API. There is no server upload and no copy of your photo saved anywhere.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I convert to pixel art?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload JPG, PNG, WebP, GIF (first frame), and BMP files. You can download the pixelated image as PNG (best for graphics with transparency), JPG (smallest for photos), or WebP (modern, smallest file size).',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I adjust the pixel size of the pixel art output?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Use the pixel size slider to control how blocky the output looks. Smaller pixel size keeps more detail; larger pixel size gives chunkier retro pixels. The preview updates live as you drag.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image to Pixel Art', item: 'https://qrendless.pro/image-to-pixel/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image to Pixel Art — 8 Styles (Game Boy, NES, Dither)',
  description:
    'Free online image to pixel art converter. 8 retro pixel styles: Classic, Game Boy DMG, NES, 1-bit threshold, Floyd-Steinberg dither, Bayer ordered dither, CGA 4-color, palette quantize. 100% browser-based — no server upload, no signup, no watermark.',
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
      <ImageToPixelClient />
    </>
  );
}
