import type { Metadata } from 'next';
import RoofingCalculatorClient from './RoofingCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Roofing Calculator — Squares, Bundles & Cost';
const SEO_DESC =
  'Estimates sloped roof area from footprint and pitch, then squares, waste-adjusted bundles of shingles, and material cost at your price per square.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'Why multiply the footprint by a pitch factor instead of computing each slope?',
    a: 'The footprint (length × width) is the combined plan area of both roof slopes. Each slope alone is (width ÷ 2) × pitch factor × length, and the two slopes together give width × pitch factor × length — which is exactly footprint × pitch factor. One multiplication therefore covers both slopes, with pitch factor = √(rise² + 12²) ÷ 12, the hypotenuse length per 12 inches of run.',
  },
  {
    q: 'What is a roofing square?',
    a: 'A square is the industry unit for 100 square feet of roof area. Shingles, underlayment, and contractor bids are all priced per square. A 1,118 sqft roof is 11.18 squares before waste — the calculator converts for you and keeps the square figure visible so it matches quotes.',
  },
  {
    q: 'How much waste percentage should I add?',
    a: '10% suits a simple gable roof with straight edges, which is the default. Move to 15% or more for hips, valleys, dormers, and lots of cutting, since those shapes turn shingles into offcuts. Starter courses and ridge caps can add a bundle or two on top — the bundle figure already rounds up to whole packages.',
  },
  {
    q: 'Why are bundles rounded up, and why 33 sqft per bundle?',
    a: 'Shingles ship in fixed bundles — 33 sqft per bundle is the standard 3-tab coverage, so 3 bundles cover one square exactly. You cannot buy partial bundles, so the calculator rounds up to the next whole package. Architectural shingles often use fewer sqft per bundle; change the coverage field to match the product you are pricing.',
  },
  {
    q: 'Does the tool report my house dimensions anywhere?',
    a: 'No. The whole estimate runs client-side — dimensions, pitch, and price are processed by JavaScript in your browser and never uploaded, stored, or shared. No account and no cookies are involved.',
  },
];

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

const appSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Roofing Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/roofing-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/roofing-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/roofing-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RoofingCalculatorClient faqs={FAQS} />
    </>
  );
}
