import type { Metadata } from 'next';
import K401CalculatorClient from './401KCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free 401K Calculator Online — Balance, Match + Growth';
const SEO_DESC = 'Project your 401(k) balance at retirement from salary, contributions, employer match, raises, and compound growth — year by year.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the projected 401(k) balance calculated?',
    a: 'The calculator runs a year-by-year loop: each year your salary grows by the raise percentage, you contribute your chosen percent of that salary, your employer adds min(your %, match limit %) × salary × match %, and the whole balance grows by the annual return. Contributions are added at the end of each year, so the ending balance equals your current balance compounded plus every contribution compounded for the years it stays invested.',
  },
  {
    q: 'How does the employer match math work?',
    a: 'Match = min(your contribution %, the match limit %) × salary × match %. With a 50% match capped at 6% of salary, contributing 10% means the employer matches 50% of the first 6% — an extra 3% of salary every year. Contributing at least up to the match limit is what captures the full free-money amount; anything above it earns no extra match.',
  },
  {
    q: 'Is my salary and balance data sent anywhere?',
    a: 'No. The entire projection runs locally in your browser as plain JavaScript — your numbers are never uploaded, logged, or shared with any server. There is no signup, no account, and no tracking; close the tab and the inputs are gone.',
  },
  {
    q: 'Does the projection include taxes, fees, or inflation?',
    a: 'No — the result is a nominal, pre-tax account balance. It excludes fund expense ratios and admin fees, vesting schedules, and inflation, so future purchasing power will be lower than the headline number. A common trick: lower the return rate by your expected fee drag (about 0.5–1%) to stress-test a more conservative outcome.',
  },
  {
    q: 'When is this calculator most useful?',
    a: 'For fast scenario comparisons: what raising your contribution from 6% to 10% changes, how much the employer match compounds to over a career, or what five extra working years adds to the ending balance. Use it for planning conversations — your plan administrator\'s official projection remains the authoritative figure.',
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
  name: '401K Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/401k-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/401k-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/401k-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <K401CalculatorClient faqs={FAQS} />
    </>
  );
}
