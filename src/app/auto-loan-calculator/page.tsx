import type { Metadata } from 'next';
import AutoLoanCalculatorClient from './AutoLoanCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Auto Loan Calculator Online — Car Loan Payment, Interest | QREndless'),
  description: buildSeoDescription('Free auto loan calculator. Enter vehicle price, down payment, trade-in value, loan term (24-84 months), interest rate, and sales tax. See loan amount, monthly payment, total interest, and total cost.'),
  alternates: { canonical: 'https://qrendless.pro/auto-loan-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Auto Loan Calculator Online — Car Loan Payment, Interest | QREndless'),
    description: buildSeoDescription('Calculate your monthly car payment and total loan cost. Vehicle price, down payment, trade-in, term, APR, sales tax.'),
    url: 'https://qrendless.pro/auto-loan-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <AutoLoanCalculatorClient />; }
