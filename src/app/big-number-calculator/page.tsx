import type { Metadata } from 'next';
import BigNumberCalculatorClient from './BigNumberCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Big Number Calculator Online — Exact BigInt Arithmetic';
const SEO_DESC = 'Add, subtract, multiply, or divide integers of hundreds of digits with exact BigInt arithmetic — thousands grouping, quotient and remainder included.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How does this avoid JavaScript precision loss?', a: 'Ordinary JS numbers are 64-bit floats and go wrong past 2^53 − 1 = 9,007,199,254,740,991. This calculator uses BigInt, which stores integers exactly at arbitrary length — a 2,000-digit operand is as exact as a 2-digit one.' },
  { q: 'How does division work with integers?', a: '÷ returns the integer quotient (truncated toward zero, like most programming languages) plus the exact remainder: 7 ÷ 2 → quotient 3, remainder 1, and −7 ÷ 2 → quotient −3, remainder −1. The remainder always takes the dividend\u2019s sign, and B × quotient + remainder = A always holds.' },
  { q: 'Are my inputs uploaded anywhere?', a: 'No — the BigInt arithmetic runs inside your browser tab. Nothing is transmitted, stored, or shared, so you can safely paste long IDs or keys without them leaving your device.' },
  { q: 'What are the size limits?', a: 'Each operand is capped at 2,000 digits — a multiplication result can reach about 4,000 digits and still computes instantly. Only digits are accepted, with an optional single leading minus sign; anything else is rejected before the math runs.' },
  { q: 'What are practical uses for huge-integer math?', a: 'Verifying checksums and long ID numbers, cryptography-style large integers, competitive programming answers, and checking where a pocket calculator silently switches to scientific notation and drops digits.' },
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
  name: 'Big Number Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/big-number-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/big-number-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/big-number-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <BigNumberCalculatorClient faqs={FAQS} />
    </>
  );
}
