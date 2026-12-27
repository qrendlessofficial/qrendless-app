import type { Metadata } from 'next';
import PValueCalculatorClient from './PValueCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free P-Value Calculator — Z, t & Chi-Square, with Chart';
const SEO_DESC = 'Turn a z, t, or chi-square statistic into an exact p-value with shaded-tail distribution charts, a 0.10/0.05/0.01 significance verdict, and on-device math.';

// 5 FAQs — REAL, specific to p-values, tails, degrees of freedom, and this
// tool's math. Same array feeds the visible shell AND the FAQPage JSON-LD
// below (single source, no drift).
const FAQS = [
  {
    q: 'What does a p-value actually tell me?',
    a: 'It is the probability of drawing a statistic at least this extreme from data that obey the null hypothesis. A p of 0.03 says results this unusual would surface in roughly 3% of samples if H₀ were true — it says nothing about the chance that H₀ itself is correct, which is the most common misreading.',
  },
  {
    q: 'How do I choose between a two-tailed and a one-tailed test?',
    a: 'Decide before you look at the data. Use two-tailed when your alternative is "different in either direction"; use right- or left-tailed only when the alternative specifies a direction in advance. Moving to one tail concentrates the entire rejection region on one side, so the same statistic yields a smaller p — which is why switching tails after seeing results inflates false positives.',
  },
  {
    q: 'Why do degrees of freedom change the p-value?',
    a: 'Degrees of freedom set the shape of the t and chi-square curves. Fewer degrees of freedom means heavier tails, so an extreme-looking statistic is less surprising there. The same t = 2.0 gives p ≈ 0.073 at 10 degrees of freedom but p ≈ 0.048 at 100 — estimating df wrong quietly moves your significance threshold.',
  },
  {
    q: 'Why is the chi-square p-value always right-tailed?',
    a: 'A chi-square statistic totals squared gaps between observed and expected counts, so it can never fall below zero and evidence against the null only piles up at the high end. Small values simply mean the observations matched expectations unusually well — no reason to reject — so only the upper tail is ever shaded.',
  },
  {
    q: 'Does anything I enter get sent anywhere?',
    a: 'No. The curve, the tail area, and the verdict are all computed inside your browser with built-in JavaScript special functions — no upload, no account, no stored history. The page keeps working with the network disconnected once it has loaded.',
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
  name: 'P-Value Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/p-value-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/p-value-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/p-value-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <PValueCalculatorClient faqs={FAQS} />
    </>
  );
}
