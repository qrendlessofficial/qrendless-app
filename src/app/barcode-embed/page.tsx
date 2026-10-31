import type { Metadata } from 'next';
import BarcodeEmbedClient from './BarcodeEmbedClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Barcode Embed Widget — HTML Code for Any Website | QREndless'),
  description: buildSeoDescription('Free barcode embed widget. Generate clean HTML code to embed barcodes on your website. 100+ types (Code128, EAN-13, UPC-A, Data Matrix, PDF417, QR Code). Live preview via bwip-js. Two modes: data URI or hosted URL. No signup.'),
  keywords: [
    'barcode embed widget',
    'barcode HTML code',
    'embed barcode on website',
    'barcode image URL',
    'free barcode widget',
    'barcode embed code generator',
    'Code128 embed',
    'EAN-13 HTML code',
    'QR code embed widget',
    'barcode img tag',
    'barcode snippet',
    'barcode iframe alternative',
    'static barcode HTML',
    // SEO long-tail additions (Discover / AdSense)
    'barcode embed widget html',
    'add barcode to website free',
    'free barcode widget for website',
    'barcode iframe embed code',
    'embed ean 13 in html',
    'barcode html snippet generator',
    'embed barcode in wordpress',
    'barcode widget for blog',
    'barcode embed for website free',
    'html barcode embed code',
    'barcode javascript embed',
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
    canonical: 'https://qrendless.pro/barcode-embed/',
    languages: {
      en: 'https://qrendless.pro/barcode-embed/',
      'x-default': 'https://qrendless.pro/barcode-embed/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free Barcode Embed Widget — HTML Code for Any Website | QREndless'),
    description: buildSeoDescription('Generate clean, copy-ready HTML to embed barcodes on any website. 100+ types, real-time preview via bwip-js, two embed modes (data URI or hosted URL). Free, no signup.'),
    url: 'https://qrendless.pro/barcode-embed/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Free Barcode Embed Widget — QREndless' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free Barcode Embed Widget — HTML Code for Any Website | QREndless'),
    description: buildSeoDescription('Embed barcodes on any website with a copy-ready <img> tag. 100+ types, live preview, free.'),
    images: ['/og-image.jpg'],
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the barcode embed widget free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. No signup, no API key, no credit card. Generate embeddable barcode HTML for unlimited websites in 100+ barcode types. Free forever — for personal, commercial, or enterprise use.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the live preview work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The preview is rendered 100% in your browser using bwip-js (the same open-source library powering our Barcode Generator). When you change the data, scale, height, or colors, the preview updates instantly — no server roundtrip, no broken image URLs. The preview you see is exactly what your visitors will see.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between data-URI and hosted-URL embed modes?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Data URI (default): the entire PNG image is embedded as base64 directly inside the <img src> attribute. The HTML is fully self-contained — works on any site, even offline, and never depends on any external service. Hosted URL: the <img src> points to a public barcode image API (bwipjs-api.metafloor.com) — smaller HTML, but each page-load triggers a network request. Use data URI for reliability and privacy; use hosted URL when HTML size matters more.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the embed work in WordPress, Shopify, or email?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The embed code is a single <img> tag (optionally wrapped in a link) — paste it into any HTML box, custom HTML widget, Shopify theme, or page builder. For email campaigns, use the hosted-URL mode (data URIs are stripped by some email clients). For PDF generation, use the Download PNG button.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I customize the embed appearance?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Adjust scale, height, bar color, background color, border width, border color, padding, alt text, and an optional wrapping link with href + target. The embed code reflects your settings in real-time — copy it when you are happy with the preview.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my barcode data private?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'In data-URI mode: yes, 100%. The data is rendered in your browser and embedded as base64 — nothing leaves your device. In hosted-URL mode: the data is sent as URL parameters to the bwipjs-api.metafloor.com public service so the image can be generated server-side. We never proxy or log your data.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the embed code work offline?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'In data-URI mode: yes — the embedded PNG image data is part of the HTML, so when a visitor loads the page (even from disk or cache), the barcode appears with zero network requests. In hosted-URL mode: the visitor\'s browser fetches the image from the public API on each page load.',
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Barcode Embed Widget',
  description:
    'Free online barcode embed widget. Generate clean, copy-ready HTML to embed barcodes on any website. 100+ barcode types (Code128, EAN-13, UPC-A, Data Matrix, PDF417, QR Code). Real-time live preview via bwip-js. Two embed modes: self-contained data URI or hosted URL. No signup, no API key.',
  url: 'https://qrendless.pro/barcode-embed/',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Any (Web Browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  publisher: { '@type': 'Organization', name: 'QREndless', url: 'https://qrendless.pro' },
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://qrendless.pro/' },
    { '@type': 'ListItem', position: 2, name: 'Barcode Embed Widget', item: 'https://qrendless.pro/barcode-embed/' },
  ],
};

const imageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ImageObject',
  contentUrl: 'https://qrendless.pro/images/barcode-tools/barcode-embed.png',
  url: 'https://qrendless.pro/images/barcode-tools/barcode-embed.png',
  name: 'Barcode Embed Widget Illustration',
  description: 'Free barcode embed widget generator creating HTML code snippet for any website — EAN-13, UPC-A, Code 128 embeddable barcodes.',
  width: '1344',
  height: '768',
  license: 'https://qrendless.pro/terms/',
  acquireLicensePage: 'https://qrendless.pro/terms/',
  creditText: 'QREndless',
  creator: { '@type': 'Organization', name: 'QREndless' },
  copyrightNotice: 'QREndless',
};

export default function BarcodeEmbedPage() {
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
      <BarcodeEmbedClient />
    </>
  );
}
