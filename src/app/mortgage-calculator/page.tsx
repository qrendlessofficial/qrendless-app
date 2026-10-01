import type { Metadata } from 'next';
import MortgageCalculatorClient from './MortgageCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Mortgage Calculator Online — Home Loan Payment, PITI | QREndlessPro',
  description: 'Free mortgage calculator with PITI. Enter home price, down payment ($ or %), loan term, interest rate, property tax, home insurance, and HOA. See monthly P&I, tax, insurance, HOA, total monthly payment, and total interest.',
  alternates: { canonical: 'https://qrendless.pro/mortgage-calculator/' },
  openGraph: {
    title: 'Free Mortgage Calculator Online — Home Loan Payment, PITI | QREndlessPro',
    description: 'Calculate mortgage PITI: principal, interest, property tax, insurance, HOA. Home price, down payment $ or %, term, rate.',
    url: 'https://qrendless.pro/mortgage-calculator/',
  },
  robots: { index: true, follow: true },
};
export default function Page() { return <MortgageCalculatorClient />; }
