import type { Metadata } from 'next';
import LoveCalculatorClient from './LoveCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Love Calculator — Fun Name Compatibility Test';
const SEO_DESC = 'Enter two names and get a deterministic 0-100 compatibility score with a fun verdict — same names always score the same, right in your browser.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the score calculated?',
    a: 'Both names are lowercased and stripped of spaces, their character codes are summed, and that number is pushed through 12 rounds of a linear congruential generator (x = x × 1103515245 + 12345 mod 2^32) before a modulo 101 maps it to 0-100. It is a fixed, transparent hash — nothing more.',
  },
  {
    q: 'Is this scientifically valid?',
    a: 'No — it is a deterministic party trick, not science. Real compatibility depends on communication, values and shared history, none of which can be extracted from two names. Treat the percentage as entertainment for parties, icebreakers and social posts.',
  },
  {
    q: 'Are the names stored or sent anywhere?',
    a: 'Never. The hash runs in your browser\'s memory the moment you press the button. Nothing is transmitted, nothing is logged, and nothing persists — reload the page and the tool has already forgotten you.',
  },
  {
    q: 'Why do we always get the same number?',
    a: 'Because the score is deterministic by design: identical inputs always produce an identical output, so a couple\'s "score" is stable and shareable. If you want a different number, change the input — add a middle name or a nickname and the hash lands somewhere new.',
  },
  {
    q: 'What is a good score?',
    a: '80 and above lands in the "Made for each other" tier — the party prize. 60-79 reads "Strong connection", 30-59 "There\'s potential", and below 30 is affectionately labelled "Just friends". All four tiers are jokes; nobody\'s relationship is graded here.',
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
  name: 'Love Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/love-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/love-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/love-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <LoveCalculatorClient faqs={FAQS} />
    </>
  );
}
