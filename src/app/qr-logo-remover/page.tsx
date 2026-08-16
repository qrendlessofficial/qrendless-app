/**
 * QR Logo Remover Route — /qr-logo-remover
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Logo Remover tool.
 * Renders the shared AppPage shell with initialMode="logo-remover" so the correct
 * tool activates immediately on direct URL access.
 *
 * SEO: Includes server-rendered <h1> + unique content so Googlebot sees
 * unique body content per URL (not just an empty SPA shell).
 */

import type { Metadata } from 'next';
import AppPageShell from '@/components/qr/AppPageShell';
import ToolSeoContent from '@/components/shared/ToolSeoContent';

export const metadata: Metadata = {
  title: 'Free QR Code Logo Remover & Cleaner | QREndlessPro',
  description:
    'Remove logos, watermarks & branding from QR codes. Get a perfectly clean QR code that scans 100%. Free, instant, 100% browser-based — nothing uploaded.',
  keywords: [
    'QR code logo remover',
    'remove logo from QR code',
    'QR code cleaner',
    'QR code logo eraser',
    'clean QR code',
    'QR code without logo',
    'strip logo from QR',
    'QR code watermark remover',
    'QR code brand remover',
    'unbrand QR code',
    'QR code logo delete',
    'restore QR code modules',
    'QR code reencoder',
    'QR code regenerate clean',
    'free QR logo remover',
    'QR code cleaner online free',
    'browser QR logo remover',
    'no upload QR cleaner',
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
    canonical: 'https://qrendless.pro/qr-logo-remover/',
    languages: {
      'en': 'https://qrendless.pro/qr-logo-remover/',
      'x-default': 'https://qrendless.pro/qr-logo-remover/',
    },
  },
  openGraph: {
    title: 'Free QR Code Logo Remover & Cleaner | QREndlessPro',
    description:
      'Remove logos, watermarks & branding from QR codes. Get a perfectly clean QR code that scans 100%. Free, instant, 100% browser-based.',
    url: 'https://qrendless.pro/qr-logo-remover/',
    siteName: 'QREndlessPro',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'QR Code Logo Remover — QREndlessPro',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Logo Remover & Cleaner | QREndlessPro',
    description:
      'Remove logos, watermarks & branding from QR codes. Get a perfectly clean QR code that scans 100%. Free, instant, 100% browser-based.',
    images: ['/og-image.png'],
  },
};

export default function QRLogoRemoverPage() {
  return (
    <>
      <ToolSeoContent
        h1="Free QR Code Logo Remover & Cleaner"
        description="Remove any logo, watermark, or branded overlay from a QR code and get back a perfectly clean, standards-compliant QR code that scans 100% on every device. Upload your logoed QR code, and our engine decodes the data then rebuilds a fresh QR matrix — no logo, no corruption, just pure scannable data."
        features={[
          'Logo & watermark removal',
          '100% scan guarantee',
          'Same data preserved',
          'PNG & SVG export',
          'Min 1024px output',
          'Zero upload — fully private',
        ]}
        useCases={[
          'Rebranding QR codes',
          'Improving scan reliability',
          'Security auditing',
          'Print optimization',
          'White-label conversion',
          'Universal compatibility',
        ]}
      />
      <AppPageShell initialMode="logo-remover" />
    </>
  );
}
