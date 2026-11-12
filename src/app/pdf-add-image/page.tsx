import type { Metadata } from 'next';
import PdfAddImageClient from './PdfAddImageClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Add Image to PDF Online — Put Logo or Photo in PDF'),
  description: buildSeoDescription('Free online PDF image tool. Add logos, photos, stamps, or signatures anywhere on any page. Click on a preview to place, set size, opacity, and rotation. PNG, JPG, WebP, GIF, BMP, SVG. No signup, no watermark, no server upload. 100% browser-based.'),
  keywords: [
    'add image to pdf',
    'insert picture in pdf',
    'add logo to pdf',
    'put image on pdf',
    'add photo to pdf online',
    'add stamp to pdf',
    'add signature image to pdf',
    'pdf image overlay',
    'insert logo in pdf',
    'add image to pdf free',
    'add image to pdf no signup',
    'add image to pdf no watermark',
    'add image to pdf browser based',
    'place image on pdf page',
    'png to pdf overlay',
    'jpg into pdf',
    'pdf letterhead logo',
    'add image to all pdf pages',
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
    canonical: 'https://qrendless.pro/pdf-add-image/',
    languages: {
      en: 'https://qrendless.pro/pdf-add-image/',
      'x-default': 'https://qrendless.pro/pdf-add-image/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Add Image to PDF Online — Put Logo or Photo in PDF'),
    description: buildSeoDescription('Free online PDF image tool. Add logos, photos, stamps, or signatures anywhere on any page. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-add-image/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Add Image to PDF Online — Put Logo or Photo in PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Add Image to PDF Online — Put Logo or Photo in PDF'),
    description: buildSeoDescription('Free online PDF image tool. Add logos, photos, stamps, or signatures anywhere on any page. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Add Image to PDF',
  description:
    'Free online PDF image tool. Add logos, photos, stamps, or signatures anywhere on any page with size, opacity, and rotation control. Click on a preview to place the image. 100% browser-based using pdf-lib — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-add-image/',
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
    'Add images on any single page or every page',
    'PNG, JPG, WebP, GIF, BMP, and SVG supported',
    'Transparent PNG logos keep their transparency',
    'Set image width from 3% to 100% of page width',
    'Set opacity from 5% to 100%',
    'Rotate from 0 to 359 degrees',
    'Click on the preview to place the image',
    'Undo, remove, and clear placements before saving',
    '100% browser-based using pdf-lib',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the add image to PDF tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Add images to one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the add image to PDF tool work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library. You upload an image, set the size, opacity, and rotation, then click on the page preview. The tool calls page.drawImage() with your settings, then saves the result. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF and images never leave your device. All image embedding happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'Which image formats can I add to a PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'PNG, JPG, WebP, GIF, BMP, and SVG all work. Every image is converted to PNG inside your browser first, so transparent PNG logos keep their transparency in the final PDF.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I position the image on the page?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Click on the page preview — the click point becomes the top-left corner of the image. The preview shows exactly where the image will appear. You can undo, remove single placements, or clear the page before saving.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I add the same image to every page?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Switch "Place on" to "Every page" and one click stamps the image on all pages at the same relative position. This is ideal for letterheads, seals, and repeated logos.',
      },
    },
    {
      '@type': 'Question',
      name: 'How is this different from the watermark tool?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The watermark tool stamps one text or logo across every page in preset positions with tiling. This tool places images anywhere you click, on any page, with per-placement size, opacity, and rotation. Use the watermark tool for uniform DRAFT stamps; use this tool for logos, photos, signatures, and mixed placements.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I add images to a password-protected PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then add images to that copy here.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Add Image to PDF', item: 'https://qrendless.pro/pdf-add-image/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Add Image to PDF Online — Put Logo or Photo in PDF',
  description:
    'Preview of the QREndless add image to PDF tool. Upload a PDF, place logos, photos, stamps, or signatures by clicking on the preview, set size, opacity, and rotation, and download. 100% browser-based.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfAddImagePage() {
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
      <PdfAddImageClient />
    </>
  );
}
