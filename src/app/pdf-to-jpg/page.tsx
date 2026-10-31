import type { Metadata } from 'next';
import PdfToJpgClient from './PdfToJpgClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF to JPG Converter Online — PDF to Images | QREndless'),
  description: buildSeoDescription('Free online PDF to JPG converter. Turn each PDF page into a JPG or PNG image, then download all as a ZIP. No signup, no watermark, no server upload. 100% browser-based — your PDF never leaves your device.'),
  keywords: [
    'pdf to jpg',
    'pdf to jpg converter',
    'pdf to image',
    'pdf to png',
    'convert pdf to jpg',
    'pdf to jpg online',
    'free pdf to jpg',
    'pdf to jpg free',
    'pdf to images',
    'extract images from pdf',
    'pdf pages to jpg',
    'save pdf as jpg',
    'pdf to jpg no signup',
    'pdf to jpg browser based',
    'pdf to jpg no watermark',
    'pdf to image converter online',
    'pdf screenshot to jpg',
    'pdf to jpeg',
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
    canonical: 'https://qrendless.pro/pdf-to-jpg/',
    languages: {
      en: 'https://qrendless.pro/pdf-to-jpg/',
      'x-default': 'https://qrendless.pro/pdf-to-jpg/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF to JPG Converter Online — PDF to Images | QREndless'),
    description: buildSeoDescription('Free online PDF to JPG converter. Render each PDF page as a JPG or PNG image, then download all as a ZIP. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-to-jpg/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF to JPG Converter — PDF to Images | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF to JPG Converter Online — PDF to Images | QREndless'),
    description: buildSeoDescription('Free online PDF to JPG converter. Render each page as JPG or PNG, download all as ZIP. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF to JPG Converter',
  description:
    'Free online PDF to JPG converter. Render each PDF page as a JPG or PNG image, then download all pages bundled as a ZIP file. 100% browser-based using pdf.js and the HTML5 Canvas API — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-to-jpg/',
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Convert every PDF page to a JPG or PNG image',
    'Pick image quality (50% to 100%)',
    'Pick render scale (1x to 3x)',
    'Download all images bundled as a single ZIP',
    'Live thumbnails after conversion',
    'Works for any PDF size',
    '100% browser-based using pdf.js and Canvas',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF to JPG converter free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF to JPG converter work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF inside your browser using pdf.js. For each page, it draws the page onto an HTML5 canvas, then saves the canvas as a JPG or PNG file. All images are zipped together so you get one neat download. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All rendering happens inside your browser using pdf.js and the Canvas API. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I get?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can pick JPG (smaller, best for photos) or PNG (lossless, best for text and sharp lines). For JPG you can also pick a quality level from 50% to 100%.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I choose the image quality?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. For JPG, drag the quality slider from 50% to 100%. Lower quality means smaller files. Higher quality means sharper images. PNG is always lossless so the slider is not used for PNG.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I download all the images?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Click "Convert to Images". When done, all images are bundled into one ZIP file. Click "Download ZIP" to save it. Unzip the file to get every page as a separate image.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the render scale?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'PDFs are vector files, so you can render them at any size. Scale 1x is the default page size. Scale 2x gives double the resolution (sharper, larger files). Scale 3x gives triple resolution (sharpest, biggest files).',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the converter work on my phone?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The tool works on any modern browser — desktop, tablet, or phone. It is mobile-first and touch-friendly. Just open the page, pick a PDF, and convert.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF to JPG', item: 'https://qrendless.pro/pdf-to-jpg/' },
  ],
};

export default function PdfToJpgPage() {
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
      <PdfToJpgClient />
    </>
  );
}
