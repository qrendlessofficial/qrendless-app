import type { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { CookiePolicyContent } from '@/components/shared/LegalContent';

export const metadata: Metadata = {
  title: 'Cookie Policy | QREndlessPro',
  description: 'Cookie policy for QREndlessPro. Learn about cookies we use, consent handling & how to control your preferences.',
  alternates: {
    canonical: 'https://qrendless.pro/cookies/',
    languages: {
      'en': 'https://qrendless.pro/cookies/',
      'x-default': 'https://qrendless.pro/cookies/',
    },
  },
  robots: { index: false, follow: true },
  openGraph: {
    title: 'Cookie Policy | QREndlessPro',
    description: 'Cookie policy for QREndlessPro. Learn about cookies we use, consent handling & how to control your preferences.',
    url: 'https://qrendless.pro/cookies/',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cookie Policy | QREndlessPro',
    description: 'Cookie policy for QREndlessPro. Learn about cookies we use, consent handling & how to control your preferences.',
  },
};

export default function CookiesPage() {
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
          <CookiePolicyContent />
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
