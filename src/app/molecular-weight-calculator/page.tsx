import type { Metadata } from 'next';
import MolecularWeightCalculatorClient from './MolecularWeightCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Molecular Weight Calculator Online — Formula to g/mol';
const SEO_DESC = 'Parse formulas like Ca(OH)2 or C6H12O6 into molecular weight in g/mol, with a per-element breakdown table and a live contribution chart.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How does the formula parser handle parentheses?',
    a: 'A multiplier after a group multiplies every element inside it: Ca(OH)2 counts 1 Ca, 2 O, and 2 H; Al2(SO4)3 counts 2 Al, 3 S, and 12 O. Brackets [ ] work the same way, groups nest to any depth, and a plain digit after an element symbol (H2O) multiplies just that element.',
  },
  {
    q: 'Why is the molar mass of Ca(OH)2 74.09 g/mol and not 74.1?',
    a: 'The tool sums standard IUPAC atomic weights: 40.078 (Ca) + 2 × 15.999 (O) + 2 × 1.008 (H) = 74.092, displayed to two decimals as 74.09 g/mol. Atomic weights themselves are IUPAC standard values, so the total matches textbook tables exactly.',
  },
  {
    q: 'Can I paste formulas from my lab notebook safely?',
    a: 'Yes — parsing happens entirely in your browser. Nothing is uploaded, logged, or stored, so proprietary compounds and unpublished experimental formulas stay on your machine.',
  },
  {
    q: 'Which notation is not supported?',
    a: 'Hydrates written with a middle dot (CuSO4·5H2O), ionic charges (SO4 2−), and isotope superscripts are not parsed. Expand hydrates manually first — CuSO4·5H2O should be entered as the summed terms CuSO4 plus 5H2O. Unknown element symbols are always flagged by name in red rather than silently ignored.',
  },
  {
    q: 'What is this calculator used for?',
    a: 'Converting between grams and moles for stoichiometry homework (1 mol of glucose = 180.16 g), weighing reagents for buffer prep, verifying supplier COAs, and quick quality-control checks where only the molecular formula is known.',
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
  name: 'Molecular Weight Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/molecular-weight-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/molecular-weight-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/molecular-weight-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <MolecularWeightCalculatorClient faqs={FAQS} />
    </>
  );
}
