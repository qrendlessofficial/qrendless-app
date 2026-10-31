import type { Metadata } from 'next';
import PdfToHtmlClient from './PdfToHtmlClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF to HTML Converter Online — Extract Text from PDF | QREndless'),
  description: buildSeoDescription('Free online PDF to HTML converter. Extract text content from each PDF page and download a clean HTML file. No signup, no watermark, no server upload. 100% browser-based — your PDF never leaves your device.'),
  keywords: [
    'pdf to html',
    'pdf to html converter',
    'convert pdf to html',
    'pdf to html online',
    'free pdf to html',
    'pdf to html free',
    'extract text from pdf',
    'pdf to text html',
    'pdf text extractor',
    'pdf to web page',
    'pdf to html no signup',
    'pdf to html browser based',
    'pdf to html no watermark',
    'pdf to html converter online',
    'extract pdf content to html',
    'pdf to html5',
    'pdf to html text',
    'pdf text to html',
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
    canonical: 'https://qrendless.pro/pdf-to-html/',
    languages: {
      en: 'https://qrendless.pro/pdf-to-html/',
      'x-default': 'https://qrendless.pro/pdf-to-html/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF to HTML Converter Online — Extract Text from PDF | QREndless'),
    description: buildSeoDescription('Free online PDF to HTML converter. Extract text content from each PDF page into clean HTML. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-to-html/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF to HTML Converter — Extract Text from PDF | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF to HTML Converter Online — Extract Text from PDF | QREndless'),
    description: buildSeoDescription('Free online PDF to HTML converter. Extract text content from each PDF page into clean HTML. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF to HTML Converter',
  description:
    'Free online PDF to HTML converter. Extract the text content from each PDF page using pdf.js and rebuild it as a clean, readable HTML file you can edit, search, or paste into a blog post. 100% browser-based — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-to-html/',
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
    'Extract text content from every page of a PDF',
    'Rebuild each page as a clean HTML section',
    'Preview the extracted text before download',
    'One HTML file with all pages in order',
    'Keeps paragraph and line breaks where possible',
    'Works on any PDF size',
    '100% browser-based using pdf.js',
    'No signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF to HTML converter free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF to HTML converter work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF inside your browser using pdf.js. For each page, it reads the text content with its positions, then rebuilds it as HTML blocks. All pages are joined into one HTML file you can preview and download. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDF never leaves your device. All text extraction happens inside your browser using pdf.js. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the HTML keep the original PDF layout?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Not pixel-perfect. This tool extracts text content into clean HTML. It keeps paragraph and line breaks where the PDF has them, but it does not preserve complex multi-column layouts, fonts, colors, or images. For a pixel-perfect snapshot, use a PDF to JPG tool instead.',
      },
    },
    {
      '@type': 'Question',
      name: 'What about images and tables in the PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Images are not extracted — only text. Table text is pulled out in reading order. If the PDF is a scanned image with no real text, the HTML will be empty because there is no text layer inside the PDF. Use an OCR tool first if you need scanned PDFs converted.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I edit the HTML after download?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The output is plain HTML with standard tags. Open it in any text editor or HTML editor, change the words, restyle with CSS, and reuse the text in a blog post, email, or web page.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the tool work on a scanned PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Scanned PDFs are images, not text. This tool reads the text layer that real PDFs have inside. If the PDF is just photos of pages, the text layer is empty and the HTML will be empty. Run an OCR tool first to add a text layer, then use this converter.',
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
    { '@type': 'ListItem', position: 2, name: 'PDF to HTML', item: 'https://qrendless.pro/pdf-to-html/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF to HTML Converter — Extract Text from PDF',
  description:
    'Preview of the QREndless PDF to HTML converter. Upload a PDF, extract the text content from each page, preview, and download as a clean HTML file. 100% browser-based.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfToHtmlPage() {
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
      <PdfToHtmlClient />
    </>
  );
}
