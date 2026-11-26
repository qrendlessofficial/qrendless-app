import type { Metadata } from 'next';
import ResistorCalculatorClient from './ResistorCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Resistor Color Code Calculator — 4/5/6 Bands';
const SEO_DESC = 'Decode 4, 5 and 6-band resistor color codes into resistance in ohms, kilohms or megohms, with tolerance range, multiplier and temperature coefficient.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How do I read a resistor color code?', a: 'Hold the resistor so the tolerance band (usually gold or silver) is on the right, then read left to right. A 4-band resistor uses two digit bands, a multiplier band and a tolerance band: 47 × 100 = 4,700 ohms (4.7 kOhm) for yellow-violet-red-gold. A 5-band resistor adds a third digit for precision parts, and a 6-band resistor appends a temperature-coefficient band in ppm/K.' },
  { q: 'Why are gold and silver used as multiplier bands?', a: 'Gold and silver are fractional multipliers — gold means ×0.1 and silver means ×0.01 — so the code can describe resistors below 1 ohm, which is common on current-sense shunts. They also double as tolerance bands: gold is ±5% and silver is ±10%.' },
  { q: 'Does this resistor calculator send my data anywhere?', a: 'No. All decoding runs locally in your browser with plain JavaScript — nothing is uploaded, no account is needed, and no colors you pick are ever stored or transmitted.' },
  { q: 'Which end of the resistor do I start reading from?', a: 'Read from the end where the bands are clustered closest together; the tolerance band sits at the far right, often slightly separated. If both ends look symmetric, the band nearest a lead is band 1 — you can also decode both directions and keep the reading that matches a standard E-series value.' },
  { q: 'When would I ever need a 6-band resistor?', a: 'Precision and high-stability circuits — instrumentation, audio paths, automotive sensors — use 5-band resistors for tighter tolerance and a 6th band to guarantee how much the value drifts with heat: brown means ±100 ppm/K, red ±50 ppm/K, orange ±15 ppm/K and yellow ±25 ppm/K.' },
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
  name: 'Resistor Color Code Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/resistor-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/resistor-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/resistor-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <ResistorCalculatorClient faqs={FAQS} />
    </>
  );
}
