import type { Metadata } from 'next';
import LcmCalculatorClient from './LcmCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Least Common Multiple Online — Steps, Prime Factors';
const SEO_DESC = 'Find the least common multiple of 2–4 numbers with pairwise Euclid steps and prime factorizations — exact, free, and private in your browser.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is the LCM of several numbers computed?', a: 'Pairwise, using lcm(a, b) = a×b ÷ gcd(a, b) with Euclid\u2019s algorithm for the gcd. For more than two numbers the result folds left: lcm(12, 18, 30) = lcm(lcm(12, 18), 30) = lcm(36, 30) = 180. Every fold and every Euclid division is shown in the steps card.' },
  { q: 'Why is the LCM of 12, 18 and 30 equal to 180?', a: 'The LCM must contain every prime factor at its highest power: 12 = 2²×3, 18 = 2×3², 30 = 2×3×5, so the LCM needs 2², 3² and 5 → 4×9×5 = 180. Any smaller number fails divisibility by at least one input, and 360 is a common multiple but not the least one.' },
  { q: 'Does anything I type leave my device?', a: 'No. The factorization and Euclid steps run on your device with plain JavaScript. Nothing is uploaded or stored, there is no signup, and the tool runs entirely on your device once loaded.' },
  { q: 'What are the input limits?', a: 'Each input must be a positive integer up to 1,000,000,000. The fold chain is computed with BigInt, so the LCM itself stays exact even when it grows past 2^53 — the point where ordinary JavaScript numbers silently lose precision.' },
  { q: 'What is the LCM used for?', a: 'Adding or comparing fractions with unlike denominators (12, 18 and 30 share LCD 180), synchronizing events that repeat on different cycles, and gear or planetary alignment problems in physics and engineering.' },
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
  name: 'Least Common Multiple Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/lcm-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/lcm-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/lcm-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <LcmCalculatorClient faqs={FAQS} />
    </>
  );
}
