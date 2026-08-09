/**
 * QR Enhancer Route — /qr-enhancer
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Enhancer tool.
 * Renders the shared AppPage shell with initialMode="converter" so the correct
 * tool activates immediately on direct URL access.
 */

import type { Metadata } from 'next';
import AppPage from '../page';

export const metadata: Metadata = {
  title: 'QR Code Enhancer: Fix Blurry, Upscale to 8K Free',
  description:
    'Fix blurry QR codes, upscale to 4K/8K, boost error correction & add quiet zones. Print-ready export. Free & browser-based.',
  keywords: [
    'QR code enhancer',
    'fix blurry QR code',
    'upscale QR code',
    'QR code quality improver',
    'QR code repair',
    'enhance QR code resolution',
    'QR code 4K',
    'QR code 8K',
    'QR code error correction',
    'QR code quiet zone',
    'QR code print quality',
    'improve QR code scanning',
    'QR code enhancer free',
    'QR code enhancer online',
  ],
  creator: 'QREndlessPro',
  publisher: 'QREndlessPro',
  alternates: {
    canonical: 'https://qrendless.pro/qr-enhancer/',
    languages: {
      'en': 'https://qrendless.pro/qr-enhancer/',
      'x-default': 'https://qrendless.pro/qr-enhancer/',
    },
  },
  openGraph: {
    title: 'QR Code Enhancer: Fix Blurry, Upscale to 8K Free',
    description:
      'Fix blurry QR codes, upscale to 4K/8K, boost error correction & add quiet zones. Print-ready export. Free & browser-based.',
    url: 'https://qrendless.pro/qr-enhancer/',
    siteName: 'QREndlessPro',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'QR Code Enhancer — QREndlessPro',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'QR Code Enhancer: Fix Blurry, Upscale to 8K Free',
    description:
      'Fix blurry QR codes, upscale to 4K/8K, boost error correction & add quiet zones. Print-ready export. Free & browser-based.',
    images: ['/og-image.png'],
  },
};

export default function QREnhancerPage() {
  return <AppPage initialMode="converter" />;
}
