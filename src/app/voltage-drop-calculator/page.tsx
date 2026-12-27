import type { Metadata } from 'next';
import VoltageDropCalculatorClient from './VoltageDropCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Voltage Drop Calculator Online — NEC 3% / 5% Check';
const SEO_DESC = 'Calculate single- or three-phase voltage drop from K-factor, AWG size, length, and load current — with NEC 3%/5% limit status and load-end voltage.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What formula does the voltage drop calculator use?',
    a: 'The NEC Chapter 9 circular-mil method: single-phase VD = 2 × K × I × L ÷ cmil, three-phase VD = √3 × K × I × L ÷ cmil, where K is conductor resistivity (12.9 Ω·cmil/ft for copper, 21.2 for aluminum at 75 °C), I the load current, L the one-way length, and cmil the wire\'s circular-mil area.',
  },
  {
    q: 'Why does single-phase use a factor of 2 while three-phase uses √3?',
    a: 'Current must travel to the load and back, so a single-phase circuit has two conductors carrying the drop — hence ×2. In a balanced three-phase circuit the return currents partially cancel, and the vector sum works out to √3 ≈ 1.732 times the one-way drop instead of 2.',
  },
  {
    q: 'Is anything uploaded when I run a calculation?',
    a: 'No — every computation happens in your browser. Circuit details like lengths, loads, and wire sizes stay on your device, and everything runs locally in your browser.',
  },
  {
    q: 'Are the 3% and 5% limits hard NEC code requirements?',
    a: 'They are recommendations from NEC 210.19(A) informational notes, not enforceable limits: 3% for a branch circuit, 5% for branch plus feeder combined. Exceeding them is legal but risks dim lights, slow motor starts, and wasted heat — most engineers treat them as design targets.',
  },
  {
    q: 'What is a typical use case?',
    a: 'A 240 V, 20 A well pump 100 ft away on 12 AWG copper drops about 7.90 V (3.29%) — just over the 3% branch recommendation, so you would step up to 10 AWG (≈4.97 V, 2.07%) or shorten the run. The same math sizes landscape lighting, HVAC feeders, and shop circuits.',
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
  name: 'Voltage Drop Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/voltage-drop-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/voltage-drop-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/voltage-drop-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <VoltageDropCalculatorClient faqs={FAQS} />
    </>
  );
}
