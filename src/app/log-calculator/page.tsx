import type { Metadata } from 'next';
import LogCalculatorClient from './LogCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Log Calculator Online — Any Base, ln & log₂';
const SEO_DESC = 'Evaluate logarithms in any base — 10, e (natural log), 2, or custom — with domain guards and a change-of-base breakdown.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the logarithm computed?',
    a: 'A logarithm answers "what exponent turns the base into this number?" This tool evaluates ln(x) ÷ ln(base) — the change-of-base formula. Log base 10 of 100 is 2 because 10² = 100; the natural log of 100 is about 2.302585.',
  },
  {
    q: 'Why can\'t I take the log of zero or a negative number?',
    a: 'No real exponent turns a positive base into zero or a negative value — b^x stays positive for every real x when b > 0. That is why the log of 0 or a negative number is undefined here. (Complex logarithms exist, but they sit outside real-number math.)',
  },
  {
    q: 'Do my inputs stay private?',
    a: 'Yes — the calculation happens entirely in your browser, and your inputs vanish when the tab closes. Nothing is transmitted or logged.',
  },
  {
    q: 'Why is base 1 excluded — and what about bases between 0 and 1?',
    a: 'Base 1 is excluded because 1 to any power is 1: it can never produce your number, so the function would be meaningless. Bases between 0 and 1 are perfectly valid and simply flip the curve — log base 0.5 of 8 is −3, since 0.5⁻³ = 8.',
  },
  {
    q: 'Where do logarithms show up in real use?',
    a: 'pH and the Richter scale are log base 10, radioactive decay and continuous growth use the natural log, and algorithm complexity is measured in log base 2 — plus everyday homework checks whenever a formula says "take the log".',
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
  name: 'Log Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/log-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/log-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/log-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <LogCalculatorClient faqs={FAQS} />
    </>
  );
}
