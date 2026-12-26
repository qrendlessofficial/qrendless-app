import type { Metadata } from 'next';
import MarginCalculatorClient from './MarginCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Margin Calculator Online — Margin, Markup & List Price';
const SEO_DESC = 'Solve gross profit, margin, and markup from any two of cost, revenue, or target margin — with a live cost-versus-profit split.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What is the difference between margin and markup?',
    a: 'Margin is profit divided by revenue; markup is profit divided by cost. A $40 profit on $100 of revenue is a 40% margin, but the same $40 sitting on a $60 cost is a 66.7% markup. Markup is always the bigger number for the same deal — mixing them up is the classic underpricing error.',
  },
  {
    q: 'How do I set a price from a target margin?',
    a: 'Divide cost by (1 − margin). A $60 cost at a 40% target margin needs revenue of 60 ÷ 0.6 = $100. The Cost + Margin mode does this for you. The common mistake — adding 40% to cost — produces $84, which is only a 28.6% margin, silently missing your target.',
  },
  {
    q: 'Does anything I type get sent to a server?',
    a: 'Never. The calculator runs entirely in your browser with no account, no server round-trip, and no saved history — your costs and prices stay on your device.',
  },
  {
    q: 'What counts as a good gross margin?',
    a: 'It varies enormously by industry — grocery retail often runs 20–30% while software can exceed 80%. Compare against your own cost structure and sector norms rather than a universal threshold; this tool computes the math, not the benchmark.',
  },
  {
    q: 'Which mode should I use when pricing a new product?',
    a: 'Start in Cost + Margin: enter what the product costs you and the margin you need, and the tool solves the list price. Then read the markup figure so you can translate the margin into the markup language your sales team or suppliers use on cost.',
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
  name: 'Margin Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/margin-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/margin-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/margin-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <MarginCalculatorClient faqs={FAQS} />
    </>
  );
}
