import type { Metadata } from 'next';
import PermutationCombinationClient from './PermutationCombinationClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Permutation and Combination Calculator — Free nPr & nCr Solver';
const SEO_DESC = 'Permutations nPr and combinations nCr for any n and r, with step-by-step multiplication working and built-in range guards. Instant and free.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'What is the difference between nPr and nCr?', a: 'nPr counts ordered arrangements — 3 different horses finishing 1st/2nd/3rd from 10 entries is 10P3 = 720. nCr counts unordered selections — choosing 3 of those 10 for a team is 10C3 = 120. Every combination expands into r! permutations, which is why nCr = nPr ÷ r!.' },
  { q: 'Why does the calculator multiply only r terms instead of computing n!?', a: 'n!/(n−r)! collapses to n × (n−1) × … × (n−r+1) — just r factors. Multiplying exactly those r terms avoids forming two huge factorials that cancel, so results stay exact far beyond where n! would overflow: 171! already exceeds the largest number a browser can hold (~1.8 × 10^308).' },
  { q: 'Is anything I type sent to a server?', a: 'No. The calculator is a single self-contained page — every product and division runs in your browser tab with plain JavaScript, and no input is uploaded, logged, or shared.' },
  { q: 'What happens when r = 0 or r = n?', a: 'r = 0 gives 1 for both results: there is exactly one way to arrange or select nothing (the empty set), and 0! = 1 by definition. r = n gives nPr = n! and nCr = 1. Values with r greater than n are rejected as invalid rather than returning negative numbers.' },
  { q: 'Where do I actually use these counts?', a: 'Odds and probability work: a 6/49 lottery has 49C6 = 13,983,816 possible tickets; PIN and password patterns use nPr; seating charts, race podiums, and test-question ordering are nPr problems, while committee picks and sample draws are nCr problems.' },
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
  name: 'Permutation and Combination Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/permutation-combination-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/permutation-combination-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/permutation-combination-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <PermutationCombinationClient faqs={FAQS} />
    </>
  );
}
