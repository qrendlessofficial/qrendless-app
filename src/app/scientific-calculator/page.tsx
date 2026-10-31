import type { Metadata } from 'next';
import ScientificCalculatorClient from './ScientificCalculatorClient';

import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';

export const metadata: Metadata = {
  title: buildSeoTitle('Free Scientific Calculator Online — Trig, Log, Powers, Factorial | QREndless'),
  description: buildSeoDescription('Free online scientific calculator. Trigonometry (sin/cos/tan, deg/rad), logarithms, powers, square root, factorial, π, e, memory. Keyboard support.'),
  alternates: { canonical: 'https://qrendless.pro/scientific-calculator/' },
  openGraph: { title: buildSeoTitle('Free Scientific Calculator Online — Trig, Log, Powers, Factorial | QREndless'), description: buildSeoDescription('Free online scientific calculator. Trig, log, ln, powers, square root, factorial, π, e, memory keys. Keyboard support.'), url: 'https://qrendless.pro/scientific-calculator/' },
  robots: { index: true, follow: true },
};
export default function Page() { return <ScientificCalculatorClient />; }
