import type { Metadata } from 'next';
import BtuCalculatorClient from './BtuCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free BTU Calculator — Right-Size Your AC Unit';
const SEO_DESC =
  'Estimates air-conditioner BTU from room size, ceiling height, insulation, sun, climate, and occupants, then rounds up to a standard unit size.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What exactly is a BTU?',
    a: 'BTU stands for British Thermal Unit — the energy needed to raise one pound of water by one degree Fahrenheit. Air conditioners are rated in BTU per hour of heat they can remove. An undersized unit runs forever without cooling; an oversized one short-cycles and leaves the room clammy, so sizing matters in both directions.',
  },
  {
    q: 'Why does the calculator start from 20 BTU per square foot?',
    a: 'The 20 BTU/sqft figure is the widely used rule of thumb for a typical room with an 8-foot ceiling in a temperate climate. The calculator treats it as the base load and then applies real corrections — ceiling height, insulation, sun exposure, climate, and occupants — instead of pretending one number fits every room.',
  },
  {
    q: 'How does ceiling height change the result?',
    a: 'The multiplier is height ÷ 8 because the base rule assumes an 8-foot ceiling. A 10-foot ceiling applies ×1.25 — 25% more air volume to cool. A 7-foot ceiling applies ×0.875. The effect is linear, so a loft or converted attic with 12-foot ceilings needs roughly one and a half times the base load.',
  },
  {
    q: 'What if my required BTU is above 24,000?',
    a: 'Standard window and portable units top out near 24,000–25,000 BTU. Above that, the recommendation card says so and the practical answer is two units or a ductless mini-split sized for the load. Splitting coverage also cools more evenly than one brute-force unit.',
  },
  {
    q: 'Does the tool transmit my room dimensions?',
    a: 'No. Every multiplication happens locally in your browser — room sizes, insulation choices, and results never leave the page. There is no account, no upload, and no tracking of any kind.',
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
  name: 'BTU Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/btu-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/btu-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/btu-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <BtuCalculatorClient faqs={FAQS} />
    </>
  );
}
