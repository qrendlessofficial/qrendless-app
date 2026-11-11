import type { Metadata } from 'next';
import { ArrowLeft } from '@/components/shared/sprite-icons';
import Link from 'next/link';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { ContactUsContent } from '@/components/shared/LegalContent';
import { ContactForm } from '@/components/shared/ContactForm';

export const metadata: Metadata = {
  title: 'Contact Us — QREndless Support & Feedback',
  description: 'Contact QREndless for questions, feedback or support about our free QR code tools. We respond within 24 hours.',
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
    description: 'Contact QREndless for questions, feedback or support about our free QR code tools. We respond within 24 hours.',
    url: 'https://qrendless.pro/contact/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact Us — QREndless Support & Feedback',
    description: 'Contact QREndless for questions, feedback or support about our free QR code tools. We respond within 24 hours.',
  },
};

export default function ContactPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-background">
      {/* Site-wide top header (same as every QREndless page): logo/home, tool
          dropdowns, theme toggle, mobile drawer. */}
      <ContentPageHeader />
      <main id="main-content" className="flex-1">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 sm:py-10 pb-[max(2rem,env(safe-area-inset-bottom)+2rem)]">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <ContactUsContent contactForm={<ContactForm />} />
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
