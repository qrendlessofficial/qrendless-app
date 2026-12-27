import type { Metadata } from 'next';
import StairCalculatorClient from './StairCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Stair Calculator — Risers, Treads & Code Checks';
const SEO_DESC =
  'Turns total rise into riser count, actual riser height, tread count, total run, stringer length, and stair angle with IRC code and comfort checks.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'Why does the calculator round the riser count up?',
    a: 'The stairs must clear the total rise — you cannot arrive at the upper floor half a riser short. Dividing rise by target riser and taking the ceiling guarantees every riser fits within your target. The actual riser height is then recomputed as total rise ÷ riser count, which is why a 106.5 inch rise with a 7.5 inch target produces 15 risers of exactly 7.10 inches.',
  },
  {
    q: 'What is the 2R+T comfort rule?',
    a: 'The classic rule of stair comfort (related to the Blondel formula) says two risers plus one tread should total about 25 inches, with 24–26 inches feeling natural: 2 × riser + tread. Low risers want deeper treads and steep risers want shallower ones — the formula captures that trade-off. The chip passes when the sum falls inside 24–26 inches.',
  },
  {
    q: 'Does the nosing overhang count toward the run?',
    a: 'No. Total run is tread depth × treads; nosing overhangs each tread without adding horizontal floor space consumed. Code going is measured from nosing to nosing, so a 10-inch tread with a 1-inch nosing gives 11 inches of foot room per step but still a 10-inch contribution to the run.',
  },
  {
    q: 'Are these dimensions legal everywhere?',
    a: 'The code chip reflects common US IRC residential limits: riser between 4 and 7.75 inches and tread run of at least 10 inches. Many states and cities amend these numbers — some allow 7.875-inch risers or require handrail specifics this tool does not model. Always confirm with your local building department before cutting stringers.',
  },
  {
    q: 'Is anything I enter uploaded or saved?',
    a: 'No. Every number is processed with client-side JavaScript — your rise, run, and headroom figures stay inside the browser tab and are never sent, stored, or logged anywhere.',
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
  name: 'Stair Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/stair-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/stair-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/stair-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <StairCalculatorClient faqs={FAQS} />
    </>
  );
}
