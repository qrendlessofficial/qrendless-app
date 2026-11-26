/**
 * QR Enhancer Route — /qr-enhancer
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Enhancer tool.
 * Renders the shared AppPage shell with initialMode="converter" so the correct
 * tool activates immediately on direct URL access.
 *
 * SEO: Includes server-rendered <h1> + unique content so Googlebot sees
 * unique body content per URL (not just an empty SPA shell).
 */

import type { Metadata } from 'next';
import AppPageShell from '@/components/qr/AppPageShell';
import ToolSeoContent from '@/components/shared/ToolSeoContent';
import QRToolLanding from '@/components/qr/QRToolLanding';

export const metadata: Metadata = {
  title: 'QR Code Enhancer — Fix Blurry & Upscale to 4K Free Online',
  description:
    'Free QR code enhancer online — fix blurry QR codes, upscale to 4K, boost error correction & quiet zones. Export PNG, SVG, PDF. No sign-up, browser-based.',
  keywords: [
    'QR code enhancer',
    'fix blurry QR code',
    'upscale QR code',
    'QR code quality improver',
    'QR code repair',
    'enhance QR code resolution',
    'QR code 4K',
    'QR code 4K print',
    'QR code error correction',
    'QR code quiet zone',
    'QR code print quality',
    'improve QR code scanning',
    'QR code enhancer free',
    'QR code enhancer online',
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
    canonical: 'https://qrendless.pro/qr-enhancer/',
    languages: {
      'en': 'https://qrendless.pro/qr-enhancer/',
      'x-default': 'https://qrendless.pro/qr-enhancer/',
    },
  },
  openGraph: {
    title: 'QR Code Enhancer — Fix Blurry & Upscale to 4K Free Online',
    description:
      'Free QR code enhancer online — fix blurry QR codes, upscale to 4K, boost error correction & quiet zones. Export PNG, SVG, PDF. No sign-up, browser-based.',
    url: 'https://qrendless.pro/qr-enhancer/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'QR Code Enhancer — QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'QR Code Enhancer — Fix Blurry & Upscale to 4K Free Online',
    description:
      'Free QR code enhancer online — fix blurry QR codes, upscale to 4K, boost error correction & quiet zones. Export PNG, SVG, PDF. No sign-up, browser-based.',
    images: ['/og-image.jpg'],
  },
};

export default function QREnhancerPage() {
  return (
    <>
      <AppPageShell initialMode="converter" />
      <ToolSeoContent
        headingTag="h1"
        toolPath="/qr-enhancer/"
        h1="QR Code Enhancer — Fix Blurry & Upscale to 4K Free Online"
        description="Fix blurry, damaged or low-quality QR codes. Upscale to 4K resolution, boost error correction level (L→M→Q→H), add quiet zones for print reliability. Print-ready PNG, SVG, PDF export — free & browser-based."
        features={[
          'Blur fix & sharpen',
          '4K upscale',
          'Error correction boost',
          'Quiet zone addition',
          'Print-ready export',
          'PNG, SVG, PDF output',
        ]}
        useCases={[
          'Print production',
          'Large format printing',
          'Product labels',
          'Billboard QR codes',
          'Packaging',
          'Outdoor signage',
        ]}
      />
      <QRToolLanding initialMode="converter" />
    </>
  );
}
