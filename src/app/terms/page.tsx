import type { Metadata } from 'next';
import LegalWaveShell from '@/components/shared/LegalWaveShell';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { TermsOfServiceContent } from '@/components/shared/LegalContent';

export const metadata: Metadata = {
  title: 'Terms of Service | QREndless',
  description: 'Terms of service for QREndless free QR code tools. Understand the terms governing use of our tools.',
  alternates: {
    canonical: 'https://qrendless.pro/terms/',
    languages: {
      'en': 'https://qrendless.pro/terms/',
      'x-default': 'https://qrendless.pro/terms/',
    },
  },
  robots: { index: false, follow: true },
  openGraph: {
    title: 'Terms of Service | QREndless',
    description: 'Terms of service for QREndless free QR code tools. Understand the terms governing use of our tools.',
    url: 'https://qrendless.pro/terms/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Terms of Service | QREndless',
    description: 'Terms of service for QREndless free QR code tools. Understand the terms governing use of our tools.',
  },
};

export default function TermsPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-background">
      {/* Site-wide top header (same as every QREndless page): logo/home, tool
          dropdowns, theme toggle, mobile drawer. */}
      <ContentPageHeader />
      <main className="flex-1">
        {/* ─── WAVE THEME document layout (LegalDocumentLayout parity) ───
            The ORIGINAL page content below is rendered verbatim; the shell adds
            the wave chrome (back link, print button, pill hero, metadata cards,
            On-This-Page TOC, related pages). Zero URL/metadata/SEO change. */}
        <LegalWaveShell
          title="Terms of Service"
          category="Legal"
          summary="Terms of service for QREndless free QR code tools. Understand the terms governing use of our tools."
          effectiveDate="October 28, 2026"
          lastUpdated="October 28, 2026"
        >
          <TermsOfServiceContent />
        </LegalWaveShell>
      </main>
      <div className="mt-auto">
        <PremiumFooter />
      </div>
    </div>
  );
}
