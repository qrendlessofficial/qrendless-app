/**
 * QR Template Generator Route — /qr-template-generator
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Template Generator.
 * Renders the shared AppPage shell with initialMode="template" so the correct
 * tool activates immediately on direct URL access.
 */

import type { Metadata } from 'next';
import AppPage from '../page';

export const metadata: Metadata = {
  title: 'Free QR Template Generator — Beautiful & Unique Designs | QREndless',
  description:
    'Generate unlimited unique QR code designs instantly. 61 dot styles, 46+ finder styles, gradient support. Never see the same design twice. Input your data, click generate, download your favorite. 100% browser-based, free.',
  keywords: [
    'QR template generator',
    'unique QR code designs',
    'QR code styles',
    'beautiful QR codes',
    'QR code design generator',
    'custom QR code styles',
    'unlimited QR designs',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/qr-template-generator',
  },
  openGraph: {
    title: 'Free QR Template Generator — Beautiful & Unique Designs | QREndless',
    description:
      'Generate unlimited unique QR code designs. 61 dot styles, 46+ finder styles. Never see the same design twice. Free, no sign-up.',
    url: 'https://qrendless.pro/qr-template-generator',
    siteName: 'QREndless',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Template Generator | QREndless',
    description:
      'Generate unlimited unique QR code designs instantly. Never the same design twice. Free, no sign-up.',
  },
};

export default function QRTemplateGeneratorPage() {
  return <AppPage initialMode="template" />;
}
