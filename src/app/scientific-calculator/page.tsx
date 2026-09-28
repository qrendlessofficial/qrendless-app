import type { Metadata } from 'next';
import ScientificCalculatorClient from './ScientificCalculatorClient';
export const metadata: Metadata = {
  title: 'Free Scientific Calculator Online — Trig, Log, Powers, Factorial | QREndlessPro',
  description: 'Free online scientific calculator. Trigonometry (sin/cos/tan, deg/rad), logarithms, powers, square root, factorial, π, e, memory. Keyboard support. 100% browser-based, no signup.',
  alternates: { canonical: 'https://qrendless.pro/scientific-calculator/' },
  openGraph: { title: 'Free Scientific Calculator Online — Trig, Log, Powers, Factorial | QREndlessPro', description: 'Free online scientific calculator. Trig, log, ln, powers, square root, factorial, π, e, memory keys. Keyboard support. 100% browser-based, no signup.', url: 'https://qrendless.pro/scientific-calculator/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ScientificCalculatorClient />; }
