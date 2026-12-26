import type { Metadata } from 'next';
import VaMortgageCalculatorClient from './VaMortgageCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

const SEO_TITLE = 'Free VA Mortgage Calculator Online — Funding Fee Included';
const SEO_DESC = 'Free VA mortgage calculator. Include the VA funding fee by use type and down payment, then see the loan amount, monthly payment, taxes, and insurance — no PMI.';

// 5 FAQs — REAL, specific to this tool's math and usage. Same array feeds
// the visible shell AND the FAQPage JSON-LD below (single source, no drift).
const FAQS = [
  {
    q: 'What is the VA funding fee and how is it calculated here?',
    a: 'It is a one-time VA charge that keeps the loan program running without monthly mortgage insurance. The rate depends on use type and down payment: first use with less than 5% down is 2.15%, 5–9.99% down is 1.5%, and 10% or more is 1.25%; subsequent use with no down payment is 3.3%; IRRRL refinances are 0.5%. This tool adds the fee to the loan balance and computes principal and interest on the combined amount — on the default $350,000 purchase with 0% down, the 2.15% fee adds $7,525 for a $357,525 loan.',
  },
  {
    q: 'Who is exempt from paying the VA funding fee?',
    a: 'Veterans receiving VA compensation for a service-connected disability are waived from the fee, as are qualifying Purple Heart recipients in many cases and eligible surviving spouses. If you are disability-exempt, enter 0% as the fee — your loan amount drops and the payment falls with it. The exemption is confirmed by the lender through VA systems at loan approval, not by this calculator.',
  },
  {
    q: 'Why is there no PMI on a VA loan?',
    a: 'The VA guarantees a portion of the loan to the lender, which replaces private mortgage insurance entirely — even at 0% down. The one-time funding fee is the trade-off. That is why the monthly figures here contain only principal, interest, taxes, and insurance: there is no ongoing insurance line item to budget for, unlike FHA MIP or conventional PMI.',
  },
  {
    q: 'Is my home purchase data stored or shared?',
    a: 'No. The calculator runs completely inside your browser — price, down payment, and entitlement details never touch a server, and closing the page erases everything.',
  },
  {
    q: 'Can I reuse my VA entitlement after a previous VA loan?',
    a: 'Yes — entitlement can be restored after paying off a prior VA loan, or partially retained in some cases. Reuse without a down payment triggers the higher subsequent-use fee of 3.3%, but putting 5% or more down drops it to 1.5%, the same as first-time use. Select "Subsequent use" above to see that difference in dollars and monthly payment instantly.',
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
  name: 'VA Mortgage Calculator',
  applicationCategory: 'CalculatorApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: SEO_DESC,
  url: 'https://qrendless.pro/va-mortgage-calculator/',
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/va-mortgage-calculator/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/va-mortgage-calculator/',
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <VaMortgageCalculatorClient faqs={FAQS} />
    </>
  );
}
