/**
 * ToolDemoImage — canonical "tool demo image" section for calculator and
 * generator landing pages (mirrors the QR tools' QRDemoImageHero SEO pattern
 * in the simple full-width figure form the calculators already use).
 *
 * Renders a rounded, bordered illustration directly below the tool section
 * with Schema.org ImageObject microdata (contentUrl, url, encodingFormat,
 * representativeOfPage) for rich SEO. The image itself is a clean,
 * text-free illustration — all descriptive copy lives in the alt text.
 *
 * Usage:
 *   <ToolDemoImage
 *     src="/images/calculator-tools/mortgage-calculator.png"
 *     alt="Free online mortgage calculator showing monthly payment breakdown…"
 *     ariaLabel="mortgage calculator illustration"
 *   />
 */

interface ToolDemoImageProps {
  /** Public image path (must exist under /public). */
  src: string;
  /** Rich SEO alt text — no text is baked into the image itself. */
  alt: string;
  /** Optional section aria-label (defaults to alt). */
  ariaLabel?: string;
  /** Eager-load the image (default true — sits just below the tool section). */
  eager?: boolean;
}

export function ToolDemoImage({ src, alt, ariaLabel, eager = true }: ToolDemoImageProps) {
  // Derive the Schema.org encodingFormat from the file extension
  // (.webp -> image/webp, anything else -> image/png).
  const format = src.toLowerCase().endsWith('.webp') ? 'image/webp' : 'image/png';
  return (
    <section className="bg-background" aria-label={ariaLabel ?? alt}>
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
        <div className="max-w-4xl mx-auto">
          <figure
            className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20"
            itemScope
            itemType="https://schema.org/ImageObject"
          >
            <img
              src={src}
              alt={alt}
              width={1344}
              height={768}
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
              className="w-full h-auto object-cover"
              itemProp="contentUrl"
            />
            <meta itemProp="url" content={`https://qrendless.pro${src}`} />
            <meta itemProp="width" content="1344" />
            <meta itemProp="height" content="768" />
            <meta itemProp="encodingFormat" content={format} />
            <meta itemProp="representativeOfPage" content="true" />
          </figure>
        </div>
      </div>
    </section>
  );
}

export default ToolDemoImage;
