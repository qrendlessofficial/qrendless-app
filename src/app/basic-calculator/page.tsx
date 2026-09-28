import type { Metadata } from 'next';
import BasicCalculatorClient from './BasicCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Basic Calculator Online — Simple Math Calculator | QREndlessPro',
  description: 'Free online basic calculator with a keypad UI. Add, subtract, multiply, divide, percent, negate. Full keyboard support, live results. 100% browser-based, no signup, unlimited.',
  alternates: { canonical: 'https://qrendless.pro/basic-calculator/' },
  openGraph: { title: 'Free Basic Calculator Online — Simple Math Calculator | QREndlessPro', description: 'Free online basic calculator with keypad UI. Add, subtract, multiply, divide, percent, negate. Keyboard support, live results. 100% browser-based, no signup.', url: 'https://qrendless.pro/basic-calculator/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <BasicCalculatorClient />; }
