import type { Metadata } from 'next';
import CategoryHubClient from '@/components/shared/CategoryHubClient';
import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';
import { hubItemListJsonLd, hubFaqJsonLd } from '@/lib/category-hub-seo';

const SEO_TITLE = 'Free Image Tools — Resize, Crop, Convert | QREndless'; // 52 raw chars (≤60)
const SEO_DESC =
  '19 free image tools — resize, crop, rotate, upscale, watermark, convert and strip EXIF. Everything runs on your device: no photo uploads, no sign-up.';

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  keywords: [
    'free image tools',
    'image resizer online',
    'image cropper',
    'bulk image resizer',
    'image upscaler',
    'image converter free',
    'photo compressor online',
    'remove exif data online',
    'image watermark free',
    'resize image in cm',
    'instagram image size resizer',
    'image tools no upload',
  ],
  creator: 'QREndless',
  publisher: 'QREndless',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://qrendless.pro/image-tools/',
    languages: {
      en: 'https://qrendless.pro/image-tools/',
      'x-default': 'https://qrendless.pro/image-tools/',
    },
  },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/image-tools/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
  },
};

export default function ImageToolsHubPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(hubItemListJsonLd('image')) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(hubFaqJsonLd('image')) }}
      />
      <CategoryHubClient kind="image" />
    </>
  );
}
