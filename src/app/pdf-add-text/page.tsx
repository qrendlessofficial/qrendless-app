import type { Metadata } from 'next';
import PdfAddTextClient from './PdfAddTextClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Add Text to PDF Online — Write Text on PDF Pages | QREndless'),
  description: buildSeoDescription('Free online PDF text tool. Add text on any page at any position with custom font size, color, and opacity. Pick pages and click on a preview to place the text. No signup, no watermark, no server upload. 100% browser-based — your PDF never leaves your device.'),
  keywords: [
    'add text to pdf',
    'write text on pdf',
    'pdf text tool',
    'add text to pdf online',
    'free add text to pdf',
    'add text to pdf free',
    'write on pdf',
    'pdf text editor',
    'add text to pdf no signup',
    'add text to pdf browser based',
    'add text to pdf no watermark',
    'add text to pdf converter',
    'add text to pdf tool',
    'insert text in pdf',
    'place text on pdf page',
    'pdf text overlay',
    'pdf text stamp',
    'type on pdf',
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
    canonical: 'https://qrendless.pro/pdf-add-text/',
    languages: {
      en: 'https://qrendless.pro/pdf-add-text/',
      'x-default': 'https://qrendless.pro/pdf-add-text/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Add Text to PDF Online — Write Text on PDF Pages | QREndless'),
    description: buildSeoDescription('Free online PDF text tool. Add text on any page at any position with custom font size, color, and opacity. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-add-text/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free Add Text to PDF Online — Write Text on PDF Pages | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Add Text to PDF Online — Write Text on PDF Pages | QREndless'),
    description: buildSeoDescription('Free online PDF text tool. Add text on any page at any position with custom font size, color, and opacity. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Add Text to PDF',
  description:
    'Free online PDF text tool. Add text on any page at any position with custom font size, color, opacity, and rotation. Pick a page, type your text, set the size and color, then click on a preview to place the text. 100% browser-based using pdf-lib — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-add-text/',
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
    'Add text on any single page or every page',
    'Pick font size from 8 to 72 points',
    'Pick any color with the color picker',
    'Set opacity from 0% to 100%',
    'Set rotation from 0 to 360 degrees',
    'Type X and Y to place text precisely',
    'Click on the preview to place the text',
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
      name: 'Is the add text to PDF tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Add text to one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the add text to PDF tool work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library. You type your text, pick a font size, color, opacity, and rotation. The tool calls page.drawText() with your settings on the page you pick, then saves the result. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All text drawing happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I position the text on the page?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Two ways: type X and Y in the inputs (in points from the bottom-left corner), or click on the preview image to place the text exactly where you want it. The preview shows where the text will appear before you click Add Text.',
      },
    },
    {
      '@type': 'Question',
      name: 'How is this different from the watermark tool?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The watermark tool stamps one piece of text on every page in a preset position. This tool lets you place text precisely on one page (or every page) at exact X and Y coordinates, with full control over font size, color, opacity, and rotation. Use the watermark tool for "DRAFT" or "CONFIDENTIAL". Use this tool for notes, labels, dates, signatures, or precise text placement.',
      },
    },
    {
      '@type': 'Question',
      name: 'What font does the tool use?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool uses the standard Helvetica font that pdf-lib embeds by default. This is a clean sans-serif font that works for almost any use. Custom fonts are not supported yet because they would require uploading the font file to your browser.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I add text on more than one page?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Pick "All Pages" to add the same text on every page, or "Specific Page" to add it on one page. You can run the tool multiple times on the result if you want different text on different pages.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I add text to a password-protected PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then add text to that copy here.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Add Text to PDF', item: 'https://qrendless.pro/pdf-add-text/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free Add Text to PDF Online — Write Text on PDF Pages',
  description:
    'Preview of the QREndless add text to PDF tool. Upload a PDF, type your text, pick font size, color, and opacity, click on a preview to place the text, and download. 100% browser-based.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfAddTextPage() {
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
      <PdfAddTextClient />
    </>
  );
}
