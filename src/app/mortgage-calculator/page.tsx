import type { Metadata } from 'next';
import MortgageCalculatorClient from './MortgageCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Mortgage Calculator Online — Home Loan Payment, PITI | QREndless'),
  description: buildSeoDescription('Free mortgage calculator with PITI. Enter home price, down payment ($ or %), loan term, interest rate, property tax, home insurance, and HOA. See monthly P&I, tax, insurance, HOA, total monthly payment, and total interest.'),
  alternates: { canonical: 'https://qrendless.pro/mortgage-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Mortgage Calculator Online — Home Loan Payment, PITI | QREndless'),
    description: buildSeoDescription('Calculate mortgage PITI: principal, interest, property tax, insurance, HOA. Home price, down payment $ or %, term, rate.'),
    url: 'https://qrendless.pro/mortgage-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <MortgageCalculatorClient />; }
