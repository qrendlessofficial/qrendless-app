'use client';

/**
 * Tool Landing Framework — Composer
 * ─────────────────────────────────────────────────────────────────────────────
 * Renders the UNIFIED landing structure, cloned section-for-section from the
 * master template (barcode-enhancer landing page):
 *
 *   tool → SEO hero → demo image hero → how it works → feature spotlights →
 *   [guide slot] → download formats → type/mode cards → live controls →
 *   compare mode → security → use cases (gradient) → problems solved →
 *   free forever → FAQ → [related tools slot] → final CTA (gradient)
 *
 * ZERO-HARM:
 * - Tool app, SEO metadata, JSON-LD, URLs and engine stay untouched.
 * - Sections with no data are skipped — nothing is removed, only structured.
 * - The `related` slot keeps each category's own related-tools component.
 * - The `demoImage` and `guide` slots pass through each tool's EXISTING
 *   nodes (ToolDemoImage / long-form guide article) at the master's
 *   canonical positions — no content is rewritten or dropped.
 */

import { LandingHeroBlock } from './landing-sections';
import type { ToolLandingData } from './types';

import { LandingDemoHero } from './landing-sections';
import { LandingHowItWorks } from './landing-sections';
import { LandingFeatureSpotlights } from './landing-sections';
import { LandingFormatGrid } from './landing-sections';
import { LandingTypeCards } from './landing-sections';
import { LandingControlGrid } from './landing-sections';
import { LandingComparePanel } from './landing-sections';
import { LandingSecurityGrid } from './landing-sections';
import { LandingUseCases } from './landing-sections';
import { LandingProblemsSolved } from './landing-sections';
import { LandingFreeForeverSection } from './landing-sections';
import { LandingFaqSection } from './landing-sections';
import { LandingFinalCta } from './landing-sections';

export function ToolLandingSections({
  data,
  related,
  idSuffix = 'tool',
  demoImage,
  guide,
}: {
  data: ToolLandingData;
  /** Category-specific related-tools node (e.g. <RelatedPdfTools />). */
  related?: React.ReactNode;
  /** Unique suffix for demo-image microdata ids (usually the tool slug). */
  idSuffix?: string;
  /** Optional passthrough node rendered at the master's demo position
   * (right after the SEO hero, before How It Works) — typically the tool's
   * existing <ToolDemoImage /> so its illustration is preserved 1:1. */
  demoImage?: React.ReactNode;
  /** Optional passthrough node rendered at the master's long-form position
   * (right after feature spotlights) — typically the tool's existing
   * "Complete A-to-Z Guide" article, preserved 1:1. */
  guide?: React.ReactNode;
}) {
  return (
    <div className="flex-shrink-0">
      {/* ─── SEO Hero heading ─── Rendered as <h2> because the page's primary
          <h1> stays server-rendered / sr-only per the master template. */}
      <LandingHeroBlock title={data.heroTitle} description={data.heroDescription} />

      {/* ─── Demo image (passthrough node, master position) ─── */}
      {demoImage}

      {data.demo && <LandingDemoHero demo={data.demo} idSuffix={idSuffix} />}
      {data.steps && <LandingHowItWorks header={data.steps.header} steps={data.steps.items} />}
      {data.features && (
        <LandingFeatureSpotlights
          header={data.features.header}
          features={data.features.items}
          sectionId={data.types ? 'features' : 'features-guide'}
        />
      )}

      {/* ─── Long-form guide (passthrough node, master position) ─── */}
      {guide}

      {data.formats && <LandingFormatGrid header={data.formats.header} formats={data.formats.items} />}
      {data.types && <LandingTypeCards header={data.types.header} types={data.types.items} />}
      {data.controls && (
        <LandingControlGrid header={data.controls.header} controls={data.controls.items} />
      )}
      {data.compare && <LandingComparePanel compare={data.compare} />}
      {data.security && (
        <LandingSecurityGrid header={data.security.header} points={data.security.items} />
      )}
      {data.useCases && <LandingUseCases header={data.useCases.header} cases={data.useCases.items} />}
      {data.problems && (
        <LandingProblemsSolved header={data.problems.header} problems={data.problems.items} />
      )}
      {data.freeForever && <LandingFreeForeverSection data={data.freeForever} />}
      {data.faq && <LandingFaqSection header={data.faq.header} faqs={data.faq.items} />}

      {related}

      {data.finalCta && <LandingFinalCta cta={data.finalCta} />}
    </div>
  );
}

export default ToolLandingSections;
