import type { Metadata } from 'next';
import ConfidenceIntervalClient from './ConfidenceIntervalClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Confidence Interval Calculator — Free z & t Interval Solver';
const SEO_DESC = 'Builds a confidence interval for a mean or proportion with z or t critical values, margin of error, and an optional Wilson score interval. Free.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How are the critical values chosen?', a: 'Mean mode uses the z quantiles 1.6449 (90%), 1.9600 (95%), and 2.5758 (99%), or exact Student-t table values for df = n − 1 when you switch to t. For degrees of freedom beyond the embedded table (over 30, except 40/60/120), the t value is estimated with the Wilson–Hilferty normal-power expansion (Abramowitz–Stegun 26.7.5): t ≈ z + (z³+z)/4ν + (5z⁵+16z³+3z)/96ν² + (3z⁷+19z⁵+17z³−15z)/384ν³, which stays within about 0.05% of the true t quantile for df ≥ 31.' },
  { q: 'Should I use z or t?', a: 'Use t when the spread comes from the sample itself — you computed s from the data and the population σ is unknown; that is the usual real-world case. Use z when σ is known from history or a process spec. The gap shrinks fast: t at df 40 is 2.021 vs z 1.960, and by df 120 it is 1.980 — nearly identical.' },
  { q: 'Why does the proportion interval sometimes need Wilson?', a: 'The plain Wald interval p̂ ± z√(p̂(1−p̂)/n) can leak below 0% or above 100% when n is small or p̂ is near 0 or 1 (e.g. 3 successes in 20 trials). The Wilson score interval stays inside [0, 1] and has noticeably better coverage for small samples — switch it on whenever n·p̂ or n·(1−p̂) is under about 10.' },
  { q: 'Does anything leave my browser?', a: 'No. The interval, margin of error, and critical values are all computed locally with plain JavaScript — your data points, proportions, and sample sizes are never uploaded or stored anywhere.' },
  { q: 'What does a 95% confidence interval actually mean?', a: 'If you repeated the sampling many times, about 95% of the intervals built this way would capture the true population value. It is a statement about the method, not a 95% probability that this one interval contains the target — and it says nothing about bias in how the sample was collected.' },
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
  name: 'Confidence Interval Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/confidence-interval-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/confidence-interval-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/confidence-interval-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <ConfidenceIntervalClient faqs={FAQS} />
    </>
  );
}
