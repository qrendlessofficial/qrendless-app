import type { Metadata } from 'next';
import RomanNumeralConverterClient from './RomanNumeralConverterClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Roman Numeral Converter — 1 to 3999, Both Ways';
const SEO_DESC = 'Convert numbers to Roman numerals and Roman numerals back to numbers for 1–3999, with strict validation and an I V X L C D M reference table.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How does number-to-Roman conversion work?', a: 'A greedy algorithm walks down a value table — 1000 M, 900 CM, 500 D, 400 CD, 100 C, 90 XC, 50 L, 40 XL, 10 X, 9 IX, 5 V, 4 IV, 1 I — subtracting the largest value that still fits until nothing remains. For 1987 that gives M (1000), CM (900), LXXX (80), VII (7): MCMLXXXVII. The subtractive pairs (CM, XC, IX…) are what keep the string short.' },
  { q: 'Why does the converter stop at 3999?', a: 'Standard Roman notation has no symbol above M, so numbers from 4000 on need the vinculum (an overbar multiplying a group by 1000) or the apostrophus, neither of which is a single clean character set. MMMCMXCIX is the longest fully standard numeral, covering every year and chapter number you will realistically convert.' },
  { q: 'What happens if I type an invalid Roman numeral?', a: 'The parser validates against the strict modern pattern — at most three Ms, then optional hundreds, tens and ones including their subtractive pairs (so IIII, IC, VX and MCMMMM all fail). Invalid strings get a red error instead of a guessed number; valid strings are summed left to right, subtracting whenever a smaller symbol precedes a larger one.' },
  { q: 'Does anything I type get uploaded or saved?', a: 'No. Both conversion directions run entirely in your browser with plain JavaScript — numbers, years and numerals never leave the page and are not stored anywhere.' },
  { q: 'Where do people actually use Roman numerals?', a: 'Decoding clock faces and building cornerstones, monarchs and popes (Elizabeth II), film copyright years and Super Bowl editions, chapter and outline numbering, and checking a tattoo or anniversary design before it is permanent — one mistyped X changes 1987 into 1985.' },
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
  name: 'Roman Numeral Converter',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/roman-numeral-converter/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/roman-numeral-converter/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/roman-numeral-converter/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RomanNumeralConverterClient faqs={FAQS} />
    </>
  );
}
