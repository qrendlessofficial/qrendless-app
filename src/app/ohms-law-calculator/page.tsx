import type { Metadata } from 'next';
import OhmsLawCalculatorClient from './OhmsLawCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = "Free Ohm's Law Calculator — Solve V, I, R, P";
const SEO_DESC = "Solve voltage, current, resistance or power from any two knowns with V=IR, P=VI, P=I²R and P=V²/R — all four values shown and every used formula spelled out.";

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How does a two-knowns Ohm\'s law solver work?', a: 'Pick the pair you already have — for example V + I. The tool writes the unknowns directly from the two base relations: R = V ÷ I and P = V × I. The other five pairings (V + R, V + P, I + R, I + P, R + P) use rearrangements like I = V ÷ R, P = I² × R, P = V² ÷ R and V = √(P × R), and every equation with your numbers plugged in is displayed.' },
  { q: 'Does Ohm\'s law apply to AC circuits?', a: 'Directly, only to DC and purely resistive loads. In AC you replace resistance R with impedance Z (which includes reactance) and multiply power by the power factor: P = V × I × cos(φ). This calculator assumes DC/resistive values, which is exactly right for battery circuits, resistors, heaters and wiring checks.' },
  { q: 'Is anything I type sent to a server?', a: 'No. The solver runs entirely in your browser with plain JavaScript — your voltages, currents and loads never leave the device, and nothing is logged or stored.' },
  { q: 'Why do the results show a dash for some inputs?', a: 'Ohm\'s law with positive physical quantities needs both knowns to be greater than zero — dividing by zero amps or taking the square root of a negative power is undefined. Enter two positive values and all four results resolve; otherwise the invalid fields show an em-dash instead of a fake number.' },
  { q: 'What is a practical use for this calculator?', a: 'Sizing a current-limiting resistor for an LED (12 V supply, 20 mA, 2 V drop → R = 500 Ω), checking how much power a resistor will burn at a given load, verifying a PSU\'s current draw, or sanity-checking a heating element before you power it up.' },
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
  name: "Ohm's Law Calculator",
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/ohms-law-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/ohms-law-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/ohms-law-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <OhmsLawCalculatorClient faqs={FAQS} />
    </>
  );
}
