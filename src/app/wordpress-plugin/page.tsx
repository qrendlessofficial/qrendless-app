import type { Metadata } from 'next';
import WordPressPluginClient from './WordPressPluginClient';

export const metadata: Metadata = {
  title: 'Free WordPress QR Code Plugin — 6 Tools | QREndlessPro',
  description: 'Free WordPress plugin with 6 QR code tools — Generator, Bulk QR, Customizer, Scanner, Enhancer, Decoder. 100% browser-based, auto-creates 6 SEO pages, Gutenberg blocks + shortcodes.',
  keywords: [
    'WordPress QR code plugin',
    'QR code generator WordPress',
    'free QR plugin',
    'WordPress QR scanner',
    'QR code WordPress shortcode',
    'Gutenberg QR block',
    'bulk QR generator WordPress',
    'WooCommerce QR code',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/wordpress-plugin/',
    languages: {
      'en': 'https://qrendless.pro/wordpress-plugin/',
      'x-default': 'https://qrendless.pro/wordpress-plugin/',
    },
  },
  openGraph: {
    title: 'Free WordPress QR Code Plugin — 6 Tools | QREndlessPro',
    description: 'Free WordPress plugin with 6 QR code tools. 100% browser-based, auto-creates 6 SEO pages, Gutenberg blocks + shortcodes.',
    url: 'https://qrendless.pro/wordpress-plugin/',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free WordPress QR Code Plugin — 6 Tools | QREndlessPro',
    description: 'Free WordPress plugin with 6 QR code tools. 100% browser-based, auto-creates 6 SEO pages, Gutenberg blocks + shortcodes.',
  },
};

export default function WordPressPluginPage() {
  return <WordPressPluginClient />;
}
