import type { Metadata } from 'next';
import RoundingCalculatorClient from './RoundingCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Rounding Calculator Online — All 4 Modes + Sig Figs';
const SEO_DESC = 'Round any number to tenths, hundredths, thousandths, ones, tens, hundreds, or 1-9 significant figures — nearest, up, down, or banker\u2019s rounding.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'What is the difference between the four modes?', a: 'Nearest picks the closest value, with ties moved away from zero (2.5 → 3, −2.5 → −3). Round Up is the mathematical ceiling (toward +∞) and Round Down the floor (toward −∞), so −3.2 rounds up to −3 but down to −4. Half Even is banker\u2019s rounding: exact ties go to the even digit, so 2.5 → 2 but 3.5 → 4.' },
  { q: 'Why do some hand-roundings like 2.675 → 2.68 fail in software?', a: 'Binary floats cannot store 2.675 exactly — it becomes 2.67499999…, and a naive ×100 → round → ÷100 can land on 2.67. This calculator scales with an epsilon guard sized to the value, which absorbs that drift and returns the mathematically expected 2.68.' },
  { q: 'Is anything about my numbers sent over the network?', a: 'No — all rounding happens in your browser with plain JavaScript. Nothing is transmitted, logged, or persisted anywhere, and the tool runs entirely on your device once loaded.' },
  { q: 'What does significant-figure mode do differently?', a: 'It rounds to N meaningful digits rather than a fixed place: 123,456 to 2 s.f. becomes 120,000 and 3.14159 becomes 3.1. Sig-fig rounding always goes to the nearest value — the up/down modes apply only to the fixed-place options.' },
  { q: 'Where is precise rounding actually needed?', a: 'Money calculations to cents, lab measurements reported to a fixed precision, exam answers that demand 2 decimal places or 3 significant figures, and dashboards where banker\u2019s rounding avoids a systematic upward bias.' },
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
  name: 'Rounding Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/rounding-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/rounding-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/rounding-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RoundingCalculatorClient faqs={FAQS} />
    </>
  );
}
