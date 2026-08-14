/**
 * Homepage — /
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that renders UNIQUE, VISIBLE homepage content above the
 * shared AppPage shell. This eliminates the 97.6% duplicate content issue
 * between / and /qr-generator/ that was hurting SEO.
 *
 * The unique section includes:
 *   - A visible H1 headline
 *   - A "Why QREndlessPro?" value proposition grid
 *   - A "Compare Our Tools" section
 *   - A trust bar with social proof signals
 *
 * Below the unique section, <AppPageShell /> renders the full tool UI so
 * all existing functionality is preserved exactly.
 */

import type { Metadata } from 'next';
import AppPageShell from '@/components/qr/AppPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

// ─── Homepage Metadata ──────────────────────────────────────────────────────────
// The layout already defines base metadata; this overrides title/description
// specifically for the homepage route.

export const metadata: Metadata = {
  title: 'Free QR Code Generator, Scanner & Bulk Tools | QREndlessPro',
  description:
    'The complete free QR code toolkit: generate, scan, decode, enhance, customize & bulk-create QR codes. 1,459+ types, 7 export formats, no sign-up, 100% browser-based.',
  alternates: {
    canonical: 'https://qrendless.pro/',
    languages: {
      'en': 'https://qrendless.pro/',
      'x-default': 'https://qrendless.pro/',
    },
  },
  openGraph: {
    title: 'Free QR Code Generator, Scanner & Bulk Tools | QREndlessPro',
    description:
      'The complete free QR code toolkit: generate, scan, decode, enhance, customize & bulk-create QR codes. 1,459+ types, 7 export formats, no sign-up, 100% browser-based.',
    url: 'https://qrendless.pro/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR Code Generator, Scanner & Bulk Tools | QREndlessPro',
    description:
      'The complete free QR code toolkit: generate, scan, decode, enhance, customize & bulk-create QR codes. 1,459+ types, 7 export formats, no sign-up, 100% browser-based.',
  },
};

// ─── Data ────────────────────────────────────────────────────────────────────────

const WHY_CARDS = [
  {
    icon: '🔒',
    title: 'Privacy-First',
    description: 'Your data never leaves your device. All processing runs 100% in the browser — zero server uploads, zero tracking.',
  },
  {
    icon: '🔢',
    title: '1,459+ QR Types',
    description: 'URL, WiFi, vCard, UPI, Email, SMS, Phone, Geo — 38 categories covering every QR code use case imaginable.',
  },
  {
    icon: '📦',
    title: '7 Export Formats',
    description: 'Download as PNG, SVG, PDF, EPS, JPEG, WebP or Base64 — the most format options of any free QR tool.',
  },
  {
    icon: '🚀',
    title: 'No Sign-Up Required',
    description: 'Start creating QR codes instantly. No account, no email, no watermarks — just open and generate.',
  },
] as const;

const TOOL_COMPARISONS = [
  {
    name: 'QR Generator',
    href: '/qr-generator/',
    tagline: 'Create any QR code in seconds',
    detail: '1,459+ types across 38 categories — URL, WiFi, vCard, UPI, Email & more.',
  },
  {
    name: 'Bulk QR',
    href: '/bulk-qr/',
    tagline: 'Generate up to 5,000 codes at once',
    detail: 'CSV import, sequential numbering, print-ready Grid PDFs, ZIP download.',
  },
  {
    name: 'Customize',
    href: '/qr-customize/',
    tagline: 'Brand your QR codes with style',
    detail: 'Logo, colors, gradients, frames, 35+ fonts, dot styles & eye patterns.',
  },
  {
    name: 'Scanner',
    href: '/qr-scanner/',
    tagline: 'Scan QR & barcodes from camera',
    detail: '13+ barcode formats, bulk scan, CSV export, PII masking built in.',
  },
  {
    name: 'Enhancer',
    href: '/qr-enhancer/',
    tagline: 'Fix blurry codes, upscale to 8K',
    detail: 'Sharpen, upscale, boost error correction, add quiet zones for print.',
  },
  {
    name: 'Decoder',
    href: '/qr-decoder/',
    tagline: 'Read any QR, export to 9 formats',
    detail: 'JSON, Python, JavaScript, SVG & more. Auto-parse vCard, WiFi, UPI.',
  },
] as const;

// ─── Page Component ──────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <>
      {/* ─── Unique Homepage Content (VISIBLE, server-rendered) ──────────── */}
      <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-6">
        {/* H1 — unique to homepage, different from any tool page */}
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-center text-foreground mb-2">
          The Free QR Code Toolkit for Everyone
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground text-center max-w-2xl mx-auto mb-8">
          Six powerful tools — generate, bulk-create, customize, scan, enhance &amp; decode — all in one place. No sign-up, no watermarks, 100% browser-based.
        </p>

        {/* ─── Why QREndlessPro? ───────────────────────────────────────── */}
        <h2 className="text-xl sm:text-2xl font-bold text-foreground text-center mb-5">
          Why QREndlessPro?
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {WHY_CARDS.map((card) => (
            <Card key={card.title} className="bg-card/80 hover:bg-card transition-colors">
              <CardContent className="pt-5 pb-5 px-5 gap-3">
                <span className="text-2xl" role="img" aria-label={card.title}>{card.icon}</span>
                <h3 className="text-base font-semibold text-foreground leading-snug">{card.title}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{card.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* ─── Compare Our Tools ───────────────────────────────────────── */}
        <h2 className="text-xl sm:text-2xl font-bold text-foreground text-center mb-5">
          Compare Our Tools
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
          {TOOL_COMPARISONS.map((tool) => (
            <Card key={tool.name} className="bg-card/80 hover:bg-card transition-colors group">
              <CardContent className="pt-5 pb-5 px-5 gap-2.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-foreground">{tool.name}</h3>
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                    Free
                  </Badge>
                </div>
                <p className="text-sm font-medium text-foreground/80">{tool.tagline}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{tool.detail}</p>
                <a
                  href={tool.href}
                  className="inline-flex items-center text-xs font-medium text-primary hover:underline mt-1 group-hover:underline"
                >
                  Try {tool.name} →
                </a>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* ─── Trust Bar ───────────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm text-muted-foreground font-medium py-4 border-t border-border">
          <span className="flex items-center gap-1">
            <span className="font-bold text-foreground">50K+</span> users
          </span>
          <span className="text-border" aria-hidden="true">·</span>
          <span className="flex items-center gap-1">
            <span className="font-bold text-amber-500">4.9★</span> rating
          </span>
          <span className="text-border" aria-hidden="true">·</span>
          <span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">100%</span> browser-based
          </span>
          <span className="text-border" aria-hidden="true">·</span>
          <span>
            <span className="font-bold text-foreground">Zero</span> data uploads
          </span>
        </div>
      </section>

      {/* ─── App Shell (full tool UI — identical to before) ─────────────── */}
      <AppPageShell />
    </>
  );
}
