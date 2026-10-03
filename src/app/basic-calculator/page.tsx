import type { Metadata } from 'next';
import BasicCalculatorClient from './BasicCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Basic Calculator Online — Simple Math Calculator | QREndlessPro',
  description: 'Free online basic calculator with a keypad UI. Add, subtract, multiply, divide, percent, negate. Full keyboard support, live results.',
  alternates: { canonical: 'https://qrendless.pro/basic-calculator/' },
  openGraph: { title: 'Free Basic Calculator Online — Simple Math Calculator | QREndlessPro', description: 'Free online basic calculator with keypad UI. Add, subtract, multiply, divide, percent, negate. Keyboard support, live results.', url: 'https://qrendless.pro/basic-calculator/' },
  twitter: { card: 'summary_large_image', title: 'Free Basic Calculator Online — Simple Math Calculator | QREndlessPro', description: 'Free online basic calculator with keypad UI. Add, subtract, multiply, divide, percent, negate. Keyboard support, live results.' },
  robots: { index: true, follow: true },
};
export default function Page() { return <BasicCalculatorClient />; }
