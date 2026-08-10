/**
 * Blog Route — /blog
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports SEO metadata for the Blog listing page.
 * Renders the BlogPage client component with article listing and category filters.
 */

import type { Metadata } from 'next';
import BlogPage from '@/components/blog/BlogPage';

export const metadata: Metadata = {
  title: 'QR Code Guides, Tutorials & Best Practices | QREndlessPro',
  description:
    'Free QR code guides & tutorials. Learn how QR codes work, business strategies, error correction & design best practices.',
  keywords: [
    'QR code blog',
    'QR code tutorial',
    'QR code guide',
    'how QR codes work',
    'QR code business',
    'QR code security',
    'QR code design',
  ],
  robots: { index: true, follow: true },
  alternates: {
    canonical: 'https://qrendless.pro/blog/',
    languages: {
      'en': 'https://qrendless.pro/blog/',
      'x-default': 'https://qrendless.pro/blog/',
    },
  },
  openGraph: {
    title: 'QR Code Guides, Tutorials & Best Practices | QREndlessPro',
    description:
      'Free QR code guides & tutorials. Learn how QR codes work, business strategies, error correction & design best practices.',
    url: 'https://qrendless.pro/blog/',
    siteName: 'QREndlessPro',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: 'https://qrendless.pro/og-image.png',
        width: 1200,
        height: 630,
        alt: 'QREndlessPro Blog — QR Code Guides & Tutorials',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'QR Code Guides, Tutorials & Best Practices | QREndlessPro',
    description:
      'Free QR code guides & tutorials. Learn how QR codes work, business strategies, error correction & design best practices.',
    images: ['https://qrendless.pro/og-image.png'],
  },
};

export default function BlogRoutePage() {
  return <BlogPage />;
}
