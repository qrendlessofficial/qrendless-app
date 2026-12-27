/**
 * QR Customize Route — /qr-customize
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Customize tool.
 * Renders the shared AppPage shell with initialMode="customize" so the correct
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
  title: 'QR Code Customizer with Logo — Free Online Designer',
  description:
    'Free QR code customizer online — add logo, colors, gradients, frames & 35+ fonts. Design branded QRs, export PNG, SVG, PDF. No sign-up, no watermark.',
  keywords: [
    'QR code customizer',
    'custom QR code design',
    'QR code with logo',
    'colored QR code',
    'branded QR code',
    'QR code with gradient',
    'QR code with frame',
    'QR code designer',
    'QR code branding',
    'QR code colors',
    'QR code dot style',
    'QR code with image',
    'QR code maker with logo',
    'branded QR code generator',
    'QR code marketing',
    'custom QR code free',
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
    canonical: 'https://qrendless.pro/qr-customize/',
    languages: {
      'en': 'https://qrendless.pro/qr-customize/',
      'x-default': 'https://qrendless.pro/qr-customize/',
    },
  },
  openGraph: {
    title: 'QR Code Customizer with Logo — Free Online Designer',
    description:
      'Free QR code customizer online — add logo, colors, gradients, frames & 35+ fonts. Design branded QRs, export PNG, SVG, PDF. No sign-up, no watermark.',
    url: 'https://qrendless.pro/qr-customize/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'QR Code Customizer — QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'QR Code Customizer with Logo — Free Online Designer',
    description:
      'Free QR code customizer online — add logo, colors, gradients, frames & 35+ fonts. Design branded QRs, export PNG, SVG, PDF. No sign-up, no watermark.',
    images: ['/og-image.jpg'],
  },
};

export default function QRCustomizePage() {
  return (
    <>
      <AppPageShell initialMode="customize" />
      <ToolSeoContent
        headingTag="h2"
        toolPath="/qr-customize/"
        h1="QR Code Customizer with Logo — Free Online Designer"
        description="Customize QR codes with your brand colors, logo, gradients, frames & 35+ fonts. Choose dot styles, corner shapes, and eye patterns. Export PNG, SVG, PDF. Free, no sign-up, no watermarks — professional QR codes in seconds."
        features={[
          'Logo embedding',
          'Brand colors & gradients',
          '35+ fonts',
          'Custom dot styles',
          'Frames & borders',
          'PNG, SVG, PDF export',
        ]}
        useCases={[
          'Brand identity',
          'Marketing materials',
          'Business cards',
          'Product packaging',
          'Event badges',
          'Restaurant menus',
        ]}
      />
      <QRToolLanding initialMode="customize" hiddenInitially />
    </>
  );
}
