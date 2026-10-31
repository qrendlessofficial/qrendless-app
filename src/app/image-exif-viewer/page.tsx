import type { Metadata } from 'next';
import ExifViewerClient from './ExifViewerClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Image EXIF Viewer — View Photo Metadata & Camera Settings | QREndless'),
  description: buildSeoDescription('View EXIF data from photos online free. Camera, lens, aperture, shutter speed, GPS, date taken. Copy as JSON. No upload, 100% browser-based.'),
  keywords: [
    'exif viewer',
    'view exif data online',
    'check photo metadata',
    'image metadata viewer',
    'view camera settings from photo',
    'see exif data of image',
    'photo exif reader',
    'online exif inspector',
    'read exif from jpg',
    'view photo properties',
    'image exif checker',
    'photo metadata viewer free',
    'inspect exif data',
    'view aperture shutter speed iso',
    'read lens info from photo',
    'view gps from photo',
    'photo date taken viewer',
    'browser based exif viewer',
    'exif data extractor online',
    'free online metadata viewer no signup',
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
    canonical: 'https://qrendless.pro/image-exif-viewer/',
    languages: {
      en: 'https://qrendless.pro/image-exif-viewer/',
      'x-default': 'https://qrendless.pro/image-exif-viewer/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Image EXIF Viewer — View Photo Metadata & Camera Settings | QREndless'),
    description: buildSeoDescription('View EXIF data from photos online free. Camera, lens, aperture, shutter speed, GPS, date taken. Copy as JSON. No upload, 100% browser-based.'),
    url: 'https://qrendless.pro/image-exif-viewer/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Image EXIF Viewer — View Photo Metadata & Camera Settings | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Image EXIF Viewer — View Photo Metadata & Camera Settings | QREndless'),
    description: buildSeoDescription('View EXIF data from photos online free. Camera, lens, aperture, shutter speed, GPS, date taken. Copy as JSON. No upload, 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image EXIF Viewer',
  description:
    'Free online EXIF metadata viewer. Inspect every EXIF tag inside your photos: camera make and model, lens, focal length, aperture (f-number), shutter speed, ISO, white balance, GPS coordinates, date taken, orientation, software used, and copyright tags. Copy the full EXIF report as JSON. 100% browser-based using the ExifReader library — no server uploads, no signup, no watermark, perfect for understanding how a photo was captured before sharing or editing it.',
  url: 'https://qrendless.pro/image-exif-viewer/',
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
    'View camera make, model, and lens info',
    'Read aperture, shutter speed, ISO, focal length',
    'Show white balance, exposure mode, metering',
    'Display GPS coordinates on a map',
    'See date taken, orientation, software, copyright',
    'Grouped sections for easy scanning',
    'Copy full EXIF report as JSON',
    '100% browser-based using ExifReader library',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'How do I view EXIF data of a photo online for free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Open the tool in your browser, drag or pick your photo, and every EXIF tag is displayed instantly in grouped sections: camera, lens, exposure, GPS, dates, software. Use the Copy as JSON button to copy the full report to your clipboard.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is the EXIF viewer free to use online?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Inspect one photo or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my photo uploaded to a server when viewing EXIF data?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your photo never leaves your device. All EXIF parsing happens inside your browser using the ExifReader library. There is no upload, no server, and no copy of your photo saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What EXIF metadata can I view in my photos?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can view camera make and model, lens make and model, focal length, aperture (f-number), shutter speed (exposure time), ISO, white balance, exposure mode, metering mode, flash, GPS coordinates (latitude and longitude), date taken, orientation tag, software used, and copyright tags. Any tag absent from the file is simply not shown.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I copy the EXIF data as JSON?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Click the Copy as JSON button and the full EXIF report is copied to your clipboard as a valid JSON object. Paste it into a text editor, a spreadsheet, or a developer tool for further analysis.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I view EXIF data from?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can upload JPG, TIFF, WebP, and PNG files. JPG and TIFF are the most common carriers of EXIF metadata; WebP and PNG can also carry some EXIF tags. If a file has no EXIF block at all, the viewer shows an empty result so you know nothing is hidden.',
      },
    },
    {
      '@type': 'Question',
      name: 'Why would I want to view EXIF metadata?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'EXIF metadata tells you exactly how a photo was captured — the camera, lens, aperture, shutter speed, ISO, focal length, white balance, date, and even GPS location. Photographers use it to learn from their own shots, buyers use it to verify authenticity, and travelers use it to remember where a photo was taken.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I remove EXIF metadata after viewing it?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes — use the Image EXIF Remover at https://qrendless.pro/image-exif-remover/ to strip every EXIF tag from your photo in one click and save the cleaned image as PNG, JPG, or WebP before sharing.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image EXIF Viewer', item: 'https://qrendless.pro/image-exif-viewer/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Image EXIF Viewer — View Photo Metadata & Camera Settings Online',
  description:
    'Free online EXIF metadata viewer. Inspect camera, lens, aperture, shutter speed, ISO, focal length, white balance, GPS coordinates, date taken, orientation, software, and copyright tags in your photos. Copy full report as JSON. 100% browser-based — no server upload, no signup, no watermark.',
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
      <ExifViewerClient />
    </>
  );
}
