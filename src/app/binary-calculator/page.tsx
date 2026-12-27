import type { Metadata } from 'next';
import BinaryCalculatorClient from './BinaryCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Binary Calculator Online — Base-2 Arithmetic';
const SEO_DESC = 'Add, subtract, multiply, and divide binary numbers — results in binary, decimal, and hex, with bit-width notes and a live column-addition walkthrough.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How does addition with carries work in base 2?',
    a: 'Exactly like decimal addition, but a column overflows at 2 instead of 10: 1 + 1 = 10 (write 0, carry 1) and 1 + 1 + 1 = 11 (write 1, carry 1). The panel on the right replays the column method on your live operands with carries highlighted — for example 1010 + 1011 = 10101.',
  },
  {
    q: 'How are negative results shown?',
    a: 'Subtraction can go below zero; the calculator displays sign-magnitude (a minus sign with the magnitude in binary, e.g. −101), not two\'s complement. Two\'s complement depends on a chosen word size (8/16/32 bits), which this tool deliberately leaves out so results stay exact at any length.',
  },
  {
    q: 'Do my numbers leave the browser?',
    a: 'Never. Parsing and arithmetic run as local BigInt operations on your device — there are no network requests, no storage, and no tracking on this page.',
  },
  {
    q: 'How does division work?',
    a: 'Integer division that truncates toward zero, with the remainder shown separately — e.g. 1010 ÷ 11 gives quotient 11 with remainder 1 (10 ÷ 3 = 3 remainder 1 in decimal). A verification line, quotient × divisor + remainder = dividend, confirms the split. Fractional binary (binary points) is not supported.',
  },
  {
    q: 'What are practical uses for a binary calculator?',
    a: 'Checking computer-science homework, verifying subnet mask arithmetic, exploring bit lengths before choosing register widths, and quickly translating values between binary, decimal, and hexadecimal while debugging embedded or networking code.',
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
  name: 'Binary Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/binary-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/binary-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/binary-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <BinaryCalculatorClient faqs={FAQS} />
    </>
  );
}
