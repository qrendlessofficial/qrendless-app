import type { Metadata } from 'next';
import LegalWaveShell from '@/components/shared/LegalWaveShell';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { DisclaimerContent } from '@/components/shared/LegalContent';


export const metadata: Metadata = {
  title: 'Disclaimer | QREndless',
  description: 'Disclaimer for QREndless. Important info about QR scannability, third-party services & content responsibility.',
  alternates: {
    canonical: 'https://qrendless.pro/disclaimer/',
    languages: {
      'en': 'https://qrendless.pro/disclaimer/',
      'x-default': 'https://qrendless.pro/disclaimer/',
    },
  },
  robots: { index: false, follow: true },
  openGraph: {
    title: 'Disclaimer | QREndless',
    description: 'Disclaimer for QREndless. Important info about QR scannability, third-party services & content responsibility.',
    url: 'https://qrendless.pro/disclaimer/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Disclaimer | QREndless',
    description: 'Disclaimer for QREndless. Important info about QR scannability, third-party services & content responsibility.',
  },
};

export default function DisclaimerPage() {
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
          title="Disclaimer"
          category="Legal"
          summary="Disclaimer for QREndless. Important info about QR scannability, third-party services & content responsibility."
          effectiveDate="December 11, 2026"
          lastUpdated="December 11, 2026"
        >
          <DisclaimerContent />
        </LegalWaveShell>
      </main>
      <div className="mt-auto">
        <PremiumFooter />
      </div>
    </div>
  );
}
