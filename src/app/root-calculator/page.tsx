import type { Metadata } from 'next';
import RootCalculatorClient from './RootCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Root Calculator Online — nth Roots, Verified Instantly';
const SEO_DESC = 'Compute square, cube, and nth roots of any number instantly, with negative-number handling, a verification chip, and the key root rules explained.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is the nth root computed?', a: 'The calculator evaluates x^(1/n) with Math.pow (Math.sqrt for squares). Negative inputs are special-cased: even roots of a negative number have no real value and are flagged, while odd roots return −(|x|^(1/n)) — so the cube root of −27 is exactly −3.' },
  { q: 'Why does −8 have a cube root but no square root?', a: 'An even root asks "what number times itself an even count gives a negative?" — impossible over the reals, since any real number squared is non-negative. Odd roots alternate signs, so every negative number has exactly one real odd root. Even roots of positive numbers come in ± pairs: both 6 and −6 square to 36.' },
  { q: 'Are my numbers transmitted anywhere?', a: 'Never. The root math runs entirely inside your browser tab using plain JavaScript — no uploads, no logs, no account. Everything runs locally in your browser once the page has loaded.' },
  { q: 'How precise are the results?', a: 'Six significant digits are shown. Most integer roots (like the square root of 144 = 12) are exact; irrational roots such as the 4th root of 2 ≈ 1.18921 are rounded, which is why the verification chip recomputes (result)ⁿ so you can see how closely the rounded value lands on your input.' },
  { q: 'When would I need an nth-root calculator?', a: 'Geometry (the diagonal of a square is s×√2), science and engineering formulas with fractional exponents, checking algebra homework, and financial work like annualized growth — the nth root of a multi-year growth factor gives the per-year rate.' },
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
  name: 'Root Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/root-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/root-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/root-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RootCalculatorClient faqs={FAQS} />
    </>
  );
}
