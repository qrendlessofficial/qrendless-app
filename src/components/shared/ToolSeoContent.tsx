/**
 * ToolSeoContent — Server-rendered, unique, indexable content per tool page.
 *
 * Renders a visible, professionally-styled content section below the tool UI,
 * following the ilovepdf/smallpdf pattern. This provides:
 *
 * 1. SEO: Unique <h1>, description, and feature list per tool page so
 *    Googlebot sees distinct body content per URL → independent indexing.
 * 2. AdSense approval: Visible content ensures AdSense reviewers see real,
 *    meaningful text — not an empty page with only interactive UI.
 * 3. User trust: Professional information section builds credibility and
 *    helps users understand the tool's capabilities at a glance.
 * 4. Navigation: Visible breadcrumbs (Home > Tool) match big-site pattern.
 *
 * IMPORTANT: We use semantic HTML (<h1>, <h2>, <ul>, <li>) for structured
 * meaning. This is a Server Component — no 'use client' directive.
 */

import Link from 'next/link';
import { ChevronRight, Home } from '@/components/shared/sprite-icons';
import { BASE_URL } from '@/lib/route-config';

interface ToolSeoProps {
  h1: string;
  description: string;
  features: string[];
  useCases?: string[];
  /** Breadcrumb label (e.g. "QR Generator") — defaults to h1 */
  breadcrumbLabel?: string;
  /** Canonical path of the current page (e.g. "/qr-generator/"). Used for the
   *  BreadcrumbList position-2 item and the SoftwareApplication url. When
   *  omitted, both fall back to the site root (previous behavior). */
  toolPath?: string;
  /** Heading level for the SEO heading. Defaults to "h1" (previous behavior —
   *  pages whose landing component already renders its own <h1> pass "h2" to
   *  avoid duplicate H1s; identical classes, zero visual change). */
  headingTag?: 'h1' | 'h2';
}

export default function ToolSeoContent({ h1, description, features, useCases, breadcrumbLabel, toolPath, headingTag: Heading = 'h1' }: ToolSeoProps) {
  const crumbLabel = breadcrumbLabel || h1.split('—')[0].split(':')[0].trim();
  const pageUrl = toolPath ? `${BASE_URL}${toolPath}` : `${BASE_URL}/`;
  return (
    <section
      id="tool-seo-content"
      aria-label="Tool information"
      className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 border-t border-border/40"
    >
      {/* Breadcrumbs — visible navigation trail (iLovePDF/Smallpdf pattern) */}
      <nav aria-label="Breadcrumb" className="mb-4">
        <ol className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground">
          <li>
            <Link
              href="/"
              className="relative inline-flex items-center gap-1 hover:text-foreground transition-colors before:content-[''] before:absolute before:-inset-4 sm:before:hidden"
              aria-label="Home"
            >
              <Home className="h-3 w-3" />
              <span className="sr-only">Home</span>
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3 w-3 text-muted-foreground/40" />
          </li>
          <li aria-current="page" className="font-medium text-foreground truncate max-w-[200px] sm:max-w-none">
            {crumbLabel}
          </li>
        </ol>
      </nav>

      {/* SEO heading — h1 by default (sole H1 on pages without their own hero
          heading); pages that render their own tool-title <h1> pass "h2" so the
          page keeps exactly one <h1>. Same classes → identical rendering. */}
      <Heading className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-foreground">
        {h1}
      </Heading>

      {/* Description */}
      <p className="mt-3 text-sm sm:text-base leading-relaxed text-muted-foreground max-w-3xl">
        {description}
      </p>

      {/* SEO FIX: JSON-LD BreadcrumbList — includes current page (was broken in layout.tsx) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: "https://qrendless.pro/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: crumbLabel,
                item: pageUrl,
              },
            ],
          }),
        }}
      />

      {/* SEO FIX: SoftwareApplication JSON-LD — tells Google this page is a tool/app
          Helps with "software application" rich results in SERP */}
      {/* SAGE AEO/GEO audit: added screenshot (recommended property — Google's
          SoftwareApplication validator) + publisher logo. aggregateRating
          deliberately NOT added: no real review system exists on the site, and
          fabricating ratings violates the owner's no-false-claims rule. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: crumbLabel,
            applicationCategory: "UtilityApplication",
            operatingSystem: "Any (web browser)",
            offers: {
              "@type": "Offer",
              price: "0",
              priceCurrency: "USD",
            },
            description: description.slice(0, 200),
            featureList: features,
            url: pageUrl,
            screenshot: {
              "@type": "ImageObject",
              url: "https://qrendless.pro/demo-images/home-demo.png",
              width: 864,
              height: 1152,
              caption: "QREndless free browser tool interface",
            },
            isAccessibleForFree: true,
            publisher: {
              "@type": "Organization",
              name: "QREndless",
              url: "https://qrendless.pro/",
              logo: {
                "@type": "ImageObject",
                url: "https://qrendless.pro/icon-512.png",
                width: 512,
                height: 512,
              },
            },
          }),
        }}
      />

      {/* Key Features — Grid of feature cards */}
      {/* v50 SEO/A11Y FIX: was <h3> — it skipped from the <h1> straight to h3
          (heading-order failure on EVERY tool page + homepage). <h2> under the
          <h1> is the correct sequential level; visual styling unchanged. */}
      <h2 className="mt-8 text-lg font-semibold text-foreground">
        Key Features
      </h2>
      <ul
        role="list"
        className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3"
      >
        {features.map((feature) => (
          <li key={feature}>
            <div className="flex items-start gap-2.5 rounded-lg border border-border/50 bg-muted/30 px-3 py-2.5 transition-colors hover:bg-muted/50">
              <div
                className="mt-0.5 size-2 shrink-0 rounded-full bg-primary/70"
                aria-hidden="true"
              />
              <span className="text-sm font-medium text-foreground leading-snug">
                {feature}
              </span>
            </div>
          </li>
        ))}
      </ul>

      {/* Popular Use Cases — Badge-style list */}
      {useCases && useCases.length > 0 && (
        <>
          <h2 className="mt-8 text-lg font-semibold text-foreground">
            Popular Use Cases
          </h2>
          <ul
            role="list"
            className="mt-4 flex flex-wrap gap-2"
          >
            {useCases.map((useCase) => (
              <li key={useCase}>
                <span className="inline-flex items-center rounded-md border border-border/50 bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground">
                  {useCase}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
