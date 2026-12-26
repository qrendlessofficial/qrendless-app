import type { Metadata } from 'next';
import HalfLifeCalculatorClient from './HalfLifeCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Half-Life Calculator Online — Solve Any Variable';
const SEO_DESC = 'Solve any half-life problem: find the remaining amount after time t, or back-solve elapsed time or half-life, with decay constant λ and half-lives elapsed.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What formula does the half-life calculation use?',
    a: 'Exponential decay: N = N₀ × (1/2)^(t/h), where h is the half-life. With an initial 100, a half-life of 5 years, and 10 years elapsed, (1/2)^(10/5) = 1/4, so 100 × 1/4 = 25 remain. Rearranging the same equation gives t = h·log₂(N₀/N) for elapsed time and h = t ÷ log₂(N₀/N) for the half-life.',
  },
  {
    q: 'What is the decay constant λ?',
    a: 'λ = ln(2)/h ≈ 0.693/h. It converts the "halves every h" description into the continuous form N = N₀·e^(−λt) used in differential-equation contexts. For a 5-year half-life, λ ≈ 0.1386 per year. Both forms describe the identical curve — λ is just the rate per unit time.',
  },
  {
    q: 'Is any of this data sent anywhere?',
    a: 'No — every calculation runs in your browser tab. Amounts and times never leave the page, nothing is stored or logged, and there is no account or usage limit.',
  },
  {
    q: 'What are the limits of the half-life model?',
    a: 'It assumes one species decaying at a constant rate. Radioactive chain decays (parent → daughter), changing environmental conditions, and very small samples (a handful of atoms, where decay is a random count rather than a smooth curve) do not follow the single-exponential model exactly.',
  },
  {
    q: 'Where is half-life used in practice?',
    a: 'Radiocarbon dating (carbon-14, h ≈ 5,730 years), medical pharmacology (drug concentration halving per elimination half-life), nuclear-medicine dosing, and physics coursework. Solving for t tells you how old a sample is; solving for h characterizes a new substance from a before/after measurement.',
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
  name: 'Half-Life Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/half-life-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/half-life-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/half-life-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <HalfLifeCalculatorClient faqs={FAQS} />
    </>
  );
}
