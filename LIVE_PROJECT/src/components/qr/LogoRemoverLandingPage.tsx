'use client';

/**
 * QREndless — QR Logo Remover Landing Page
 * ─────────────────────────────────────────────────────────────────────────────
 * Follows the main site's dual-mode layout pattern:
 *   - Initial state (no result): natural height + SEO content + footer, page scrolls
 *   - Active state (result): full viewport height h-[calc(100dvh-var(--header-height))],
 *     tool fills the space, SEO content hidden, no page scroll
 *
 * Includes 800+ words of unique SEO content and FAQ with JSON-LD structured data.
 */

import { useRef, useEffect } from 'react';
import LogoRemoverApp from '@/components/qr/LogoRemoverApp';
import {
  QrCode,
  Shield,
  CheckCircle2,
  Upload,
  ScanLine,
  Download,
  RefreshCw,
  Zap,
  Lock,
  Globe,
  HelpCircle,
} from 'lucide-react';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { useLogoRemoverStore } from '@/lib/logo-remover-store';

// ─── FAQ Data ─────────────────────────────────────────────────────────────────

const FAQ_ITEMS = [
  {
    question: 'Can I remove a logo from a QR code?',
    answer:
      'Yes! Our QR Logo Remover reads the data encoded in your QR code (even with a logo partially covering it), then rebuilds a brand-new, perfectly clean QR code from that exact same data. The output is a standard QR code with no logo, no branding, and no modifications — just pure, scannable data modules. This works because QR codes use error correction (Reed-Solomon encoding), which allows the reader to recover the full data even when part of the code is obscured by a logo.',
  },
  {
    question: 'Will the clean QR code still scan perfectly?',
    answer:
      'Absolutely. Since we decode the original data first and then regenerate a fresh QR code from scratch, the output is a standard, standards-compliant QR code that scans 100% reliably on every device and app. There is no logo, no overlay, and no corruption — just a clean QR matrix with the exact same data as the original. In fact, the clean version often scans MORE reliably than the original logoed version, because logos reduce the error correction margin.',
  },
  {
    question: 'Is it safe to upload my QR code?',
    answer:
      'Yes, completely safe. Your QR code image is processed entirely in your browser — nothing is uploaded to any server. The decoding and regeneration happen locally using JavaScript libraries (jsQR for reading and qrcode for generating). Your image never leaves your device. There is no server, no storage, and no tracking of your QR code contents. This is a 100% client-side tool with zero data transmission.',
  },
  {
    question: 'What happens if the logo covers too much of the QR code?',
    answer:
      'If the logo covers more data than the error correction level can handle, jsQR will not be able to decode the QR data. In that case, the tool will show a clear warning: "Could not read QR code. The logo may cover too much data." This happens when the QR code was generated with a low error correction level (L or M) and the logo is too large. To prevent this, always generate logoed QR codes with error correction level H (High, ~30% recovery) and keep the logo under 15-20% of the total QR area.',
  },
  {
    question: 'What image formats are supported?',
    answer:
      'The tool supports all common image formats: PNG, JPEG, WebP, GIF, BMP, and SVG. The output is available in PNG (at the same resolution as the upload, minimum 1024px for quality) and SVG (vector, infinitely scalable). The PNG output preserves the resolution of your original image, or upgrades it to 1024px if the original was smaller, ensuring high-quality prints.',
  },
  {
    question: 'Does the tool change the QR code data or content?',
    answer:
      'No. The tool preserves the exact same data as the original QR code. Whether your QR code contains a URL, WiFi credentials, a vCard, UPI payment details, or plain text — the decoded data is identical. We simply remove the visual logo overlay and restore the proper QR data modules in that area. The content is not modified, truncated, or transformed in any way.',
  },
  {
    question: 'Why does the output look slightly different from the original?',
    answer:
      'The clean QR code contains the exact same data but may look slightly different because it is regenerated from scratch using a standard QR encoding algorithm. Differences can include: module arrangement (the QR encoding can vary while preserving the same data), quiet zone size (we use a standard 2-module margin), and error correction level (we use level M for a good balance of reliability and density). The visual style is different, but the data is identical and it scans perfectly.',
  },
];

// ─── JSON-LD Structured Data ──────────────────────────────────────────────────

function FAQJsonLd() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

// ─── How It Works Steps ──────────────────────────────────────────────────────

const STEPS = [
  { icon: Upload, title: 'Upload', description: 'Upload any QR code image that has a logo or branding overlay. Supports PNG, JPG, WebP, SVG and more.' },
  { icon: ScanLine, title: 'Decode Data', description: 'Our engine reads the encoded data using advanced error correction recovery — even with the logo blocking part of the code.' },
  { icon: RefreshCw, title: 'Rebuild Clean', description: 'A brand-new QR code is generated from the exact same data — no logo, no overlay, just pure scannable data modules.' },
  { icon: Download, title: 'Download', description: 'Download your clean QR code as high-quality PNG (min 1024px) or infinitely-scalable SVG. Scans 100% every time.' },
];

// ─── Landing Page Component ───────────────────────────────────────────────────

export default function LogoRemoverLandingPage() {
  const faqRef = useRef<HTMLDivElement>(null);
  const lastDecodedData = useLogoRemoverStore((s) => s.lastDecodedData);

  // isInitialState: no result yet -> show SEO content and allow scroll
  const isInitialState = !lastDecodedData;

  // Scroll to FAQ if hash is #faq
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#faq') {
      faqRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  return (
    <div className="flex flex-col bg-background text-foreground">
      {/* JSON-LD for FAQ */}
      <FAQJsonLd />

      {/* Tool Container -- dual-mode height (matches Scanner/Decoder/Enhancer pattern) */}
      <div
        className={isInitialState
          ? 'shrink-0 flex flex-col'
          : 'h-[calc(100dvh-var(--header-height))] shrink-0 flex flex-col'
        }
        data-scroll-pass
      >
        <LogoRemoverApp />
      </div>

      {/* SEO Content -- only visible in initial state (no result) */}
      {isInitialState && (
        <div className="flex-shrink-0">
          {/* -- How It Works -- */}
          <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
            <div className="text-center mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
                How QR Logo Removal Works
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground max-w-lg mx-auto">
                A simple 4-step process that removes any logo from a QR code and restores clean, perfectly scannable data modules.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {STEPS.map((step, i) => (
                <div key={step.title} className="relative rounded-xl border border-border bg-card p-5 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 mx-auto mb-3">
                    <step.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="absolute -top-3 -right-3 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                    {i + 1}
                  </div>
                  <h3 className="text-sm font-semibold mb-2">{step.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{step.description}</p>
                </div>
              ))}
            </div>
          </section>

          {/* -- Detailed Content (SEO -- 800+ words) -- */}
          <section className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
            <div className="prose prose-sm dark:prose-invert max-w-none space-y-6 text-muted-foreground">
              <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                Remove Logos from QR Codes — Free, Instant, 100% Browser-Based
              </h2>
              <p>
                QR codes with logos are everywhere — business cards, restaurant menus, event tickets, marketing materials,
                and product packaging. While logos make QR codes look branded and professional, they also reduce scanning
                reliability and take up valuable error correction capacity. Our QR Logo Remover tool lets you strip away
                any logo, watermark, or branded overlay from a QR code and get back a perfectly clean, standards-compliant
                QR code that scans on every device, every time.
              </p>
              <p>
                The tool works by leveraging the built-in error correction of QR codes. Every QR code uses Reed-Solomon
                error correction encoding, which means the data is stored with redundant information that allows readers
                to recover the full content even when part of the code is damaged or obscured. When a logo is placed in
                the center of a QR code, it covers some of those data modules — but as long as the error correction level
                is high enough (typically level H at 30% recovery), the underlying data can still be read.
              </p>
              <p>
                Our engine uses jsQR, a JavaScript QR code reader, to decode the data from your uploaded image. It reads
                the pixel data directly from the image canvas and applies QR decoding algorithms to extract the original
                content — whether that content is a URL, WiFi configuration, vCard contact, UPI payment string, or any
                other text. Once the data is successfully decoded, we use the qrcode library to regenerate a brand-new,
                perfectly clean QR code from that exact data.
              </p>
              <p>
                The result is a &ldquo;same-to-same&rdquo; QR code — it contains the identical data as the original, but
                without any logo, watermark, or visual overlay. The clean QR code uses standard black modules on a white
                background, with proper quiet zones and consistent module sizing. Because it is regenerated from scratch,
                there is zero risk of visual artifacts, partial logo remnants, or data corruption. It is simply a fresh,
                clean QR code that happens to encode the same information.
              </p>

              <h3 className="text-lg font-semibold text-foreground">Why Remove Logos from QR Codes?</h3>
              <p>
                There are several practical reasons to remove logos from QR codes. First, scanning reliability — logos
                consume error correction capacity, meaning the QR code has less redundancy to handle real-world damage
                like scratches, dirt, or printing errors. A clean QR code with full error correction is more resilient
                and scans more reliably in challenging conditions. Second, some QR code readers and scanners struggle
                with logoed QR codes, especially older devices or apps with less sophisticated decoding algorithms.
                Removing the logo ensures universal compatibility.
              </p>
              <p>
                Third, for security auditing and verification — if you need to verify what data a QR code actually
                contains, having a clean version makes it easier to decode and inspect the content without the visual
                noise of a logo. Fourth, for rebranding and white-labeling — if you are changing brand identities or
                need to use the same QR data with different branding, removing the existing logo is the first step.
                And finally, for print quality — logos with transparent backgrounds or complex colors can cause
                printing artifacts, whereas a clean black-and-white QR code prints perfectly on any material.
              </p>

              <h3 className="text-lg font-semibold text-foreground">Privacy and Security</h3>
              <p>
                Your privacy is paramount. This tool processes everything locally in your browser using JavaScript —
                there is no server-side processing, no image uploads, and no data transmission. The QR code image you
                upload is drawn to an in-memory canvas, decoded using jsQR, and the clean QR code is generated using
                the qrcode library. At no point does your image or its decoded data leave your device. There are no
                cookies tracking your usage, no analytics on the content of your QR codes, and no server logs recording
                your activity. This is a truly private, client-side tool.
              </p>

              <h3 className="text-lg font-semibold text-foreground">Technical Details</h3>
              <p>
                The tool supports all standard image formats as input: PNG, JPEG, WebP, GIF, BMP, and SVG. The output
                is available in two formats — PNG (raster, at the same resolution as the original image with a minimum
                of 1024 pixels for high-quality printing) and SVG (vector, infinitely scalable for any size). The
                regenerated QR code uses error correction level M (Medium, ~15% recovery), which provides an excellent
                balance between data density and scanning reliability. The quiet zone (white border) is set to 2 modules,
                which is the minimum recommended by the QR code specification for reliable scanning.
              </p>
            </div>
          </section>

          {/* -- Features Grid -- */}
          <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { icon: Zap, label: 'Instant' },
                { icon: Shield, label: 'Private' },
                { icon: Lock, label: 'No Upload' },
                { icon: Globe, label: 'Browser-Based' },
                { icon: CheckCircle2, label: '100% Scan' },
                { icon: QrCode, label: 'Same Data' },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-4">
                  <Icon className="h-6 w-6 text-primary" />
                  <span className="text-xs font-medium text-foreground">{label}</span>
                </div>
              ))}
            </div>
          </section>

          {/* -- FAQ Section -- */}
          <section ref={faqRef} className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3 flex items-center justify-center gap-2">
                <HelpCircle className="h-7 w-7 text-primary" />
                Frequently Asked Questions
              </h2>
              <p className="text-sm text-muted-foreground">
                Everything you need to know about removing logos from QR codes
              </p>
            </div>

            <div className="space-y-4">
              {FAQ_ITEMS.map((item) => (
                <details key={item.question} className="group rounded-xl border border-border bg-card overflow-hidden">
                  <summary className="flex items-center justify-between gap-3 p-4 sm:p-5 cursor-pointer text-sm sm:text-base font-medium text-foreground hover:bg-muted/30 transition-colors list-none">
                    <span>{item.question}</span>
                    <span className="shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180">▼</span>
                  </summary>
                  <div className="px-4 sm:px-5 pb-4 sm:pb-5 text-xs sm:text-sm text-muted-foreground leading-relaxed border-t border-border/50 pt-3">
                    {item.answer}
                  </div>
                </details>
              ))}
            </div>
          </section>

          {/* Footer (only in initial state, matching main site pattern) */}
          <PremiumFooter />
        </div>
      )}
    </div>
  );
}
