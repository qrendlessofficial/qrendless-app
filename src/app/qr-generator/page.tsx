/**
 * QR Generator Route — /qr-generator
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Generator tool.
 * Renders the shared AppPage shell with initialMode="single" so the correct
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
  title: 'Free QR Code Generator — URL, WiFi, vCard & 1,420+ Types',
  description:
    'Free QR code generator online — create URL, WiFi, vCard and UPI codes. 7 export formats, no sign-up, no watermarks. 100% browser-based and private.', // TASK B: 149 raw (≤155)
  keywords: [
    'QR code generator',
    'free QR code maker',
    'URL QR code',
    'WiFi QR code',
    'vCard QR code',
    'UPI QR code',
    'email QR code',
    'SMS QR code',
    'phone QR code',
    'geo QR code',
    'QR code creator',
    'make QR code',
    'create QR code free',
    'QR code no watermark',
    'QR code PNG',
    'QR code SVG',
    'QR code PDF',
    'QR code for business card',
    'QR code for restaurant menu',
    'QR code for real estate',
    'QR code for marketing',
    '1459 QR types',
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
    canonical: 'https://qrendless.pro/qr-generator/',
    languages: {
      'en': 'https://qrendless.pro/qr-generator/',
      'x-default': 'https://qrendless.pro/qr-generator/',
    },
  },
  openGraph: {
    title: 'Free QR Code Generator — URL, WiFi, vCard & 1,420+ Types',
    description:
      'Free QR code generator online — create URL, WiFi, vCard and UPI codes. 7 export formats, no sign-up, no watermarks. 100% browser-based and private.', // TASK B: 149 raw (≤155)
    url: 'https://qrendless.pro/qr-generator/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Free QR Code Generator — QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Generator — URL, WiFi, vCard & 1,420+ Types',
    description:
      'Free QR code generator online — create URL, WiFi, vCard and UPI codes. 7 export formats, no sign-up, no watermarks. 100% browser-based and private.', // TASK B: 149 raw (≤155)
    images: ['/og-image.jpg'],
  },
};

export default function QRGeneratorPage() {
  return (
    <>
      <AppPageShell initialMode="single" />
      <ToolSeoContent
        headingTag="h2"
        toolPath="/qr-generator/"
        h1="Free QR Code Generator — URL, WiFi, vCard & 1,420+ Types"
        description="Create free QR codes for URLs, WiFi, vCards, UPI payments & 1,420+ types. 7 export formats (PNG, SVG, PDF, JPEG, EPS, TXT, Base64). No sign-up, no watermarks, 100% browser-based — your data never leaves your device."
        features={[
          '1,420+ QR types',
          '7 export formats',
          'No watermarks',
          'No sign-up required',
          '100% browser-based',
          'Offline capable',
        ]}
        useCases={[
          'Business cards',
          'Restaurant menus',
          'WiFi sharing',
          'UPI payments',
          'Real estate',
          'Event tickets',
          'Marketing campaigns',
        ]}
      />
      <QRToolLanding initialMode="single" hiddenInitially />
    </>
  );
}
