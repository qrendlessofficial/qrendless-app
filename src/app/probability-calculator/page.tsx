import type { Metadata } from 'next';
import ProbabilityCalculatorClient from './ProbabilityCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Probability Calculator Online — Odds & Events';
const SEO_DESC = 'Compute single-event probability with simplified odds and complement, or combine two independent events: AND, OR, exactly one, neither, and P(A|B).';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is single-event probability calculated?',
    a: 'The classical (equally likely outcomes) formula: P(E) = favorable ÷ total. Drawing one card from a standard 52-card deck gives P(heart) = 13/52, which simplifies to 1/4 = 25%. The calculator also reduces the fraction by GCD, converts to odds, and shows the complement P(not E) = 1 − P(E).',
  },
  {
    q: 'What is the difference between odds and probability?',
    a: 'Probability compares favorable to total outcomes (13/52 = 25%); odds compare favorable to unfavorable (13 : 39 = 1 : 3). Convert odds o to probability with o ÷ (1 + o): odds 1:3 → 1/4 = 25%. Same information, different scale.',
  },
  {
    q: 'Are my inputs sent anywhere?',
    a: 'No. Every probability, odd, and conditional is computed locally by JavaScript in your browser — no requests, no cookies tied to your inputs, nothing stored. Close the tab and it is gone.',
  },
  {
    q: 'When do the two-event results not apply?',
    a: 'The AND rule P(A∩B) = P(A)·P(B) holds only when A and B are independent. Drawing two aces without replacement is dependent — the second draw\'s probability changes after the first. For dependent events you need the actual joint probability. The conditional P(A|B) = P(A∩B)/P(B) is shown, and flagged as undefined when P(B) = 0.',
  },
  {
    q: 'What is this calculator useful for?',
    a: 'Card and dice game odds, quality-control sampling (defects per batch), genetics Punnett-square chances, risk stacking in project planning, and checking homework in an introductory statistics course.',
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
  name: 'Probability Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/probability-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/probability-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/probability-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <ProbabilityCalculatorClient faqs={FAQS} />
    </>
  );
}
