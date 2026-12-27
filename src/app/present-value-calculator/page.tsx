import type { Metadata } from 'next';
import PresentValueClient from './PresentValueClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Present Value Calculator Online — Lump Sums & Streams';
const SEO_DESC =
  'Discount a future amount or a monthly payment stream to today\u2019s value using standard present value formulas with adjustable rates and periods.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'Which present value formulas does the calculator use?',
    a: 'For a single future amount: PV = FV / (1 + r)^n, compounded annually. For a payment stream: PV = PMT × (1 − (1 + i)^−n) / i, where i is the periodic rate (annual ÷ 12) and n is the number of monthly payments — the standard ordinary annuity, with payments at the end of each period.',
  },
  {
    q: 'Why is a dollar today worth more than a dollar later?',
    a: 'Because today\u2019s dollar can be invested at your chosen rate while it waits. At 6% a year, $1,000 arriving in 10 years is only worth about $558 today, since $558 invested at 6% for 10 years reproduces that $1,000. The discount rate you pick is your opportunity cost — the return your money could earn elsewhere at similar risk.',
  },
  {
    q: 'Is any of the data I type transmitted to a server?',
    a: 'No. The discounting runs as local JavaScript in your browser tab — amounts, rates, and periods never leave your device, and nothing is stored after you close the page.',
  },
  {
    q: 'What discount rate should I use?',
    a: 'Common anchors: a savings-account or T-bill rate for near-riskless cash, a mortgage or loan rate for borrowing decisions, and a required return of 8\u201310% for equity-style risk. Higher rates punish distant cashflows harder, so the rate choice often matters more than the cashflow itself — test a range rather than one number.',
  },
  {
    q: 'When would I discount a payment stream instead of a lump sum?',
    a: 'Whenever money arrives in installments: valuing a lease, a pension payout, a structured settlement, or lottery winnings paid over years — e.g. deciding whether $1,000/month for 5 years is really better than a $50,000 check today.',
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
  name: 'Present Value Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/present-value-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/present-value-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/present-value-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <PresentValueClient faqs={FAQS} />
    </>
  );
}
