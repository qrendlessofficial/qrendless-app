import type { Metadata } from 'next';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';
import ContactWaveBody from '@/components/shared/ContactWaveBody';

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
        {/* ─── WAVE THEME contact layout (incoming/wave/pages/Contact.tsx parity) ───
            Back link · Mail pill hero · info cards · guidance + form 2-col grid.
            The form keeps the ORIGINAL backend stack (Turnstile + honeypot +
            rate limits + /api/contact) with WAVE styling only.
            Zero URL/metadata/SEO change; content text stays verbatim. */}
        <ContactWaveBody />
      </main>
      <div className="mt-auto">
        <PremiumFooter />
      </div>
    </div>
  );
}
