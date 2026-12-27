import type { Metadata } from 'next';
import FutureValueClient from './FutureValueClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Future Value Calculator Online — Lump Sum + Contributions';
const SEO_DESC =
  'Project the future value of a starting balance plus periodic contributions under monthly, quarterly, annual, or daily compounding, with a yearly table.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What formulas does this calculator use?',
    a: 'Two standard compound-growth formulas combined: FV(lump) = PV × (1 + i)^n for the starting balance, and FV(contributions) = PMT × ((1 + i)^n − 1) / i for the payment stream, where i is the periodic rate (annual ÷ periods per year) and n = years × periods per year. Payments land at the end of each period (ordinary annuity).',
  },
  {
    q: 'Does changing the compounding frequency really matter?',
    a: 'Yes, but less than people expect at typical rates. $10,000 at 7% for 10 years grows to about $19,672 compounded annually, $20,097 monthly, and $20,136 daily — monthly already captures most of the benefit. Frequency matters more when contributions are involved, because each payment starts earning sooner with more frequent periods.',
  },
  {
    q: 'Is anything I type sent to a server?',
    a: 'No. The compounding math runs entirely in your browser with local JavaScript — your balance, payment, and rate never leave the device, and no history is stored anywhere.',
  },
  {
    q: 'Why is my projected value higher than what my account actually earns?',
    a: 'The projection is gross: it does not subtract fund fees, taxes on gains, or inflation, and it assumes your rate holds steady for every period — real markets do not. Treat the result as a ceiling, then layer in fees and taxes separately (the Investment Calculator on this site handles fee and inflation drag).',
  },
  {
    q: 'When is this the right tool to use?',
    a: 'Setting a savings target — e.g. checking that $10,000 now plus $200/month at 7% reaches about $54,700 in 10 years, or working backwards from a goal to the contribution needed. Also handy for comparing monthly vs quarterly contribution plans on the same account.',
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
  name: 'Future Value Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/future-value-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/future-value-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/future-value-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <FutureValueClient faqs={FAQS} />
    </>
  );
}
