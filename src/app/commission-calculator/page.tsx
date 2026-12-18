import type { Metadata } from 'next';
import CommissionCalculatorClient from './CommissionCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free Commission Calculator Online — Base + Sales Pay';
const SEO_DESC = 'Compute commission plus base salary for monthly, quarterly, or annual periods, with an above-quota tier mode for threshold plans.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'How is the commission calculated?',
    a: 'Commission = sales × rate ÷ 100. With $50,000 in monthly sales at a 5% rate, that is $2,500 on top of salary. In above-quota mode the rate applies only to the sales beyond your quota: ($50,000 − $30,000) × 5% = $1,000.',
  },
  {
    q: 'Is the quota a cliff or a threshold?',
    a: 'Here it is a threshold, not a cliff: only the dollars above the quota earn commission, and falling short simply means $0 commission — never a negative. Some real plans are retroactive (the rate applies to everything once quota is passed); check your plan document for which style applies.',
  },
  {
    q: 'Do my pay figures stay private?',
    a: 'Yes — everything stays on your device. The math runs in your browser with no server call, so your salary and sales numbers are never transmitted or stored.',
  },
  {
    q: 'Does the period setting change my base salary?',
    a: 'The salary field is your monthly base. Choosing Quarterly or Annual multiplies it by 3 or 12 so the total-pay figure covers the same span as your sales figure — a like-for-like view instead of mixing a monthly salary with annual sales.',
  },
  {
    q: 'How do I model a tiered accelerator plan?',
    a: 'Turn on Above-quota mode, set your quota (say $30,000), and enter your pipeline number. The calculator shows pay only on the over-quota slice, so you can see exactly what a stretch month is worth before you commit to it.',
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
  name: 'Commission Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/commission-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/commission-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/commission-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <CommissionCalculatorClient faqs={FAQS} />
    </>
  );
}
