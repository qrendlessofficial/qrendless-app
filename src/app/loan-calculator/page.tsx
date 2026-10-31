import type { Metadata } from 'next';
import LoanCalculatorClient from './LoanCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Loan Calculator Online — Monthly Payment, Interest, Amortization | QREndless'),
  description: buildSeoDescription('Free loan calculator. Enter loan amount, annual interest rate, and term in years or months. See monthly payment, total paid, total interest, and a 3-month amortization sample.'),
  alternates: { canonical: 'https://qrendless.pro/loan-calculator/' },
  openGraph: {
    title: buildSeoTitle('Free Loan Calculator Online — Monthly Payment, Interest, Amortization | QREndless'),
    description: buildSeoDescription('Calculate monthly loan payments, total interest, and total cost. Loan amount, annual rate, term in years or months.'),
    url: 'https://qrendless.pro/loan-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <LoanCalculatorClient />; }
