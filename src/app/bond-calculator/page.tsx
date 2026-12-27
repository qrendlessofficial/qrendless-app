import type { Metadata } from 'next';
import BondCalculatorClient from './BondCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Bond Calculator Online — Price, Premium/Discount & YTM';
const SEO_DESC = 'Price a bond from face value, coupon rate, maturity, and market yield, or solve yield to maturity from an observed price. Shows PV of coupons vs face.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  { q: 'What formula prices the bond?', a: 'Price = PV of the coupon stream + PV of the face value, both discounted at the market yield: each coupon of F×(coupon%/ppy) and the final face repayment are discounted by (1 + y/ppy)^(−k) for period k. At the defaults ($1,000 face, 5% coupon, 10 years, 4.5% yield, semiannual) that prices at $1,039.91.' },
  { q: 'Why does price move opposite to yield?', a: 'The coupon payments are fixed in dollars. When market yields rise, those fixed payments are discounted harder, so the price falls; when yields fall, the same payments are worth more. A bond with a 5% coupon bought at a 4.5% market yield trades at a premium because its coupons beat the market.' },
  { q: 'What is the difference between current yield and YTM?', a: 'Current yield is annual coupons divided by price — $50 ÷ $1,039.91 = 4.81% here — and ignores that you also gain or lose the premium/discount at maturity. Yield to maturity is the single rate that discounts every remaining cash flow back to the observed price; it is the number to compare across bonds.' },
  { q: 'How is yield to maturity solved?', a: 'In YTM mode the calculator takes your observed market price and bisects the yield 100 times until bondPrice(yield) matches the price to sub-cent precision. This works for premiums and discounts alike; a price above the sum of all coupons plus face (or a non-positive price) has no solution and is flagged.' },
  { q: 'Does the tool send my bond data anywhere?', a: 'Never. Pricing and the YTM bisection run as ordinary JavaScript in your browser — there is no backend call, no logging, and nothing persisted. The page works with the network disconnected.' },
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
  name: 'Bond Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/bond-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/bond-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/bond-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <BondCalculatorClient faqs={FAQS} />
    </>
  );
}
