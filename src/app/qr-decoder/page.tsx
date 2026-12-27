/**
 * QR Decoder Route — /qr-decoder
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Decoder tool.
 * Renders the shared AppPage shell with initialMode="decoder" so the correct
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
  title: 'Free QR Code Decoder Online — Read QR & Export 9 Formats',
  description:
    'Free QR code decoder online — read any QR or barcode from images, export to JSON, Python, SVG & 6 more formats. Unlimited, no sign-up, 100% browser-based.',
  keywords: [
    'free QR code decoder',
    'barcode decoder online free',
    'decode QR code from image',
    'QR code to JSON',
    'QR code to Python',
    'QR code to JavaScript',
    'QR code to SVG',
    'QR code to HTML',
    'QR code to CSS',
    'QR code to Markdown',
    'QR code to Base64',
    'vCard QR decoder',
    'WiFi QR decoder',
    'URL parser from QR code',
    'decode Data Matrix online',
    'EAN-13 decoder',
    'Code 128 decoder',
    'barcode to code converter',
    'decode any QR code free',
    'free unlimited QR code reader',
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
    canonical: 'https://qrendless.pro/qr-decoder/',
    languages: {
      'en': 'https://qrendless.pro/qr-decoder/',
      'x-default': 'https://qrendless.pro/qr-decoder/',
    },
  },
  openGraph: {
    title: 'Free QR Code Decoder Online — Read QR & Export 9 Formats',
    description:
      'Free QR code decoder online — read any QR or barcode from images, export to JSON, Python, SVG & 6 more formats. Unlimited, no sign-up, 100% browser-based.',
    url: 'https://qrendless.pro/qr-decoder/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'QR Code Decoder — QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Decoder Online — Read QR & Export 9 Formats',
    description:
      'Free QR code decoder online — read any QR or barcode from images, export to JSON, Python, SVG & 6 more formats. Unlimited, no sign-up, 100% browser-based.',
    images: ['/og-image.jpg'],
  },
};

export default function QRDecoderPage() {
  return (
    <>
      <AppPageShell initialMode="decoder" />
      <ToolSeoContent
        headingTag="h2"
        toolPath="/qr-decoder/"
        h1="Free QR Code Decoder Online — Read QR & Export 9 Formats"
        description="Decode any QR code or barcode from images and export to 9 developer formats — JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64 & raw text. Parse vCards, WiFi configs, UPI payments & URLs automatically. Free, unlimited, no sign-up."
        features={[
          '9 export formats',
          'vCard parser',
          'WiFi config parser',
          'UPI payment parser',
          'URL parser',
          'Developer-friendly output',
        ]}
        useCases={[
          'API development',
          'Data migration',
          'QR code auditing',
          'Security analysis',
          'Content extraction',
          'Format conversion',
        ]}
      />
      <QRToolLanding initialMode="decoder" />
    </>
  );
}
