import type { Metadata } from 'next';
import SalesTaxCalculatorClient from './SalesTaxCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Sales Tax Calculator Online — Add Tax, Reverse Tax, Price After Tax | QREndless'),
  description: buildSeoDescription('Free online sales tax calculator. Add tax mode: pre-tax amount + rate → tax amount + total. Reverse tax mode: total + rate → pre-tax amount. Quick state buttons (CA 7.25%, NY 8%, TX 6.25%, FL 6%).'),
  alternates: { canonical: 'https://qrendless.pro/sales-tax-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Sales Tax Calculator Online — Add Tax, Reverse Tax, Price After Tax | QREndless'),
    description: buildSeoDescription('Add or reverse sales tax instantly. Enter pre-tax amount and rate to get total with tax, or enter a total and rate to recover the pre-tax amount. Quick state buttons for CA, NY, TX, FL.'),
    url: 'https://qrendless.pro/sales-tax-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <SalesTaxCalculatorClient />; }
