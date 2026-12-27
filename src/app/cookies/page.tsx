import type { Metadata } from 'next';
import LegalWaveShell from '@/components/shared/LegalWaveShell';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { CookiePolicyContent } from '@/components/shared/LegalContent';

export const metadata: Metadata = {
  title: 'Cookie Policy | QREndless',
  description: 'Cookie policy for QREndless. Learn about cookies we use, consent handling & how to control your preferences.',
  alternates: {
    canonical: 'https://qrendless.pro/cookies/',
    languages: {
      'en': 'https://qrendless.pro/cookies/',
      'x-default': 'https://qrendless.pro/cookies/',
    },
  },
  robots: { index: false, follow: true },
  openGraph: {
    title: 'Cookie Policy | QREndless',
    description: 'Cookie policy for QREndless. Learn about cookies we use, consent handling & how to control your preferences.',
    url: 'https://qrendless.pro/cookies/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cookie Policy | QREndless',
    description: 'Cookie policy for QREndless. Learn about cookies we use, consent handling & how to control your preferences.',
  },
};

export default function CookiesPage() {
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
          title="Cookie Policy"
          category="Cookies"
          summary="Cookie policy for QREndless. Learn about cookies we use, consent handling & how to control your preferences."
          effectiveDate="October 28, 2026"
          lastUpdated="October 28, 2026"
        >
          <CookiePolicyContent />
        </LegalWaveShell>
      </main>
      <div className="mt-auto">
        <PremiumFooter />
      </div>
    </div>
  );
}
