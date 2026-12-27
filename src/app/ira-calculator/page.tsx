import type { Metadata } from 'next';
import IraCalculatorClient from './IraCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free IRA Calculator — Tax-Deferred vs Taxable Growth';
const SEO_DESC = 'Project IRA growth with monthly contributions and see the tax-deferred advantage versus a taxable account with tax drag.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the tax-deferred advantage computed?',
    a: 'Both scenarios contribute the same amounts at the same monthly-compounded return. The IRA compounds at the full return. The taxable account compounds at the return minus an annual tax drag on gains (default 1%) — the value bleed from taxes on dividends and realized gains each year. The ending-balance difference is the tax-deferred advantage: $400/mo at 7% for 25 years beats the 6%-net taxable version by about $53,000.',
  },
  {
    q: 'Why 1% tax drag — is that realistic?',
    a: 'It depends on the assets and turnover. Broad index ETFs held in a taxable account often drag around 0.5-1.0% (dividends taxed annually plus small capital-gains distributions); high-turnover active funds can drag 1.5-2%+; municipal bonds drag close to zero for high-bracket investors. Set the input to match what you actually hold — the advantage scales roughly linearly with the drag.',
  },
  {
    q: 'Does the calculator see or store my contribution amounts?',
    a: 'No. Everything runs locally in your browser — the projection is plain client-side JavaScript with no network calls, no uploads, and no persistence between visits. Nothing about your savings plan is logged anywhere.',
  },
  {
    q: 'What are the limits of this model?',
    a: 'It assumes constant returns and constant tax drag, no state income tax, and no capital-gains tax on final liquidation of the taxable account (a step-up in basis or long-term rate could narrow the gap further). It also does not distinguish Roth from traditional IRAs — both shield growth identically here — and ignores early-withdrawal rules.',
  },
  {
    q: 'What is the practical use case?',
    a: 'Deciding where the next dollar of savings goes once IRA space runs out. The 2025 IRA limit is $7,000 ($8,000 at 50+); beyond that, this shows how much a taxable brokerage gives up to annual taxation — which is why maxing tax-advantaged space first, or using an HSA or 401(k) overflow, usually wins.',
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
  name: 'IRA Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/ira-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/ira-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/ira-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <IraCalculatorClient faqs={FAQS} />
    </>
  );
}
