/**
 * BarcodeTypeGuide — server-rendered, data-driven content section for
 * /barcode-generator/[type]/ pages.
 *
 * Purpose (AdSense readiness audit, fix #1):
 *   These 105 type pages previously rendered ONLY the tool UI (~948 words,
 *   no content sections, no FAQPage schema). This component adds:
 *   1. Unique per-type text generated from REAL catalog data (barcode-catalog.ts):
 *      name, description, input rules, sample data, category context.
 *   2. Category-level symbology facts (no fabricated claims).
 *   3. FAQPage JSON-LD (was missing on these pages).
 *   4. Internal links to sibling type pages + the /barcode/ guide page
 *      (all guaranteed-valid slugs from the same catalog).
 *
 * Zero-harm rules respected: no URL, slug, title, or tool-engine changes.
 * This is a Server Component — no 'use client'.
 */

import Link from 'next/link';
import type { BarcodeType } from '@/lib/barcode-catalog';
import { getBarcodeSlug } from '@/lib/barcode-catalog';

/** Real, generic symbology facts per category (safe, verifiable statements). */
const CATEGORY_FACTS: Record<string, string> = {
  'Linear Codes':
    'Linear (1D) symbologies encode data in the widths of parallel bars and spaces. They are read left-to-right by laser scanners, CCD readers, and phone cameras, and they need a clear quiet zone on both sides so the reader can locate the start and stop patterns. Linear codes hold little data — usually a short reference number — which is exactly why they remain the standard for product and asset identification.',
  'Code 2 of 5 Family':
    'The Code 2 of 5 family is a group of numeric-only symbologies that encode digits in pairs of bars (and, in interleaved variants, in the spaces between them). Early variants encode only in the bars, which makes them easy to print but not self-checking; interleaved variants alternate digits between bars and spaces for higher density. They are widely used for warehouse labels, industrial tracking, and airline baggage tags where the data is purely numeric.',
  'EAN / UPC':
    'EAN and UPC are the retail barcodes managed by GS1. Every product code ends with a check digit computed with the GS1 mod-10 algorithm, so a mistyped number is rejected instead of silently pointing at another product. UPC-A is used in North America, EAN-13 across Europe and most of the world, and the compact UPC-E and EAN-8 variants exist for small packages. The first product ever scanned with a retail barcode was a pack of Wrigley\u2019s chewing gum in 1974.',
  '2D Codes':
    'Two-dimensional symbologies encode data in both directions and carry built-in Reed-Solomon error correction, so the symbol stays readable even when part of it is damaged. Because they can hold hundreds of characters, 2D codes are used for tickets, boarding passes, item tracking, and mobile payments. They are read by camera-based imagers rather than laser scanners.',
  'GS1 DataBar':
    'GS1 DataBar is the GS1 family of small omnidirectional retail barcodes designed for items that cannot carry a full EAN-13, such as loose produce, variable-weight meat, and coupons. All DataBar variants encode a 14-digit GTIN and are read at supermarket checkout by omnidirectional scanners.',
  'GS1 & GS1 Composite':
    'GS1 barcodes combine application identifiers (AIs), written in parentheses, with the data itself, so a single symbol can carry a GTIN plus batch numbers, expiry dates, weights, and more. Composite variants add a 2D layer on top of the linear code to hold that extra data while staying compatible with existing retail scanners.',
  'Postal Symbologies':
    'Postal symbologies encode routing data for mail sorting. They are printed on envelopes and parcels and read by high-speed sorting machines; several variants use half-height bars to encode digits and delivery-point information compactly.',
  'Pharmaceutical':
    'Pharmaceutical coding standards exist so that every medicine package can be identified uniquely across the supply chain, from manufacturer to pharmacy. Strict structure checking is intentional: a mis-read code in this industry is a safety problem, so the input rules below matter.',
};

const FALLBACK_FACT =
  'This symbology was designed for a specific industry workflow, and readers check its structure strictly — follow the input rules below so the generated symbol scans correctly the first time.';

/** Where the category's codes are typically used (real, generic use contexts). */
const CATEGORY_USES: Record<string, string> = {
  'Linear Codes': 'inventory and asset labels, shipping references, library cards, and equipment tags',
  'Code 2 of 5 Family': 'warehouse shelving, outer packaging, industrial sorting lines, and baggage tags',
  'EAN / UPC': 'retail products, groceries, books, and anything sold at a point of sale',
  '2D Codes': 'tickets, boarding passes, payment codes, electronic IDs, and small-item traceability',
  'GS1 DataBar': 'fresh produce, variable-weight items, coupons, and small retail packages',
  'GS1 & GS1 Composite': 'shipping labels, logistics units, healthcare products, and any GS1-labelled trade item',
  'Postal Symbologies': 'letters, parcels, and reply-mail items processed by postal sorting machines',
  'Pharmaceutical': 'medicine packaging, pharmacy stock, and regulated healthcare products',
};

const FALLBACK_USES = 'product labeling, internal tracking, and document management workflows';

export default function BarcodeTypeGuide({
  type,
  categoryLabel,
  siblings,
}: {
  type: BarcodeType;
  categoryLabel: string;
  siblings: BarcodeType[];
}) {
  const name = type.name;
  const slug = getBarcodeSlug(type.id);
  const fact = CATEGORY_FACTS[categoryLabel] ?? FALLBACK_FACT;
  const uses = CATEGORY_USES[categoryLabel] ?? FALLBACK_USES;

  const faqs = [
    {
      q: `Is the ${name} barcode generator free?`,
      a: `Yes. You can generate and download ${name} barcodes for free, with no sign-up and no watermark. Generation runs entirely in your browser — your data is never uploaded.`,
    },
    {
      q: `What data can I encode in a ${name} barcode?`,
      a: `${type.hint}. For example: ${type.sample}. If your data does not match the expected format, the encoder will show an error instead of producing a symbol that cannot scan.`,
    },
    {
      q: `Which download formats are supported?`,
      a: `PNG for screens and documents, and SVG for unlimited-quality print and design work. Both formats are rendered locally in your browser.`,
    },
    {
      q: `Does a ${name} barcode expire?`,
      a: `No. The barcode is a fixed image of the data you entered — it keeps scanning for as long as the print or display lasts. If your data changes, simply generate a new barcode.`,
    },
  ];

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  return (
    <div className="min-h-dvh bg-background">
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 border-t border-border/40">
        <h2 className="text-xl sm:text-2xl font-bold mb-4">About the {name} Barcode</h2>
        <div className="space-y-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
          <p>
            The {name} barcode belongs to the {categoryLabel} family. {type.desc}. On this page you can
            generate {name} barcodes directly in your browser: enter your data, watch the preview update in
            real time, then download the finished symbol as PNG or SVG. Rendering happens locally on your
            device — nothing you type is ever uploaded to a server.
          </p>
          <p>{fact}</p>
          <p>
            {name} codes are used for {uses}. Because the data is fixed inside the symbol at generation
            time, a printed {name} barcode keeps working indefinitely — there is no service behind it, no
            expiry date, and no per-scan fee.
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 border-t border-border/40">
        <h2 className="text-xl sm:text-2xl font-bold mb-4">{name} Data Format &amp; Rules</h2>
        <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-muted-foreground">
          <li>
            <strong className="text-foreground">Input format:</strong> {type.hint}
          </li>
          <li>
            <strong className="text-foreground">Example data:</strong>{' '}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs sm:text-sm">{type.sample}</code>
          </li>
          <li>
            <strong className="text-foreground">Validation:</strong> the generator checks your input against
            the {name} specification and reports errors before rendering, so you never download a symbol that
            cannot scan.
          </li>
          <li>
            <strong className="text-foreground">Quiet zone:</strong> keep a clear margin around the printed
            symbol — readers use it to find the start and stop patterns.
          </li>
        </ul>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 border-t border-border/40">
        <h2 className="text-xl sm:text-2xl font-bold mb-4">{name} Barcode — Frequently Asked Questions</h2>
        <div className="space-y-4">
          {faqs.map((f) => (
            <div key={f.q}>
              <h3 className="font-semibold text-base sm:text-lg mb-1 text-foreground">{f.q}</h3>
              <p className="text-sm sm:text-base text-muted-foreground">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 border-t border-border/40">
        <h2 className="text-xl sm:text-2xl font-bold mb-4">More {categoryLabel} Barcode Types</h2>
        <p className="text-sm sm:text-base text-muted-foreground mb-4">
          Need a different symbology? Every type below has its own generator page with the same
          browser-based, no-signup workflow. Looking for the long-form reference instead? Read the{' '}
          <Link href={`/barcode/${slug}/`} className="text-primary underline hover:text-primary/80">
            {name} guide
          </Link>
          , or generate many codes at once with the{' '}
          <Link href="/bulk-barcode/" className="text-primary underline hover:text-primary/80">
            bulk barcode generator
          </Link>
          .
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {siblings.map((s) => (
            <Link
              key={s.id}
              href={`/barcode-generator/${getBarcodeSlug(s.id)}/`}
              className="rounded-lg bg-muted/50 border border-border/30 px-3 py-2 text-xs sm:text-sm text-foreground hover:border-primary/40 hover:bg-muted transition-colors"
            >
              {s.name}
            </Link>
          ))}
        </div>
        <div className="mt-4 text-sm text-muted-foreground">
          <Link href="/barcode-generator/" className="text-primary underline hover:text-primary/80">
            ← All barcode types
          </Link>
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
    </div>
  );
}
