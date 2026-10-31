import type { Metadata } from 'next';
import PdfToMarkdownClient from './PdfToMarkdownClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF to Markdown Converter Online — Extract Text as Markdown | QREndless'),
  description: buildSeoDescription('Free online PDF to Markdown converter. Extract text content from each PDF page and download a clean .md file with headings, lists, and paragraphs. No signup, no watermark, no server upload. 100% browser-based — your PDF never leaves your device.'),
  keywords: [
    'pdf to markdown',
    'pdf to markdown converter',
    'convert pdf to markdown',
    'pdf to md',
    'pdf to md converter',
    'free pdf to markdown',
    'pdf to markdown online',
    'extract text from pdf',
    'pdf to text markdown',
    'pdf text extractor',
    'pdf to markdown no signup',
    'pdf to markdown browser based',
    'pdf to markdown no watermark',
    'pdf to markdown converter online',
    'extract pdf content to markdown',
    'pdf to md file',
    'pdf to github markdown',
    'pdf text to markdown',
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
    canonical: 'https://qrendless.pro/pdf-to-markdown/',
    languages: {
      en: 'https://qrendless.pro/pdf-to-markdown/',
      'x-default': 'https://qrendless.pro/pdf-to-markdown/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF to Markdown Converter Online — Extract Text as Markdown | QREndless'),
    description: buildSeoDescription('Free online PDF to Markdown converter. Extract text content from each PDF page into clean Markdown with headings, lists, and paragraphs. 100% browser-based, no signup, no watermark.'),
    url: 'https://qrendless.pro/pdf-to-markdown/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF to Markdown Converter — Extract Text as Markdown | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF to Markdown Converter Online — Extract Text as Markdown | QREndless'),
    description: buildSeoDescription('Free online PDF to Markdown converter. Extract text content from each PDF page into clean Markdown. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF to Markdown Converter',
  description:
    'Free online PDF to Markdown converter. Extract the text content from each PDF page using pdf.js and rebuild it as a clean Markdown file with headings, lists, and paragraphs. 100% browser-based — no server uploads, no signup, no watermark.',
  url: 'https://qrendless.pro/pdf-to-markdown/',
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
    'Detect headings from larger text size',
    'Detect bullet list items from bullet characters',
    'Keep paragraph breaks where the PDF has them',
    'Output one .md file with all pages in order',
    'Preview the extracted Markdown before download',
    'Copy the Markdown straight to your clipboard',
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
      name: 'Is the PDF to Markdown converter free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF to Markdown converter work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads your PDF inside your browser using pdf.js. For each page, it reads the text content with its positions and font sizes. It then groups text items into lines, finds headings by looking at larger font sizes, finds bullet list items by looking at bullet characters, and keeps paragraph breaks where the PDF has them. The result is one Markdown file with all pages in order. Nothing is sent to a server.',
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
      name: 'Does the Markdown keep the original PDF layout?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Not pixel-perfect. This tool extracts text content into clean Markdown. It keeps paragraph and line breaks where the PDF has them and guesses headings from larger fonts, but it does not preserve multi-column layouts, fonts, colors, or images. For a pixel-perfect snapshot, use a PDF to JPG tool instead.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the tool detect headings?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'For each page, the tool computes the median font size of all lines on that page. Lines with a font size much larger than the median become H1 (#), H2 (##), or H3 (###) based on how much larger they are. This is a best-guess heuristic — it works well for clean PDFs but may miss headings on PDFs with mixed font sizes.',
      },
    },
    {
      '@type': 'Question',
      name: 'What about images and tables in the PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Images are not extracted — only text. Table text is pulled out in reading order, but the table structure is not preserved. If the PDF is a scanned image with no real text, the Markdown will be empty because there is no text layer inside the PDF. Use an OCR tool first if you need scanned PDFs converted.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I edit the Markdown after download?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The output is plain Markdown text. Open it in any text editor, Notion, Obsidian, GitHub, or any Markdown app. Change the words, fix the heading levels, restyle with bold or links, and reuse the text in a blog, doc, or note.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the converter work on a scanned PDF?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Scanned PDFs are images, not text. This tool reads the text layer that real PDFs have inside. If the PDF is just photos of pages, the text layer is empty and the Markdown will be empty. Run an OCR tool first to add a text layer, then use this converter.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF to Markdown', item: 'https://qrendless.pro/pdf-to-markdown/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF to Markdown Converter — Extract Text as Markdown',
  description:
    'Preview of the QREndless PDF to Markdown converter. Upload a PDF, extract the text content from each page, preview, and download as a clean .md file. 100% browser-based.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfToMarkdownPage() {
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
      <PdfToMarkdownClient />
    </>
  );
}
