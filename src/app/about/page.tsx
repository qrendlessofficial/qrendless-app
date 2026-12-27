import type { Metadata } from 'next';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';
import AboutWaveBody from '@/components/shared/AboutWaveBody';

export const metadata: Metadata = {
  title: 'About QREndless — Free Online QR Code Tools',
  description: 'QREndless offers 260+ free browser tools — QR generator, customizer, scanner & more, plus PDF, image and calculator tools. 100% browser-based, no sign-up.',
  robots: { index: true, follow: true },
  alternates: {
    canonical: 'https://qrendless.pro/about/',
    languages: {
      'en': 'https://qrendless.pro/about/',
      'x-default': 'https://qrendless.pro/about/',
    },
  },
  openGraph: {
    title: 'About QREndless — Free Online QR Code Tools',
    description: 'QREndless offers 260+ free browser tools — QR generator, customizer, scanner & more, plus PDF, image and calculator tools. 100% browser-based, no sign-up.',
    url: 'https://qrendless.pro/about/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About QREndless — Free Online QR Code Tools',
    description: 'QREndless offers 260+ free browser tools — QR generator, customizer, scanner & more, plus PDF, image and calculator tools. 100% browser-based, no sign-up.',
  },
};

export default function AboutPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-background">
      {/* Site-wide top header (same as every QREndless page): logo/home, tool
          dropdowns, theme toggle, mobile drawer. */}
      <ContentPageHeader />
      <main className="flex-1">
        {/* ─── WAVE THEME about layout (incoming/wave/pages/About.tsx parity) ───
            Back link · QrCode pill hero · full-width Wave cards (stats row,
            mission, founder note, differentiators, tools, export, privacy,
            ecosystem, contact) · Wave footer nav row.
            Zero URL/metadata/SEO change; content text stays verbatim. */}
        <AboutWaveBody />
      </main>
      <div className="mt-auto">
        <PremiumFooter />
      </div>
    </div>
  );
}
