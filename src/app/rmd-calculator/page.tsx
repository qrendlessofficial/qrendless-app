import type { Metadata } from 'next';
import RmdCalculatorClient from './RmdCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free RMD Calculator — Required Minimum Distributions';
const SEO_DESC = 'Compute required minimum distributions from the IRS Uniform Lifetime Table: divisor, annual and monthly RMD for ages 72-90.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the RMD amount calculated?',
    a: 'RMD = your account balance as of December 31 of the prior year ÷ the IRS Uniform Lifetime Table divisor for your age on December 31 of this year. At 75 the divisor is 24.6, so a $500,000 IRA requires $500,000 ÷ 24.6 = $20,325.20 for the year — about $1,693.77 per month if spread evenly. The required percentage climbs every year as the divisor shrinks.',
  },
  {
    q: 'Can the first RMD be delayed?',
    a: 'Yes — your very first RMD may be postponed to April 1 of the year after you reach RMD age (73 under SECURE 2.0, rising to 75 in 2033). The catch: delaying means you take two RMDs in that following year, which can push you into a higher bracket or trigger more Medicare surcharges. Every subsequent RMD is due by December 31. A missed or short withdrawal carries a 25% excise tax, reduced to 10% if corrected within the correction window.',
  },
  {
    q: 'Is anything about my account balance sent to a server?',
    a: 'No. The Uniform Lifetime Table and the division math are compiled right into the page, so every calculation happens in your browser with plain JavaScript — no uploads, no logs, no cookies, no network requests. Everything runs locally in your browser once loaded.',
  },
  {
    q: 'Who should use the Uniform Lifetime Table — and who shouldn\'t?',
    a: 'It applies to unmarried owners and anyone whose sole beneficiary is not a spouse more than 10 years younger. A spouse more than 10 years younger must use the Joint Life and Last Survivor Expectancy Table instead, which lowers the RMD. Roth IRAs have no lifetime RMDs at all, and a still-working exception can defer RMDs in your current employer\'s 401(k) until retirement.',
  },
  {
    q: 'What is the most practical way to use this calculator?',
    a: 'In December, enter your projected December 31 balance and your age to size the withdrawal you must take before December 31 — then decide between a lump take, four quarterly payments, or monthly payouts. Many owners also use it to plan qualified charitable distributions (QCDs), which count toward the RMD without adding taxable income.',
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
  name: 'RMD Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/rmd-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/rmd-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/rmd-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RmdCalculatorClient faqs={FAQS} />
    </>
  );
}
