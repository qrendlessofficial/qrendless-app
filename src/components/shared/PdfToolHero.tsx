'use client';

/**
 * PdfToolHero — shared gold-standard hero section for ALL PDF tool pages.
 *
 * Renders the exact same hero pattern first established by the PDF Compressor:
 *   - small icon box (h-10 w-10 sm:h-12 sm:w-12, rounded-xl, bg-primary/10)
 *   - small title (text-xl sm:text-2xl md:text-3xl font-extrabold)
 *   - small tagline (text-xs sm:text-sm text-muted-foreground max-w-lg)
 *   - tight padding (py-4 sm:py-6)
 *
 * Usage:
 *   <PdfToolHero
 *     icon={<Minimize2 className="h-5 w-5 sm:h-6 sm:w-6" />}
 *     title="PDF Compressor"
 *     tagline="Reduce PDF size in your browser. ..."
 *   />
 *
 * The whole section is wrapped so the parent can conditionally mount it
 * (e.g. `{!originalFile && <PdfToolHero ... />}`).
 */

import type { ReactNode } from 'react';

type PdfToolHeroProps = {
  /** Lucide icon element, typically with `className="h-5 w-5 sm:h-6 sm:w-6"`. */
  icon: ReactNode;
  /** H1 title text (e.g. "PDF Compressor"). */
  title: string;
  /** One-line tagline shown under the title. */
  tagline: string;
};

export default function PdfToolHero({ icon, title, tagline }: PdfToolHeroProps) {
  return (
    <section className="bg-background">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-6">
        <div className="text-center max-w-2xl mx-auto">
          <div className="inline-flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-2 sm:mb-3">
            {icon}
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-1.5 sm:mb-2">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-lg mx-auto leading-snug">
            {tagline}
          </p>
        </div>
      </div>
    </section>
  );
}
