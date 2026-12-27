import type { Metadata } from 'next';
import RatioCalculatorClient from './RatioCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Ratio Calculator Online — Solve & Simplify Any Ratio';
const SEO_DESC = 'Solve A:B = C:D for any missing term by cross-multiplication, or simplify any ratio to lowest terms with the GCD — exact, instant, in your browser.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How does the calculator solve for the missing term?', a: 'It uses cross-multiplication. In a proportion A:B = C:D the cross products are equal, so A×D = B×C. That gives D = B×C÷A, C = A×D÷B, B = A×D÷C, and A = B×C÷D — tap which term is unknown and the other three are combined accordingly.' },
  { q: 'What happens if one of the terms is zero?', a: 'The term that ends up in the denominator (for example A when solving for D) cannot be 0, because cross-multiplication would divide by zero — the calculator flags that in red. A ratio of 0:x is degenerate too: it simplifies to 0:1, but no proportion can recover a meaningful scale factor from it.' },
  { q: 'Do my numbers get sent to a server?', a: 'No. Every solve and simplification runs locally in your browser with plain JavaScript arithmetic — nothing is uploaded, logged, or shared, and there is no signup or usage limit. It runs entirely on your device once the page is loaded.' },
  { q: 'Can I simplify a ratio with decimal terms?', a: 'Yes. The calculator scales both terms to whole numbers first (1.5:2.5 becomes 15:25), then divides by the GCD to get 3:5. The decimal form and the 1:x form are shown alongside, rounded to six significant digits.' },
  { q: 'What is a ratio used for in practice?', a: 'Scaling recipes, mixing paint or fertilizer, reading map scales, matching screen aspect ratios, and solving equivalent-fraction homework — anywhere two quantities grow or shrink together in a fixed proportion.' },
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
  name: 'Ratio Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/ratio-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/ratio-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/ratio-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <RatioCalculatorClient faqs={FAQS} />
    </>
  );
}
