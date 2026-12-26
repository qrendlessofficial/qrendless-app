import type { Metadata } from 'next';
import FactorCalculatorClient from './FactorCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Factor Calculator Online — Pairs and Prime Factorization';
const SEO_DESC = 'List every factor and factor pair of any integer up to one billion, with prime factorization, a prime check, and the trial-division steps shown.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How are the factors found?', a: 'By trial division up to √n: every divisor i found below the square root is paired with n÷i above it, so the full list assembles in √n steps — at most about 31,623 divisions for the 10^9 cap, which is instant in a browser.' },
  { q: 'How does the prime factorization relate to the factor count?', a: 'If n = p1^a1 × p2^a2 × …, the number of factors is (a1+1)(a2+1)… For 72 = 2³×3² that is (3+1)×(2+1) = 12 — exactly the count of chips the calculator lists, so the two views cross-check each other.' },
  { q: 'Does my number leave the browser?', a: 'No — factoring runs entirely on your device in plain JavaScript. Nothing is uploaded, stored, or shared, there is no rate limit, and everything runs locally in your browser.' },
  { q: 'What are the limits?', a: 'Whole numbers from 1 to 1,000,000,000. Anything non-integer or larger shows a clear invalid state rather than pretending to compute. Even the worst case — 1,344 factors for 735,134,400 — renders in a scrollable chip list.' },
  { q: 'When do I need a factor calculator?', a: 'Simplifying fractions, finding GCFs and LCMs by hand for homework, checking whether a number is prime, and exploring why hard-to-factor numbers underpin RSA-style cryptography.' },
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
  name: 'Factor Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/factor-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/factor-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/factor-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <FactorCalculatorClient faqs={FAQS} />
    </>
  );
}
