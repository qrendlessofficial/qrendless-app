import type { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ContactUsContent } from '@/components/shared/LegalContent';
import { ContactForm } from '@/components/shared/ContactForm';
import { ContactSubmissions } from '@/components/shared/ContactSubmissions';

export const metadata: Metadata = {
  title: 'Contact Us — QREndlessPro Support & Feedback',
  description: 'Contact QREndlessPro for questions, feedback or support about our free QR code tools. We respond within 24 hours.',
  robots: { index: true, follow: true },
  alternates: {
    canonical: 'https://qrendless.pro/contact/',
    languages: {
      'en': 'https://qrendless.pro/contact/',
      'x-default': 'https://qrendless.pro/contact/',
    },
  },
  openGraph: {
    title: 'Contact Us — QREndlessPro Support & Feedback',
    description: 'Contact QREndlessPro for questions, feedback or support about our free QR code tools. We respond within 24 hours.',
    url: 'https://qrendless.pro/contact/',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact Us — QREndlessPro Support & Feedback',
    description: 'Contact QREndlessPro for questions, feedback or support about our free QR code tools. We respond within 24 hours.',
  },
};

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="shrink-0 border-b border-border/40 bg-background/95 backdrop-blur-md">
        <div className="mx-auto max-w-4xl flex items-center gap-3 px-4 sm:px-6 h-14 sm:h-16">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-muted-foreground hover:text-foreground shrink-0 -ml-1">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              <span className="text-sm font-medium">Back to Home</span>
            </Link>
          </Button>
        </div>
      </header>
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 sm:py-10 pb-[max(2rem,env(safe-area-inset-bottom)+2rem)]">
          <ContactUsContent contactForm={<ContactForm />} />
          <div className="mt-8">
            <ContactSubmissions />
          </div>
          <div className="mt-10 pt-6 border-t border-border/20 text-center">
            <p className="text-[11px] text-muted-foreground/40">
              © {new Date().getFullYear()} QREndlessPro by Digital Tools Inc. All rights reserved.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
