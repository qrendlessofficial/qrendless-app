import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Code2, ArrowRight, Sparkles } from '@/components/shared/sprite-icons';

export const metadata: Metadata = {
  title: 'Developer API — Coming Soon | QREndless',
  description: 'QREndless Developer API documentation is coming soon. Generate QR codes programmatically via HTTP. Sign up to be notified when the API launches.',
  robots: { index: true, follow: true },
};

export default function ApiDocsPage() {
  return (
    <div id="main-content" className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/30 to-background px-4 py-16">
      <div className="max-w-2xl mx-auto text-center space-y-6">
        {/* Icon */}
        <div className="flex justify-center">
          <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Code2 className="h-8 w-8 text-primary" />
          </div>
        </div>

        {/* Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
          <Sparkles className="h-3.5 w-3.5" />
          Coming Soon
        </div>

        {/* Title */}
        <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-foreground">
          Developer API Documentation
        </h1>

        {/* Description */}
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl mx-auto">
          We&apos;re building a free, no-signup Developer API for generating QR codes
          programmatically via HTTP. PNG, SVG, and JSON responses — no API key required,
          CORS-enabled. The documentation will include code samples in five languages,
          a live try-it widget, and a comparison table.
        </p>

        {/* Status */}
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
          In development — launch planned soon
        </div>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button asChild className="gap-1.5">
            <Link href="/">
              Back to Home
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-1.5">
            <Link href="/qr-generator/">
              Try QR Generator
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {/* Trust line */}
        <p className="text-[10px] text-muted-foreground/50 pt-4">
          100% free · No signup · No API key · Browser-based · Zero data collection
        </p>
      </div>
    </div>
  );
}
