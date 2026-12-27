import type { Metadata } from 'next';
import RothIraCalculatorClient from './RothIraCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Roth IRA Calculator — Roth vs Traditional Net';
const SEO_DESC = 'Project Roth IRA growth and compare the after-tax net against a traditional account at current vs retirement tax rates.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How are the Roth and traditional balances computed?',
    a: 'Both start from the same future value: FV = initial grown at the monthly-compounded return, plus every monthly contribution grown the same way (the standard ordinary-annuity future value). The Roth nets exactly FV because qualified withdrawals are tax-free. The traditional nets FV × (1 − retirement tax rate), since every dollar withdrawn is taxed as ordinary income.',
  },
  {
    q: 'Doesn\'t the traditional IRA get a tax deduction now?',
    a: 'Often, yes — traditional contributions are deductible now if you meet income limits (and if covered by a workplace plan, the deduction phases out at higher incomes). This comparison does not invest that tax saving, which is the fair way to compare when you spend the refund. If you would reinvest the deduction, the traditional side can close the gap or win at lower retirement rates. The classic rule: expect a higher tax rate later, choose Roth; expect a lower one, traditional is competitive.',
  },
  {
    q: 'What happens to the numbers I enter on this page?',
    a: 'Nothing leaves your device. The projection is plain client-side JavaScript — no uploads, no server calls, no stored history, no cookies tied to your inputs. You can disconnect from the internet after loading and it keeps working; closing the tab discards everything.',
  },
  {
    q: 'What does this comparison leave out?',
    a: 'Roth income limits and phase-outs, the 5-year aging rule and age-59½ requirements for tax-free qualified withdrawals, early-withdrawal penalties on earnings, required minimum distributions (traditional only, from age 73), and state taxes. It also assumes your contribution and return continue unchanged every year — real returns vary.',
  },
  {
    q: 'When is the Roth vs traditional choice most impactful?',
    a: 'Early in a career, when your current bracket is low (10-12%) and retirement income may be higher — the Roth locks in today\'s low rate on decades of growth. Near retirement with a high current bracket and a lean planned retirement budget, traditional can win. At equal rates the Roth\'s tax-free growth usually comes out ahead, as the default 22% vs 22% scenario shows.',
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
  name: 'Roth IRA Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/roth-ira-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/roth-ira-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/roth-ira-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RothIraCalculatorClient faqs={FAQS} />
    </>
  );
}
