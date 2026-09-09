/**
 * QR Expiry Checker Route — /qr-expiry-checker
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Expiry Checker.
 * Renders the shared AppPage shell with initialMode="expiry" so the correct
 * tool activates immediately on direct URL access.
 *
 * Same architecture as other 6 tools (Scanner, Enhancer, Decoder, etc.)
 *
 * SEO: Includes server-rendered <h1> + unique content so Googlebot sees
 * unique body content per URL (not just an empty SPA shell).
 */

import type { Metadata } from 'next';
import AppPageShell from '@/components/qr/AppPageShell';
import ToolSeoContent from '@/components/shared/ToolSeoContent';

export const metadata: Metadata = {
  title: 'QR Code Expiry Checker — Is My QR Code Static or Dynamic?',
  description:
    'Free QR code expiry checker — upload any QR code image and find out if it is static (never expires) or dynamic (may expire). 100% browser-based, no sign-up, instant results.',
  keywords: [
    'QR code expiry checker',
    'check if QR code expires',
    'static vs dynamic QR code',
    'QR code expiration test',
    'does my QR code expire',
    'QR code type checker',
    'free QR code checker',
    'QR code status checker',
  ],
  creator: 'QREndlessPro',
  publisher: 'QREndlessPro',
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
    canonical: 'https://qrendless.pro/qr-expiry-checker/',
    languages: {
      'en': 'https://qrendless.pro/qr-expiry-checker/',
      'x-default': 'https://qrendless.pro/qr-expiry-checker/',
    },
  },
  openGraph: {
    title: 'QR Code Expiry Checker — Is My QR Code Static or Dynamic?',
    description:
      'Free QR code expiry checker — upload any QR code image and find out if it is static (never expires) or dynamic (may expire). 100% browser-based, no sign-up, instant results.',
    url: 'https://qrendless.pro/qr-expiry-checker/',
    siteName: 'QREndlessPro',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'QR Code Expiry Checker — QREndlessPro',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'QR Code Expiry Checker — Is My QR Code Static or Dynamic?',
    description:
      'Free QR code expiry checker — upload any QR code image and find out if it is static (never expires) or dynamic (may expire). 100% browser-based, no sign-up, instant results.',
    images: ['/og-image.png'],
  },
};

export default function QRExpiryCheckerPage() {
  return (
    <>
      <AppPageShell initialMode="expiry" />
      <ToolSeoContent
        h1="QR Code Expiry Checker — Is My QR Code Static or Dynamic?"
        description="Upload any QR code image to check if it is static (never expires) or dynamic (may expire). This tool decodes your QR code in the browser, detects the type, checks URL reachability, and shows the expiry risk. 100% browser-based — your image never leaves your device."
        features={[
          'Static vs dynamic detection',
          'URL reachability check',
          'PII masking for privacy',
          'Supports PNG, JPG, WebP, SVG, PDF',
          '10+ QR type detection',
          '100% browser-based',
        ]}
        useCases={[
          'Check if printed QR codes will expire',
          'Verify if a QR code is static or dynamic',
          'Test if a dynamic QR URL is still working',
          'Audit QR codes before printing',
        ]}
      />
    </>
  );
}
