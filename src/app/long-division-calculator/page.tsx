import type { Metadata } from 'next';
import LongDivisionCalculatorClient from './LongDivisionCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Long Division Calculator — Step-by-Step Work Shown';
const SEO_DESC = 'Step-by-step long division with quotient and remainder, or a decimal quotient with repeating cycles marked. 100% in your browser.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What do the quotient and remainder tell me?',
    a: 'The quotient counts how many whole times the divisor fits inside the dividend; the remainder is whatever is left over. The three numbers are locked together by dividend = divisor × quotient + remainder. Take 2746 ÷ 17: the quotient is 161, the remainder is 9, and 17 × 161 + 9 = 2746 checks out. The remainder is always smaller than the divisor — if it were not, the divisor would still fit at least one more time.',
  },
  {
    q: 'How are negative numbers handled?',
    a: 'The quotient is truncated toward zero, the convention used by most handheld calculators and programming languages, and the remainder then carries the sign of the dividend. So −2746 ÷ 17 gives quotient −161 and remainder −9, since 17 × (−161) + (−9) = −2746. Books that round the quotient down instead would report −162 with remainder 13; both satisfy the identity, so the tool states openly which convention it applies.',
  },
  {
    q: 'Why does 1 ÷ 3 come out as 0.3333…?',
    a: 'Long division never ends on its own — it ends when a remainder hits 0 or repeats. For 1 ÷ 3 the first decimal step brings down a zero to make 10, and 10 ÷ 3 leaves remainder 1: exactly the remainder the step started with. Because the state is identical, the digit 3 must keep returning forever, which is what the bar over the 3 records. The calculator watches remainders for exactly this repetition and marks the repeating block for you.',
  },
  {
    q: 'What does the arrow in the work panel mean?',
    a: 'It marks a bring-down — the step where the next digit of the dividend is appended to the running remainder to form the next partial dividend. In 2746 ÷ 17 the first subtraction leaves 10, the arrow drops the 4 into place, and the working number becomes 104. Each arrow sits directly above the digit it dropped, and the row underneath shows the partial dividend that the next division step consumes.',
  },
  {
    q: 'Do my numbers get sent anywhere?',
    a: 'No. Every stage — digit comparison, subtraction, bring-down, and repeating-cycle detection — runs as exact big-integer arithmetic inside the browser tab. Nothing is uploaded, nothing is stored, and there is no history to clear; close the tab and the work disappears.',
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
  name: 'Long Division Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/long-division-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/long-division-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/long-division-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <LongDivisionCalculatorClient faqs={FAQS} />
    </>
  );
}
