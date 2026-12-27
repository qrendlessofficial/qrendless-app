import type { Metadata } from 'next';
import LegalWaveShell from '@/components/shared/LegalWaveShell';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { PrivacyPolicyContent } from '@/components/shared/LegalContent';

export const metadata: Metadata = {
  title: 'Privacy Policy | QREndless',
  description: 'Privacy policy for QREndless. Your QR data never leaves your device. Full disclosure of cookies, Google Analytics consent mode, and Google AdSense.',
  alternates: {
    canonical: 'https://qrendless.pro/privacy/',
    languages: {
      'en': 'https://qrendless.pro/privacy/',
      'x-default': 'https://qrendless.pro/privacy/',
    },
  },
  robots: { index: false, follow: true },
  openGraph: {
    title: 'Privacy Policy | QREndless',
    description: 'Privacy policy for QREndless. Your QR data never leaves your device. Full disclosure of cookies, Google Analytics consent mode, and Google AdSense.',
    url: 'https://qrendless.pro/privacy/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Privacy Policy | QREndless',
    description: 'Privacy policy for QREndless. Your QR data never leaves your device. Full disclosure of cookies, Google Analytics consent mode, and Google AdSense.',
  },
};

export default function PrivacyPage() {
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
          title="Privacy Policy"
          category="Privacy"
          summary="Privacy policy for QREndless. Your QR data never leaves your device. Full disclosure of cookies, Google Analytics consent mode, and Google AdSense."
          effectiveDate="December 11, 2026"
          lastUpdated="December 11, 2026"
        >
          <PrivacyPolicyContent />
        </LegalWaveShell>
      </main>
      <div className="mt-auto">
        <PremiumFooter />
      </div>
    </div>
  );
}
