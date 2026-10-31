import type { Metadata } from 'next';
import ImageExifRemoverClient from './ImageExifRemoverClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image EXIF Remover — Strip Photo Metadata for Privacy | QREndless'),
  description: buildSeoDescription('Remove EXIF metadata from photos online free. Strip GPS, camera data, timestamps for privacy. JPG, PNG, WebP. No upload, 100% browser-based.'),
  keywords: [
    'remove exif data',
    'strip photo metadata',
    'delete gps from photo',
    'privacy image cleaner',
    'exif remover online',
    'free exif remover',
    'remove metadata from photo',
    'delete photo metadata',
    'strip exif from jpg',
    'remove location from photo',
    'remove camera info from image',
    'online exif stripper',
    'photo privacy tool',
    'clean exif from image',
    'remove geotag from photo',
    'strip timestamp from photo',
    'image metadata eraser',
    'browser based exif remover',
    'photo exif cleaner free',
    'free online metadata remover no signup',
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
    canonical: 'https://qrendless.pro/image-exif-remover/',
    languages: {
      en: 'https://qrendless.pro/image-exif-remover/',
      'x-default': 'https://qrendless.pro/image-exif-remover/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image EXIF Remover — Strip Photo Metadata for Privacy | QREndless'),
    description: buildSeoDescription('Remove EXIF metadata from photos online free. Strip GPS, camera data, timestamps for privacy. JPG, PNG, WebP. No upload, 100% browser-based.'),
    url: 'https://qrendless.pro/image-exif-remover/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image EXIF Remover — Strip Photo Metadata for Privacy | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image EXIF Remover — Strip Photo Metadata for Privacy | QREndless'),
    description: buildSeoDescription('Remove EXIF metadata from photos online free. Strip GPS, camera data, timestamps for privacy. JPG, PNG, WebP. No upload, 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image EXIF Remover',
  description:
    'Free online EXIF metadata remover. Strip GPS location, camera make and model, lens info, aperture, shutter speed, ISO, timestamps, and software tags from your photos in one click. Save the cleaned image as JPG, PNG, or WebP. 100% browser-based using the HTML5 Canvas API — no server uploads, no signup, no watermark, perfect for protecting your privacy before posting online.',
  url: 'https://qrendless.pro/image-exif-remover/',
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
    'Remove GPS location data from photos',
    'Strip camera make, model, and lens info',
    'Delete aperture, shutter speed, ISO settings',
    'Remove timestamps and software tags',
    'One-click remove all EXIF metadata',
    'Preview image before and after stripping',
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
      name: 'How do I remove EXIF data from a photo for free online?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Open the tool in your browser, drag or pick your photo, click the Remove EXIF button, then click Download to save the cleaned image as PNG, JPG, or WebP. All GPS, camera, lens, aperture, shutter speed, ISO, timestamp, and software tags are stripped in one click.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is the EXIF remover free to use online?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Clean one photo or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my photo uploaded to a server when removing EXIF metadata?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your photo never leaves your device. All EXIF stripping happens inside your browser using the HTML5 Canvas API. The image is re-encoded locally with zero metadata, so there is no upload, no server, and no copy of your photo saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What kind of metadata does the EXIF remover strip?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'It strips all EXIF metadata including GPS location coordinates, camera make and model, lens information, aperture (f-number), shutter speed, ISO, focal length, white balance, timestamp and date taken, orientation tag, software used, and copyright tags. The output image is identical visually but contains zero hidden metadata.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why should I remove EXIF metadata from my photos before posting?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'EXIF metadata can reveal your home or workplace GPS coordinates, the exact camera and lens you own, when and how a photo was taken, and even the editing software you used. Stripping EXIF before posting to social media, forums, or marketplaces protects your privacy and prevents strangers from geolocating you.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I remove EXIF from?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload JPG, PNG, WebP, and BMP files. The cleaned image can be downloaded as PNG (best for graphics with transparency), JPG (smallest for photos), or WebP (modern, smallest file size). The output file always has zero metadata.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does removing EXIF reduce image quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No visual quality loss. The image pixels are re-encoded unchanged — only the hidden metadata block is dropped. JPG and WebP let you pick a quality level if you also want to reduce file size; PNG preserves pixels exactly.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I see the EXIF metadata before removing it?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes — use the Image EXIF Viewer at https://qrendless.pro/image-exif-viewer/ to inspect every EXIF tag (camera, lens, GPS, exposure, date) before stripping it here. That way you can confirm what data you are about to delete.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image EXIF Remover', item: 'https://qrendless.pro/image-exif-remover/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image EXIF Remover — Strip Photo Metadata for Privacy Online',
  description:
    'Free online EXIF metadata remover. Strip GPS location, camera make and model, lens info, aperture, shutter speed, ISO, timestamps, and software tags from your photos in one click. Download PNG, JPG, or WebP. 100% browser-based — no server upload, no signup, no watermark.',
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
      <ImageExifRemoverClient />
    </>
  );
}
