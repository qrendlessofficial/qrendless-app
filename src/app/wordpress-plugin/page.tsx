import type { Metadata } from 'next';
import WordPressPluginClient from './WordPressPluginClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free WordPress QR Code Plugin — 6 Tools, 100% Browser-Based | QREndless'),
  description: buildSeoDescription('Free WordPress QR code plugin with 6 tools — Generator, Bulk QR, Customizer, Scanner, Enhancer, Decoder. 100% browser-based, Gutenberg blocks, shortcodes, setup screen, GPL v2. No server processing, no tracking, unlimited use.'),
  keywords: [
    'WordPress QR code plugin',
    'QR code generator WordPress',
    'free QR plugin WordPress',
    'WordPress QR scanner',
    'QR code WordPress shortcode',
    'Gutenberg QR block',
    'bulk QR generator WordPress',
    'WooCommerce QR code',
    'QR code plugin free',
    'browser-based QR WordPress',
    'QR generator shortcode',
    'WordPress QR decoder',
    'QR code enhancer plugin',
    'QR code customizer WordPress',
    'QREndless QR Tools',
  ],
  creator: 'QREndless',
  publisher: 'QREndless',
  category: 'WordPress Plugins',
  applicationCategory: 'Plugin',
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
    canonical: 'https://qrendless.pro/wordpress-plugin/',
    languages: {
      'en': 'https://qrendless.pro/wordpress-plugin/',
      'x-default': 'https://qrendless.pro/wordpress-plugin/',
    },
  },
  openGraph: {
    title: buildSeoTitle('Free WordPress QR Code Plugin — 6 Tools, 100% Browser-Based | QREndless'),
    description: buildSeoDescription('Free WordPress plugin with 6 QR code tools — Generator, Bulk QR, Customizer, Scanner, Enhancer, Decoder. 100% browser-based, Gutenberg blocks, shortcodes, GPL v2. No server processing, unlimited use.'),
    url: 'https://qrendless.pro/wordpress-plugin/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'QREndless QR Tools — Free WordPress Plugin with 6 QR Code Tools',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('Free WordPress QR Code Plugin — 6 Tools, 100% Browser-Based | QREndless'),
    description: buildSeoDescription('Free WordPress plugin with 6 QR code tools — Generator, Bulk QR, Customizer, Scanner, Enhancer, Decoder. 100% browser-based, Gutenberg blocks, shortcodes, GPL v2.'),
    images: ['/og-image.jpg'],
  },
};

// ─── JSON-LD Schemas (server-rendered for Googlebot) ──────────────────────────

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is the QREndless WordPress plugin free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, the plugin is 100% free with no premium tiers, no watermarks, no usage limits, and no sign-up required. It is licensed under GPL v2, meaning the code is open source and will always be free.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does the plugin slow down my WordPress site?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. The plugin PHP is under 65KB total. The tool iframes are lazy-loaded, meaning they only load when a visitor scrolls to them. All QR code generation, scanning, and decoding happens in the visitor browser, not on your server.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my visitors data safe with this plugin?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. All QR code work happens in the visitor browser. No QR data is ever sent to your WordPress server or to qrendless.pro. The tools load via sandboxed iframes with cross-origin isolation, meaning they cannot access your WordPress page data.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do I need to update the plugin when new QR types are added?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. Because the tools load from qrendless.pro via iframe, every improvement — new QR types, new export formats, UI updates, bug fixes — is automatically available to all WordPress installations. No plugin update needed.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I use this plugin on client websites?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. The GPL v2 license allows you to install the plugin on unlimited sites, including commercial client projects. There are no domain restrictions or license keys.',
      },
    },
    {
      '@type': 'Question',
      name: 'What WordPress version is required?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The plugin requires WordPress 5.8 or higher and PHP 7.4 or higher. It has been tested up to WordPress 7.1.',
      },
    },
  ],
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'QREndless QR Tools WordPress Plugin',
  applicationCategory: 'WordPress Plugin',
  operatingSystem: 'WordPress',
  url: 'https://qrendless.pro/wordpress-plugin/',
  downloadUrl: 'https://qrendless.pro/downloads/qrendlesspro-qr-tools.zip',
  softwareVersion: '1.0.0',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
  },
  author: {
    '@type': 'Organization',
    name: 'QREndless',
    url: 'https://qrendless.pro',
  },
  description:
    'Free WordPress plugin with 6 QR code tools — Generator (1,421+ types), Bulk QR (5,000 codes), Customizer (61 dot styles), Scanner (13+ formats), Enhancer (4K upscale), Decoder (9 code formats). 100% browser-based, GPL v2, unlimited use.',
  featureList: [
    'QR Code Generator — 1,421+ types, real-time preview, 7 export formats',
    'Bulk QR Generator — 5,000 codes from CSV, Grid PDFs, ZIP export',
    'QR Code Customizer — 61 dot styles, 46 finder patterns, 25 frames',
    'QR Code Scanner — camera + image, 13+ barcode formats, PII masking',
    'QR Code Enhancer — fix blurry, 4K upscale, ECC Level H repair',
    'QR Code Decoder — QR to JSON, Python, JS, SVG, HTML, 9 formats',
    '6 Gutenberg blocks for the block editor',
    '6 shortcodes for embedding in any post or page',
    'Setup screen on activation (user chooses which pages to create)',
    'Optional WP-Cron automation for blog posts and WooCommerce',
    'Analytics dashboard in WP admin',
    '100% browser-based — zero server-side processing',
    'Privacy-first — no data collection, no tracking, no cookies',
    'GPL v2 licensed — free forever, open source',
  ],
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: 'https://qrendless.pro',
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'WordPress Plugin',
      item: 'https://qrendless.pro/wordpress-plugin/',
    },
  ],
};

const howToSchema = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'How to Install the QREndless WordPress Plugin',
  description:
    'Install the free QREndless QR Tools plugin on your WordPress site in under a minute.',
  estimatedCost: { '@type': 'MonetaryAmount', currency: 'USD', value: '0' },
  totalTime: 'PT1M',
  step: [
    {
      '@type': 'HowToStep',
      position: 1,
      name: 'Download the plugin ZIP file',
      text: 'Download the qrendlesspro-qr-tools.zip file from https://qrendless.pro/downloads/qrendlesspro-qr-tools.zip. The file is about 25KB.',
    },
    {
      '@type': 'HowToStep',
      position: 2,
      name: 'Go to WordPress admin',
      text: 'Log in to your WordPress admin dashboard. Navigate to Plugins, then Add New, then click Upload Plugin.',
    },
    {
      '@type': 'HowToStep',
      position: 3,
      name: 'Upload and install',
      text: 'Click Choose File, select the qrendlesspro-qr-tools.zip file, and click Install Now. Wait for WordPress to unpack and install the plugin.',
    },
    {
      '@type': 'HowToStep',
      position: 4,
      name: 'Activate and choose pages',
      text: 'Click Activate. A setup screen appears with all six tools and checkboxes. Check the tools you want pages created for, then click Create Selected Pages.',
    },
    {
      '@type': 'HowToStep',
      position: 5,
      name: 'Use shortcodes or blocks',
      text: 'Use shortcodes like [qr_generator] in any post or page, or use the Gutenberg blocks in the block editor. Your QR tool pages are now live.',
    },
  ],
};

export default function WordPressPluginPage() {
  return (
    <>
      {/* ─── JSON-LD Schemas (server-rendered for Googlebot rich snippets) ── */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />
      <WordPressPluginClient />
    </>
  );
}
