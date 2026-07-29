export const runtime = 'edge';

/**
 * Blog Route — /blog
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports SEO metadata for the Blog listing page.
 * Renders the BlogPage client component with article listing and category filters.
 */

import type { Metadata } from 'next';
import BlogPage from '@/components/blog/BlogPage';

export const metadata: Metadata = {
  title: 'Blog & Resources — QR Code Guides, Tutorials & Best Practices | QREndlessPro',
  description:
    'Free guides and tutorials about QR codes. Learn how QR codes work, business strategies, error correction, security best practices, and creative design techniques.',
  keywords: [
    'QR code blog',
    'QR code tutorial',
    'QR code guide',
    'how QR codes work',
    'QR code business',
    'QR code security',
    'QR code design',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/blog',
  },
  openGraph: {
    title: 'Blog & Resources — QR Code Guides & Tutorials | QREndlessPro',
    description:
      'Free guides and tutorials about QR codes. Learn how they work, business strategies, security, and design.',
    url: 'https://qrendless.pro/blog',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blog & Resources | QREndlessPro',
    description:
      'Free QR code guides, tutorials, and best practices.',
  },
};

export default function BlogRoutePage() {
  return <BlogPage />;
}
