/**
 * Homepage — /
 * ─────────────────────────────────────────────────────────────────────────────
 * Server Component that renders the full AppPageShell.
 *
 * The unique homepage content (H1, "Why QREndless?", "Compare Our Tools",
 * trust bar) is handled INSIDE PremiumHomePage within the scrollable area
 * below the header — NOT above it. This prevents content from appearing
 * above the header/navigation bar, which looked like a popup overlay when
 * scrolling.
 */

import type { Metadata } from 'next';
import AppPageShell from '@/components/qr/AppPageShell';
import ToolSeoContent from '@/components/shared/ToolSeoContent';
import {
  HOME_FAQS,
  HOME_DATE_PUBLISHED,
  HOME_LAST_UPDATED,
} from '@/lib/home-faq-data';

// ─── Homepage Metadata ──────────────────────────────────────────────────────────
// The layout already defines base metadata; this overrides title/description
// specifically for the homepage route.

export const metadata: Metadata = {
  title: 'Free QR, Barcode, Calculator, Image, PDF Tools | QREndless', // TASK B: 58 raw chars (≤60)
  // TASK B (2026-12-11): count claims refreshed to the registry truth —
  // 268 tool routes in src/lib/route-config.ts (excl. hubs/legal/system), so
  // "260+ free tools" holds. Calculators: 156 entries ending in "-calculator"
  // (158 with unit/roman converters) → "150+ calculators" is the accurate claim.
  description:
    '260+ free browser tools — QR, barcode, 150+ calculators, image & PDF tools. No sign-up, no upload, 100% browser-based.',
  alternates: {
    canonical: 'https://qrendless.pro/',
    languages: {
      'en': 'https://qrendless.pro/',
      'x-default': 'https://qrendless.pro/',
    },
  },
  openGraph: {
    title: 'Free QR, Barcode, Calculator, Image, PDF Tools | QREndless', // TASK B: 58 raw chars (≤60)
    description:
      '260+ free browser tools — QR, barcode, 150+ calculators, image & PDF tools. No sign-up, no upload, 100% browser-based.',
    url: 'https://qrendless.pro/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free QR, Barcode, Calculator, Image, PDF Tools | QREndless', // TASK B: 58 raw chars (≤60)
    description:
      '260+ free browser tools — QR, barcode, 150+ calculators, image & PDF tools. No sign-up, no upload, 100% browser-based.',
  },
};

// ─── Page Component ──────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <>
      {/* ─── SAGE AEO/GEO audit fixes: FAQPage + WebPage JSON-LD ───
          FAQPage enables voice-assistant FAQ answers + People-Also-Ask style
          extraction (SAGE: "✕ No FAQPage schema detected"). WebPage carries
          speakable (voice readiness), author Organization (E-E-A-T), and real
          datePublished/dateModified recency signals. The FAQ strings are the
          SAME HOME_FAQS array the visible section in PremiumHomePage renders —
          schema and visible content can never drift apart (Google requirement). */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: HOME_FAQS.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: faq.answer,
              },
            })),
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Free QR, Barcode, Calculator, Image & PDF Tools | QREndless",
            url: "https://qrendless.pro/",
            description:
              "260+ free browser-based tools — QR, barcode, 150+ calculators, image & PDF tools. No sign-up, no upload, 100% browser-based.",
            inLanguage: "en",
            isPartOf: {
              "@type": "WebSite",
              name: "QREndless",
              url: "https://qrendless.pro",
            },
            author: {
              "@type": "Organization",
              name: "QREndless",
              url: "https://qrendless.pro",
              logo: "https://qrendless.pro/icon-512.png",
            },
            publisher: {
              "@type": "Organization",
              name: "QREndless",
              url: "https://qrendless.pro",
              logo: "https://qrendless.pro/icon-512.png",
            },
            datePublished: HOME_DATE_PUBLISHED,
            dateModified: HOME_LAST_UPDATED,
            /* speakable → .qre-speakable class on the visible FAQ answers +
                lead paragraphs (voice/LLM-ready content sections). */
            speakable: {
              "@type": "SpeakableSpecification",
              cssSelector: [".qre-speakable"],
            },
          }),
        }}
      />
      <AppPageShell />
      <ToolSeoContent
        toolPath="/"
        h1="Free QR, Barcode, Calculator, Image & PDF Tools"
        description="260+ free browser-based tools — QR & barcode generator, 150+ calculators, image, PDF and generator tools. No sign-up, no upload, 100% private. 100% local — nothing leaves your device."
        features={[
          '260+ free tools',
          '100% browser-based',
          'No sign-up required',
          'No data uploaded',
          '100% local processing',
          'Chrome extension + WordPress plugin',
        ]}
        useCases={[
          'QR codes for business cards',
          'Barcode labels for products',
          'Image resizing & cropping',
          'PDF merging & splitting',
          'Calculators for finance',
          'Password generation',
        ]}
      />
    </>
  );
}
