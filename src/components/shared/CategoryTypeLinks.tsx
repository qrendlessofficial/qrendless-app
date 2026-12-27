/**
 * CategoryTypeLinks — server-rendered, per-category content section for
 * /bulk-qr/[category]/ and /qr-customize/[category]/ pages.
 *
 * Purpose (AdSense readiness audit, fix #6):
 *   The bulk-qr and qr-customize category families shared ~92% of their text.
 *   This component adds genuinely unique per-category content: the REAL list of
 *   QR types in that category (from public/type-data.json — the same source
 *   that drives /qr-generator/[category]/[type]/ generateStaticParams, so every
 *   link is a guaranteed-valid static URL), with family-specific framing.
 *
 * Zero-harm rules respected: no URL, slug, title, or tool-engine changes.
 * Server Component — no 'use client'.
 */

import Link from 'next/link';
import { readFileSync } from 'fs';
import { join } from 'path';

interface TypeEntry {
  cleanName?: string;
  typeName: string;
  typeDescription: string;
  categorySlug: string;
}

function loadTypeData(): Record<string, TypeEntry> {
  try {
    const dataPath = join(process.cwd(), 'public', 'type-data.json');
    return JSON.parse(readFileSync(dataPath, 'utf-8'));
  } catch {
    return {};
  }
}

export default function CategoryTypeLinks({
  categorySlug,
  cleanName,
  mode,
}: {
  categorySlug: string;
  cleanName: string;
  mode: 'bulk' | 'customize';
}) {
  const all = loadTypeData();
  const entries = Object.entries(all).filter(
    ([key, td]) => td.categorySlug === categorySlug && key !== `${categorySlug}/x-placeholder`
  );

  if (entries.length === 0) return null;

  const heading =
    mode === 'bulk'
      ? `${cleanName} QR Types You Can Generate in Bulk`
      : `${cleanName} QR Types You Can Customize`;

  const intro =
    mode === 'bulk'
      ? `Every ${cleanName.toLowerCase()} QR type below works in the bulk generator — import a CSV with your data and export the whole batch as a Grid PDF or ZIP archive. Each type has its own guide page with input rules and examples.`
      : `Every ${cleanName.toLowerCase()} QR type below can be branded in the Customize tool — logos, gradient colors, dot styles, frames, and a live scannability score. Each type has its own guide page with input rules and examples.`;

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 border-t border-border/40">
      <h2 className="text-xl sm:text-2xl font-bold mb-4">{heading}</h2>
      <p className="text-sm sm:text-base text-muted-foreground mb-4">{intro}</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {entries.map(([key, td]) => (
          <Link
            key={key}
            href={`/qr-generator/${key}/`}
            className="flex items-center min-h-[44px] sm:min-h-0 rounded-lg bg-muted/50 border border-border/30 px-3 py-2 text-xs sm:text-sm text-foreground hover:border-primary/40 hover:bg-muted transition-colors"
            title={td.typeDescription}
          >
            {td.cleanName || td.typeName}
          </Link>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        {mode === 'bulk' ? (
          <>
            Prefer to design one code at a time? Open the{' '}
            <Link href="/qr-customize/" className="text-primary underline hover:text-primary/80">
              QR Customizer
            </Link>{' '}
            or the{' '}
            <Link href={`/qr-generator/${categorySlug}/`} className="text-primary underline hover:text-primary/80">
              {cleanName} QR generator
            </Link>
            .
          </>
        ) : (
          <>
            Need many codes at once? Use the{' '}
            <Link href={`/bulk-qr/${categorySlug}/`} className="text-primary underline hover:text-primary/80">
              bulk {cleanName.toLowerCase()} QR generator
            </Link>{' '}
            or the{' '}
            <Link href={`/qr-generator/${categorySlug}/`} className="text-primary underline hover:text-primary/80">
              {cleanName} QR generator
            </Link>
            .
          </>
        )}
      </p>
    </section>
  );
}
