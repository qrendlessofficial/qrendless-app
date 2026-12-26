import type { Metadata } from 'next';
import { ArrowLeft } from '@/components/shared/sprite-icons';
import Link from 'next/link';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { AboutUsContent } from '@/components/shared/LegalContent';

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
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 sm:py-10 pb-[max(2rem,env(safe-area-inset-bottom)+2rem)]">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <AboutUsContent />
          <div className="mt-10 pt-6 border-t border-border/20 text-center">
            <p className="text-[11px] text-muted-foreground/40">
              © {new Date().getFullYear()} QREndless by Digital Tools Inc. All rights reserved.
            </p>
          </div>
        </div>
      </main>
      <div className="mt-auto">
        <PremiumFooter />
      </div>
    </div>
  );
}
