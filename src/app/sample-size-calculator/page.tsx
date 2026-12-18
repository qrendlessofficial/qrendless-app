import type { Metadata } from 'next';
import SampleSizeClient from './SampleSizeClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Sample Size Calculator — Free Margin-of-Error Planner';
const SEO_DESC = 'Finds the minimum sample size for a survey margin of error and confidence level, with an optional finite population correction. Free and instant.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is the required sample size computed?', a: 'For proportions the uncorrected size is n₀ = z²·p̂(1−p̂)/e², where e is the margin of error written as a decimal (±5% → 0.05). For means it is n = (z·σ/e)². Both are rounded up with Math.ceil, because you cannot survey 384.16 people — 385 it is.' },
  { q: 'Why is p̂ = 0.5 the default?', a: 'The product p̂(1−p̂) peaks at 0.25 when p̂ = 0.5, so 0.5 yields the largest — most conservative — required n. If the true proportion turns out closer to 0 or 1, your achieved margin of error will be smaller than planned, never larger. Use a prior estimate only when you have one.' },
  { q: 'When does the finite population correction matter?', a: 'Only when the population N is small relative to n₀. The corrected size n = n₀/(1 + (n₀−1)/N) shrinks the requirement noticeably once the sample would exceed roughly 5% of the population — for example 385 becomes 278 when N = 1,000 at ±5% and 95% confidence. For large or unknown populations, leave N blank.' },
  { q: 'Is my survey data uploaded anywhere?', a: 'No. Every figure is calculated on your device in plain JavaScript — population sizes, margins, and confidence levels never leave your browser, and nothing is saved between visits.' },
  { q: 'What assumptions does this sample size rest on?', a: 'A simple random sample with independent responses and a normally distributed estimate around the true value (excellent once n ≥ 30). Stratified or cluster designs need design-effect adjustments, and non-response means you should invite more people than n — a common rule is 20–40% extra to hit your target number of completes.' },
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
  name: 'Sample Size Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/sample-size-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/sample-size-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/sample-size-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <SampleSizeClient faqs={FAQS} />
    </>
  );
}
