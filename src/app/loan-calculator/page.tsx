import type { Metadata } from 'next';
import LoanCalculatorClient from './LoanCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Loan Calculator Online — Monthly Payment, Interest, Amortization | QREndlessPro',
  description: 'Free loan calculator. Enter loan amount, annual interest rate, and term in years or months. See monthly payment, total paid, total interest, and a 3-month amortization sample. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/loan-calculator/' },
  openGraph: {
    title: 'Free Loan Calculator Online — Monthly Payment, Interest, Amortization | QREndlessPro',
    description: 'Calculate monthly loan payments, total interest, and total cost. Loan amount, annual rate, term in years or months. 100% browser-based, free, no signup.',
    url: 'https://qrendless.pro/loan-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <LoanCalculatorClient />; }
