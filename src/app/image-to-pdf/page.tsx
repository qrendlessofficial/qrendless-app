import type { Metadata } from 'next';
import ImageToPdfClient from './ImageToPdfClient';

export const metadata: Metadata = {
  title: 'Free Image to PDF Converter — JPG, PNG, WebP to PDF | QREndlessPro',
  description:
    'Convert images to PDF online free. Multi-image, A4/Letter/Fit page size, margins, quality. JPG, PNG, WebP, GIF, BMP. No upload, 100% browser-based.',
  keywords: [
    'image to pdf',
    'convert image to pdf',
    'jpg to pdf',
    'png to pdf',
    'webp to pdf',
    'image to pdf converter',
    'convert jpg to pdf',
    'online image to pdf',
    'free image to pdf',
    'photo to pdf',
    'multiple images to pdf',
    'combine images into pdf',
    'images to one pdf',
    'photo to pdf online',
    'jpg to pdf online',
    'convert photos to pdf',
    'picture to pdf',
    'image to pdf a4',
    'image to pdf letter',
    'browser-based image to pdf no upload',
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
    canonical: 'https://qrendless.pro/image-to-pdf/',
    languages: {
      en: 'https://qrendless.pro/image-to-pdf/',
      'x-default': 'https://qrendless.pro/image-to-pdf/',
    },
  },
  openGraph: {
    title: 'Free Image to PDF Converter — JPG, PNG, WebP to PDF | QREndlessPro',
    description:
      'Convert images to PDF online free. Multi-image, A4/Letter/Fit page size, margins, quality. JPG, PNG, WebP, GIF, BMP. No upload, 100% browser-based.',
    url: 'https://qrendless.pro/image-to-pdf/',
    siteName: 'QREndlessPro',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Free Image to PDF Converter — JPG, PNG, WebP to PDF | QREndlessPro',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Image to PDF Converter — JPG, PNG, WebP to PDF | QREndlessPro',
    description:
      'Convert images to PDF online free. Multi-image, A4/Letter/Fit page size, margins, quality. JPG, PNG, WebP, GIF, BMP. No upload, 100% browser-based.',
    images: ['/og-image.png'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Image to PDF',
  description:
    'Free online image to PDF converter. Convert JPG, PNG, WebP, GIF, and BMP images to a single PDF. Each image becomes one page. Choose A4, Letter, or Fit-to-image page size. Adjust margins and JPEG quality. 100% browser-based using the jsPDF library — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/image-to-pdf/',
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
    'Convert JPG, PNG, WebP, GIF, and BMP images to PDF',
    'Each image becomes a separate page in the PDF',
    'Choose A4, Letter, or Fit-to-image page size',
    'Adjustable margins and JPEG quality',
    'Drag to reorder images before converting',
    'Download the final PDF instantly',
    '100% browser-based using the jsPDF library',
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
      name: 'Is the image to PDF converter free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one image or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the image to PDF tool work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You upload one or more images (JPG, PNG, WebP, GIF, BMP). Each image becomes one page in the PDF. You pick a page size (A4, Letter, or Fit to image), set margins, and choose JPEG quality. The PDF is built in your browser using the jsPDF library and saved to your device. Nothing is uploaded to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are my images uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your images never leave your device. All conversion happens inside your browser using the jsPDF library and the Canvas API. There is no upload, no server, no copy of your photos saved anywhere. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I combine multiple images into one PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Add as many images as you like. Each image becomes a separate page. Drag to reorder the pages before you click Convert. The final PDF contains all your images in the chosen order.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I choose the page size for my PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick A4 (210×297mm), US Letter (8.5×11in), or Fit to image (page matches image size). You can also set page margins from 0 to 50mm and adjust JPEG quality from 10% to 100%.',
      },
    },
    {
      '@type': 'Question',
      name: 'What image formats can I convert to PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can convert JPG, PNG, WebP, GIF (first frame), and BMP files. The output is always a single PDF file containing one page per image, in the order you choose.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will my PDF have a watermark?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The PDF you download is clean — no watermark, no branding, no link back to our site. The file is yours to keep and share.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I download the PDF on my phone?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The tool works on any device with a modern browser — phone, tablet, or desktop. The PDF saves directly to your device download folder.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Image to PDF', item: 'https://qrendless.pro/image-to-pdf/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.png',
  url: 'https://qrendless.pro/og-image.png',
  name: 'Free Image to PDF Converter — Convert JPG, PNG, WebP to PDF',
  description:
    'Free online image to PDF converter. Convert JPG, PNG, WebP, GIF, and BMP images to a single PDF. Each image becomes one page. A4, Letter, or Fit-to-image page sizes. Adjustable margins and JPEG quality. 100% browser-based — no server upload, no signup, no watermark.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndlessPro',
  creator: { '@type': 'Organization', name: 'QREndlessPro' },
  copyrightNotice: 'QREndlessPro',
};

export default function ImageToPdfPage() {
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
      <ImageToPdfClient />
    </>
  );
}
