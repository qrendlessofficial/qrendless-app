import type { Metadata } from 'next';
import MolarityCalculatorClient from './MolarityCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Molarity Calculator Online — Moles, Mass & Dilution';
const SEO_DESC = 'Compute molarity from mass, mass from molarity, or dilution volumes via M1V1=M2V2 — with mole counts, worked formulas, and lab-safety notes.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What is molarity and how is it calculated?',
    a: 'Molarity (M) is moles of solute per liter of solution. From a weighed solid: M = mass ÷ (molar mass × volume in liters). The reverse — how much solid to weigh — is mass = M × molar mass × volume. Every answer here also reports the mole count n = mass ÷ molar mass.',
  },
  {
    q: 'Why is the volume "solution" and not just the solvent?',
    a: 'Dissolving a solute slightly changes the total volume, so molarity is defined per liter of final solution, not per liter of water added. In practice you dissolve the solid in less than the final volume, mix, then top up to the volumetric mark — that is what the formula assumes.',
  },
  {
    q: 'Does anything I type get uploaded anywhere?',
    a: 'No. All math runs locally in your browser — your concentrations, masses, and volumes never leave the device, and the page keeps working with no internet connection.',
  },
  {
    q: 'When does the dilution formula M1V1 = M2V2 break down?',
    a: 'It only balances moles (M1V1 = M2V2 assumes moles before and after are equal), so it is exact for dilutions but wrong for reactions, ionization changes, or mixing concentrated acids where volume contraction matters. It also cannot target a concentration higher than the stock solution.',
  },
  {
    q: 'What is this calculator used for in the lab?',
    a: 'Preparing a 1 M NaCl stock from 58.44 g of salt in 1 L, scaling a 0.5 M buffer recipe to any flask size, or diluting a 2 M stock down to 0.5 M working solution (4-fold: 100 mL stock + 300 mL water). Students, bench chemists, and biology labs all use the same three modes.',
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
  name: 'Molarity Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/molarity-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/molarity-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/molarity-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <MolarityCalculatorClient faqs={FAQS} />
    </>
  );
}
