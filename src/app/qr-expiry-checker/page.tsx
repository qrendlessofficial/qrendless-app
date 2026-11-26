/**
 * QR Expiry Checker Route — /qr-expiry-checker
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Expiry Checker.
 * Renders the shared AppPage shell with initialMode="expiry" so the correct
 * tool activates immediately on direct URL access.
 *
 * SEO Architecture (matches Scanner / Decoder / Enhancer):
 *   1. Next.js Metadata API → title, description, canonical, OG, Twitter, robots
 *   2. ToolSeoContent → server-rendered H2 + description + features + breadcrumbs
 *      (gives Googlebot unique, indexable body content per URL — not an empty SPA shell)
 *   3. ExpiryCheckerLandingPage → comprehensive SEO sections + JSON-LD schemas
 *      (FAQPage, HowTo, SoftwareApplication, BreadcrumbList, WebApplication)
 *
 * Same architecture as other 7 tools (Scanner, Enhancer, Decoder, etc.)
 */

import type { Metadata } from 'next';
import AppPageShell from '@/components/qr/AppPageShell';
import ToolSeoContent from '@/components/shared/ToolSeoContent';
import QRToolLanding from '@/components/qr/QRToolLanding';
import { expirySchemas } from '@/components/qr/expiry-schemas';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('QR Code Expiry Checker — Is My QR Code Static or Dynamic?'),
  description: buildSeoDescription('Free QR code expiry checker — upload any QR code image and instantly see if it is static (never expires) or dynamic (may expire). Detects 10+ QR types, checks URL reachability, masks PII. 100% browser-based, no sign-up, instant results.'),
  keywords: [
    'QR code expiry checker',
    'check if QR code expires',
    'static vs dynamic QR code',
    'QR code expiration test',
    'does my QR code expire',
    'QR code type checker',
    'free QR code checker',
    'QR code status checker',
    'is my QR code static',
    'is my QR code dynamic',
    'QR code expiration checker',
    'will my QR code expire',
    'QR code never expires',
    'static QR code checker',
    'dynamic QR code detector',
    'QR code lifetime checker',
    'QR code validity checker',
    'QR code permanent or temporary',
    'check QR code before printing',
    'QR code expiry checker free',
    'QR code expiry checker online',
    'QR code expiry checker no sign up',
    'QR code expiry checker browser based',
    'QR code static dynamic test',
  ],
  creator: 'QREndless',
  publisher: 'QREndless',
  category: 'Utilities',
  applicationCategory: 'UtilityApplication',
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
    title: buildSeoTitle('QR Code Expiry Checker — Is My QR Code Static or Dynamic?'),
    description: buildSeoDescription('Free QR code expiry checker — upload any QR code image and instantly see if it is static (never expires) or dynamic (may expire). Detects 10+ QR types, checks URL reachability, masks PII. 100% browser-based, no sign-up, instant results.'),
    url: 'https://qrendless.pro/qr-expiry-checker/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'QR Code Expiry Checker — Check if your QR code is static or dynamic — QREndless',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: buildSeoTitle('QR Code Expiry Checker — Is My QR Code Static or Dynamic?'),
    description: buildSeoDescription('Free QR code expiry checker — upload any QR code image and instantly see if it is static (never expires) or dynamic (may expire). Detects 10+ QR types, checks URL reachability, masks PII. 100% browser-based, no sign-up, instant results.'),
    images: ['/og-image.jpg'],
  },
};

export default function QRExpiryCheckerPage() {
  return (
    <>
      {/* ─── JSON-LD Schemas (Server-rendered for Googlebot) ───────────────
          Rendered here in the Server Component — NOT in the client component —
          so they always appear in the raw HTML (SSR). This is the recommended
          Next.js pattern for structured data. */}
      {expirySchemas.map((schema, idx) => (
        <script
          key={`expiry-schema-${idx}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <AppPageShell initialMode="expiry" />
      <ToolSeoContent
        headingTag="h2"
        toolPath="/qr-expiry-checker/"
        h1="QR Code Expiry Checker — Is My QR Code Static or Dynamic?"
        description="Upload any QR code image and instantly find out if it is static (never expires) or dynamic (may expire). The tool detects 10+ QR types — WiFi, vCard, URL, SMS, geo, crypto, event — and checks URL reachability so you know if the QR code has already expired. Sensitive data like phone numbers, emails, and WiFi passwords is automatically masked. 100% browser-based — your image never leaves your device. No sign-up, no upload, no tracking."
        features={[
          'Static vs dynamic detection',
          '10+ QR types detected',
          'URL reachability check',
          'PII auto-masking',
          '7 image formats (PNG, JPG, WebP, SVG, GIF, BMP, PDF)',
          '100% browser-based',
          'No sign-up needed',
          'Instant results',
        ]}
        useCases={[
          'Print audit before mass printing',
          'Event ticket verification',
          'Product packaging check',
          'Restaurant menu QR audit',
          'Business card verification',
          'Vendor QR verification',
          'Marketing campaign check',
          'Competitor QR analysis',
        ]}
      />
      <QRToolLanding initialMode="expiry" />
    </>
  );
}
