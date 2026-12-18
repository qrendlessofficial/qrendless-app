import type { Metadata } from 'next';
import PercentErrorCalculatorClient from './PercentErrorCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Percent Error Calculator Online — Observed vs True';
const SEO_DESC = 'Compute percent error from observed and true values, with absolute error, signed error, and lab-style accuracy interpretation.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What is the formula for percent error?',
    a: 'Percent error = |observed − true| ÷ |true| × 100. With an observed 6.8 against a true 7.0, the absolute error is 0.2 and the percent error is 0.2 ÷ 7 × 100 ≈ 2.857%. The absolute value keeps the figure positive regardless of which way the measurement missed.',
  },
  {
    q: 'What does the signed error tell me that the plain percent error does not?',
    a: 'The signed error keeps the direction: (observed − true) ÷ true × 100 gives −2.857% here, telling you the measurement ran low. Use the signed figure to diagnose bias (always reading hot or cold) and the unsigned figure for reporting accuracy.',
  },
  {
    q: 'Do my measurements get uploaded anywhere?',
    a: 'No — the comparison runs entirely in your browser and disappears when you close the tab. Nothing is transmitted, logged, or stored.',
  },
  {
    q: 'Are the accuracy bands official standards?',
    a: 'No — the labels here (<1% very accurate, <5% acceptable, <10% fair, ≥10% poor) are common classroom and lab conventions, not hard rules. Chemistry titrations often demand ≤2% while some physics measurements tolerate 10% — always defer to the tolerance stated in your protocol or QA spec.',
  },
  {
    q: 'Where is percent error actually used?',
    a: 'Students use it in lab reports — comparing a measured density to the handbook value, for example — and engineers use it to validate sensors against a calibrated reference. Anywhere a measurement needs grading against ground truth, percent error is the yardstick.',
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
  name: 'Percent Error Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/percent-error-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/percent-error-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/percent-error-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <PercentErrorCalculatorClient faqs={FAQS} />
    </>
  );
}
