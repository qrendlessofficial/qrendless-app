import type { Metadata } from 'next';
import ZScoreClient from './ZScoreClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Z-score Calculator — Free Standard Score & Probability Tool';
const SEO_DESC = 'Converts any raw score to a z-score from the mean and standard deviation, then shows the probability below, above, and within the score. Free.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is the probability computed from the z-score?', a: 'Φ(z) — the probability that a standard normal value falls below z — is computed as ½(1 + erf(z/√2)). The error function uses the Abramowitz–Stegun 7.1.26 rational approximation (coefficients 0.254829592, −0.284496736, 1.421413741, −1.453152027, 1.061405429), whose absolute error stays below 1.5 × 10^-7, so results match printed normal tables to at least 4 decimal places.' },
  { q: 'What does a negative z-score mean?', a: 'A negative z means the raw score sits below the mean. Symmetry handles it automatically: Φ(−z) = 1 − Φ(z), so a z of −1.0 has the same 15.87% above-probability that +1.0 has below it. The P(−z < X < z) band is unchanged by the sign.' },
  { q: 'Where do my numbers go when I type them?', a: 'Nowhere. The z-score and every probability are computed on your device inside the browser tab — nothing is transmitted, stored, or shared, and no account is needed.' },
  { q: 'When is a z-score meaningful?', a: 'Only when the data is roughly normally distributed. For test scores, measurements, and process outputs that follow a bell curve, |z| > 2 is unusual (under 2.3% of the distribution on one side) and |z| > 3 is rare (under 0.14%). For skewed data such as incomes, z-scores overstate how extreme tail values are.' },
  { q: 'Can I compare scores from different tests?', a: 'Yes — that is the classic use. An 85 on an exam with mean 75 and σ 10 (z = 1.0) is exactly as far above average as a 560 on a test with mean 510 and σ 50 (z = 1.0), even though the raw scores differ by hundreds of points.' },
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
  name: 'Z-score Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/z-score-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/z-score-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/z-score-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <ZScoreClient faqs={FAQS} />
    </>
  );
}
