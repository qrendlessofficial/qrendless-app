import type { Metadata } from 'next';
import IrrCalculatorClient from './IrrCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free IRR Calculator Online — Internal Rate of Return of Cashflows';
const SEO_DESC =
  'Find the internal rate of return of an initial investment plus yearly cash inflows, cross-check NPV at your hurdle rate, and judge profitability.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is IRR calculated here?',
    a: 'IRR is the discount rate that sets the net present value of your cashflow series to zero: −Investment + CF₁/(1+r)¹ + … + CFₙ/(1+r)ⁿ = 0. There is no closed form, so the solver runs Newton-Raphson with a bisection fallback over annual rates from −99.99% up to 1,000%. Because you enter yearly flows, the result is an effective annual IRR with no conversion needed.',
  },
  {
    q: 'Why does the calculator say "no IRR" for some projects?',
    a: 'IRR only exists when the cashflows change sign — money out, then money back in. If every year shows a loss, or the inflows are all zero, NPV never crosses zero at any rate and the metric is undefined. If the inflows are positive but small, the solver surfaces a deeply negative IRR instead — also a genuine "this project never pays back" signal, not a bug.',
  },
  {
    q: 'Is my financial data sent anywhere?',
    a: 'No. Every calculation happens locally in your browser with plain JavaScript — your investment size and cashflow figures never touch a server, cookie, or analytics tool.',
  },
  {
    q: 'What is the difference between IRR and the NPV cross-check?',
    a: 'NPV at your hurdle rate converts future inflows into today\u2019s dollars using a rate you choose; IRR finds the rate where NPV is exactly zero. If IRR exceeds the hurdle rate, NPV is positive and the project clears the bar — the two panels in this tool should always agree, which makes them a useful self-check.',
  },
  {
    q: 'When is IRR the wrong metric?',
    a: 'IRR assumes interim cash can be reinvested at the IRR itself, which flatters projects with large early inflows. It also says nothing about scale — a $1,000 project with a 40% IRR can add less value than a $1M project with a 12% IRR. Compare the NPV panel too, and prefer it when sizes differ materially.',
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
  name: 'IRR Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/irr-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/irr-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/irr-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <IrrCalculatorClient faqs={FAQS} />
    </>
  );
}
