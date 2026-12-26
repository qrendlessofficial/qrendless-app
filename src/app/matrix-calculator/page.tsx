import type { Metadata } from 'next';
import MatrixCalculatorClient from './MatrixCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Matrix Calculator — Free Determinant, Inverse & Multiply Tool';
const SEO_DESC = 'Computes the determinant, inverse, transpose, scalar multiple, and product of 2x2 or 3x3 matrices with step-by-step working. Runs in your browser.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'How is the determinant computed?', a: 'For 2×2 it is the classic ad − bc. For 3×3 the calculator uses cofactor expansion along the first row: det = a(ei − fh) − b(di − fg) + c(dh − eg). Both run in pure JavaScript with no math libraries.' },
  { q: 'How is the inverse built?', a: 'The inverse is the adjugate divided by the determinant. For 2×2 that is 1/det × [[d, −b], [−c, a]]; for 3×3 the adjugate is the transpose of the cofactor matrix. If det = 0 the matrix is singular and the tool reports that no inverse exists instead of dividing by zero.' },
  { q: 'What does it mean that A × B ≠ B × A?', a: 'Matrix multiplication is not commutative — order matters. The tool computes A × B only (row i of A dotted into column j of B). Swap the two matrices in your head or re-enter them to see how different the product can be.' },
  { q: 'Do my matrix entries get uploaded?', a: 'Never. Every determinant, inverse, and product is computed in your browser with plain JavaScript arrays — nothing is transmitted, logged, or stored, even after you close the page.' },
  { q: 'Why do decimals look rounded?', a: 'Entries display up to 6 decimal places for readability (1/3 shows as 0.333333). The underlying computation keeps full double precision throughout, so chaining operations — like multiplying a matrix by its inverse — is not affected by the display rounding.' },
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
  name: 'Matrix Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/matrix-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/matrix-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/matrix-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <MatrixCalculatorClient faqs={FAQS} />
    </>
  );
}
