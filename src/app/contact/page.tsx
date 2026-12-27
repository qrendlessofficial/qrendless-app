import type { Metadata } from 'next';
import LegalWaveShell from '@/components/shared/LegalWaveShell';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { ContactUsContent } from '@/components/shared/LegalContent';
import { ContactForm } from '@/components/shared/ContactForm';

export const metadata: Metadata = {
  title: 'Contact Us — QREndless Support & Feedback',
  description: 'Contact QREndless for questions, feedback or support about our free QR code tools. We respond within 48 hours.',
  robots: { index: true, follow: true },
  alternates: {
    canonical: 'https://qrendless.pro/contact/',
    languages: {
      'en': 'https://qrendless.pro/contact/',
      'x-default': 'https://qrendless.pro/contact/',
    },
  },
  openGraph: {
    title: 'Contact Us — QREndless Support & Feedback',
    description: 'Contact QREndless for questions, feedback or support about our free QR code tools. We respond within 48 hours.',
    url: 'https://qrendless.pro/contact/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact Us — QREndless Support & Feedback',
    description: 'Contact QREndless for questions, feedback or support about our free QR code tools. We respond within 48 hours.',
  },
};

export default function ContactPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-background">
      {/* Site-wide top header (same as every QREndless page): logo/home, tool
          dropdowns, theme toggle, mobile drawer. */}
      <ContentPageHeader />
      <main className="flex-1">
        {/* ─── WAVE THEME document layout (LegalDocumentLayout parity) ───
            The ORIGINAL page content below is rendered verbatim; the shell adds
            the wave chrome (back link, print button, pill hero, metadata cards,
            On-This-Page TOC, related pages). Zero URL/metadata/SEO change.
            Also fixes the legacy broken pb-ax(…) class via the shell padding. */}
        <LegalWaveShell
          title="Contact Us"
          category="Support"
          summary="Contact QREndless for questions, feedback or support about our free QR code tools. We respond within 48 hours."
          effectiveDate="December 11, 2026"
          lastUpdated="December 11, 2026"
        >
          <ContactUsContent contactForm={<ContactForm />} />
        </LegalWaveShell>
      </main>
      <div className="mt-auto">
        <PremiumFooter />
      </div>
    </div>
  );
}
