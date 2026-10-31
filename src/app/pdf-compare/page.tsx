import type { Metadata } from 'next';
import PdfCompareClient from './PdfCompareClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free PDF Compare Online — Compare Two PDFs Side by Side | QREndless'),
  description: buildSeoDescription('Free online PDF compare tool. Upload two PDFs and see the text differences side by side. Green = added, red = removed, gray = unchanged. Download a comparison report as HTML. 100% browser-based — your PDFs never leave your device.'),
  keywords: [
    'pdf compare',
    'compare pdf online',
    'free pdf compare',
    'compare two pdfs',
    'pdf diff',
    'pdf difference checker',
    'compare pdf files',
    'pdf text compare',
    'pdf comparison tool',
    'compare pdf side by side',
    'pdf diff tool',
    'pdf changes',
    'pdf version compare',
    'compare pdf documents',
    'pdf compare free',
    'pdf compare no signup',
    'browser-based pdf compare',
    'pdf diff online',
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
    canonical: 'https://qrendless.pro/pdf-compare/',
    languages: {
      en: 'https://qrendless.pro/pdf-compare/',
      'x-default': 'https://qrendless.pro/pdf-compare/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free PDF Compare Online — Compare Two PDFs Side by Side | QREndless'),
    description: buildSeoDescription('Free online PDF compare tool. Upload two PDFs and see the text differences side by side. 100% browser-based — no signup, no server upload.'),
    url: 'https://qrendless.pro/pdf-compare/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free PDF Compare — Compare Two PDFs Side by Side | QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free PDF Compare Online — Compare Two PDFs Side by Side | QREndless'),
    description: buildSeoDescription('Free online PDF compare tool. Upload two PDFs and see the text differences side by side. 100% browser-based.'),
    images: ['/og-image.jpg'],
  },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PDF Compare',
  description:
    'Free online PDF compare tool. Upload an original and a modified PDF and see the text differences side by side. The tool extracts text from both PDFs with pdf.js, then runs a line-level LCS diff. Added lines are green, removed lines are red, unchanged lines are gray. Download the result as an HTML report. 100% browser-based — no server uploads, no signup, no watermark. Note: this tool compares text content only, not visual layout or images.',
  url: 'https://qrendless.pro/pdf-compare/',
  applicationCategory: 'UtilityApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
  featureList: [
    'Compare two PDFs side by side',
    'Extracts text from every page with pdf.js',
    'Line-level LCS diff for clean results',
    'Color-coded: green = added, red = removed, gray = unchanged',
    'Page-by-page comparison',
    'Count of added, removed, and unchanged lines',
    'Download comparison report as HTML',
    '100% browser-based — no signup, no watermark, no server upload',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the PDF compare tool free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Compare one pair of PDFs or a hundred — same free price forever.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the PDF compare tool work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool loads both PDFs inside your browser using pdf.js. It extracts the text from every page in reading order. Then it runs a simple LCS (longest common subsequence) line diff between the original and the modified version. Added lines are shown in green, removed lines in red, and unchanged lines in gray. You can download the result as a single HTML file. Nothing is sent to a server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my PDF uploaded to a server?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Your PDFs never leave your device. All text extraction and diffing happens inside your browser using pdf.js. There is no upload, no server copy, no tracking. 100% private.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the tool compare visual layout or images?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. This tool compares text content only, not visual layout or images. If you move a paragraph, change a font, or swap an image, the text may be the same so the diff may show no changes. For a visual pixel-diff, use a dedicated image-compare tool on rendered page images.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is LCS diff?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'LCS stands for Longest Common Subsequence. It is a simple algorithm that finds the longest run of lines that are the same in both versions, then marks the rest as added or removed. The result is a clean, easy-to-read list of changes. It is the same idea used by most text-diff tools.',
      },
    },
    {
      '@type': 'Question',
      name: 'What happens if the two PDFs have different page counts?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The tool compares all the text from both PDFs. Lines that only appear in the longer PDF are shown as added (green). The tool shows the total count of added, removed, and unchanged lines so you can see at a glance how different the two files are.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I compare scanned PDFs?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Scanned PDFs are images, not text. This tool reads the text layer inside real PDFs. If a PDF is just photos of pages, the text layer is empty and the diff will be empty. Run an OCR tool first to add a text layer, then use this compare tool.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will the diff match my exact words?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Usually yes. The tool rebuilds lines from the PDF text in reading order. If a PDF has unusual text spacing, very wide columns, or strange font metrics, two words on the same visual line may split into two diff lines. The result is still useful for spotting changes — it just may not be pixel-perfect.',
      },
    },
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'PDF Compare', item: 'https://qrendless.pro/pdf-compare/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/og-image.jpg',
  url: 'https://qrendless.pro/og-image.jpg',
  name: 'Free PDF Compare — Compare Two PDFs Side by Side',
  description:
    'Preview of the QREndless PDF compare tool. Upload two PDFs, see text differences side by side, download the report as HTML. 100% browser-based.',
  width: '1200',
  height: '630',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function PdfComparePage() {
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
      <PdfCompareClient />
    </>
  );
}
