/**
 * QR Expiry Checker Route — /qr-expiry-checker
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that exports unique SEO metadata for the QR Expiry Checker.
 * Renders a standalone tool page (not part of AppPageShell) with:
 * - Upload QR code image
 * - Decode in browser (jsQR)
 * - Analyze: static vs dynamic
 * - Check URL reachability
 * - Show expiry status
 *
 * 100% browser-based, no server processing.
 */

import type { Metadata } from 'next';
import QRExpiryChecker from '@/components/qr/QRExpiryChecker';
import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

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
    <div className="min-h-dvh bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-[max(5rem,env(safe-area-inset-bottom)+5rem)]">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground">
            <li>
              <Link href="/" className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
                <Home className="h-3 w-3" />
                <span className="sr-only">Home</span>
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3 w-3 text-muted-foreground/40" />
            </li>
            <li aria-current="page" className="font-medium text-foreground">
              QR Expiry Checker
            </li>
          </ol>
        </nav>

        {/* Tool */}
        <QRExpiryChecker />

        {/* SEO Content */}
        <section className="mt-12 border-t border-border/40 pt-8">
          <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-4">How the QR Code Expiry Checker Works</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-4">
            This tool reads the data stored inside any QR code image and tells you whether it is a <strong className="text-foreground">static QR code</strong> (which never expires) or a <strong className="text-foreground">dynamic QR code</strong> (which may expire if the service subscription ends). Everything runs in your browser — no image is uploaded to any server.
          </p>

          <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">Static vs Dynamic QR Codes</h3>
          <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground">
            <li><strong className="text-foreground">Static QR codes</strong> store the data directly inside the QR pattern. They never expire because the data is permanent. Examples: WiFi QR, contact QR, plain text QR, direct URL QR.</li>
            <li><strong className="text-foreground">Dynamic QR codes</strong> store a short redirect URL instead of the real data. The redirect service controls where the QR code points. If the service shuts down or the subscription ends, the QR code stops working.</li>
          </ul>

          <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">How to Check If Your QR Code Expires</h3>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-muted-foreground">
            <li>Upload your QR code image using the tool above</li>
            <li>The tool decodes the QR code in your browser and shows the stored data</li>
            <li>If the data is a direct URL, WiFi string, or text — it is static and will not expire</li>
            <li>If the data contains a short URL from a QR service (like qrco.de, bit.ly, or a branded domain), it may be dynamic and could expire</li>
            <li>The tool also checks if the URL is currently reachable</li>
          </ol>

          <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">Frequently Asked Questions</h3>

          <h4 className="text-sm font-bold text-foreground mt-4">Does this tool upload my QR code to a server?</h4>
          <p className="text-sm text-muted-foreground mb-3">No. The QR code image is processed entirely in your browser using JavaScript. No image data is sent to any server.</p>

          <h4 className="text-sm font-bold text-foreground mt-4">Can this tool tell me when my dynamic QR code will expire?</h4>
          <p className="text-sm text-muted-foreground mb-3">It cannot predict the exact expiration date because that depends on the QR service subscription. But it can tell you if the QR code is dynamic (may expire) or static (will not expire), and whether the URL is currently working.</p>

          <h4 className="text-sm font-bold text-foreground mt-4">What types of QR codes never expire?</h4>
          <p className="text-sm text-muted-foreground mb-3">Static QR codes never expire. These include WiFi QR codes, contact QR codes, text QR codes, and direct URL QR codes (where the full URL is encoded in the QR pattern). Create free static QR codes with <Link href="/qr-generator/" className="text-primary underline">QREndlessPro&apos;s QR Generator</Link>.</p>

          <h4 className="text-sm font-bold text-foreground mt-4">My QR code is dynamic and expired. What do I do?</h4>
          <p className="text-sm text-muted-foreground mb-3">If your dynamic QR code has expired, you need to create a new QR code. Use <Link href="/qr-generator/" className="text-primary underline">QREndlessPro&apos;s free QR generator</Link> to create a static QR code that will never expire. If the old QR code image is blurry or low quality, run it through the <Link href="/qr-enhancer/" className="text-primary underline">QR Enhancer</Link> first.</p>
        </section>

        {/* Back button */}
        <div className="mt-8">
          <Button asChild variant="ghost" size="sm">
            <Link href="/">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
