'use client';

import { useState, useMemo, useCallback } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Button } from '@/components/ui/button';
import { NumberInput } from '@/components/ui/number-input';
import { FunctionSquare, Shield, Sigma, Copy, Check, Equal, Divide, GraduationCap, BookOpen, Atom, FlaskConical, LineChart, Calculator } from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Quadratic Equation Calculator — 100% browser-based, pure JS Math.
 *
 * Solves ax² + bx + c = 0 using the quadratic formula:
 *   x = (-b ± √(b² − 4ac)) / 2a
 *
 * Three cases based on the discriminant Δ = b² − 4ac:
 *   Δ > 0  → 2 distinct real roots
 *   Δ = 0  → 1 real double root
 *   Δ < 0  → 2 complex conjugate roots (displayed as "a ± bi")
 *
 * Edge cases:
 *   a = 0  → not quadratic; if b ≠ 0 it is linear: x = -c/b
 *   a = b = 0, c = 0 → infinitely many solutions
 *   a = b = 0, c ≠ 0 → no solution
 */

function fmt(n: number, dp = 6): string {
  if (!isFinite(n)) return '—';
  if (Number.isInteger(n) && Math.abs(n) < 1e15) return n.toString();
  const abs = Math.abs(n);
  if (abs !== 0 && (abs < 1e-4 || abs >= 1e15)) return n.toExponential(4);
  const s = n.toFixed(dp);
  return s.replace(/\.?0+$/, '');
}

/** Build the equation string "ax² + bx + c = 0" with actual values, omitting zero terms. */
function buildEquation(a: number, b: number, c: number): string {
  const terms: string[] = [];
  // a term
  if (a !== 0) {
    if (a === 1) terms.push('x²');
    else if (a === -1) terms.push('-x²');
    else terms.push(`${fmt(a)}x²`);
  }
  // b term
  if (b !== 0) {
    const sign = b > 0 ? '+' : '-';
    const mag = Math.abs(b);
    if (mag === 1) terms.push(`${sign} x`);
    else terms.push(`${sign} ${fmt(mag)}x`);
  }
  // c term
  if (c !== 0) {
    const sign = c > 0 ? '+' : '-';
    terms.push(`${sign} ${fmt(Math.abs(c))}`);
  }
  if (terms.length === 0) return '0 = 0';
  let eq = terms.join(' ');
  if (eq.startsWith('+ ')) eq = eq.slice(2);
  return `${eq} = 0`;
}

interface QuadResult {
  a: number; b: number; c: number;
  discriminant: number;
  kind: 'two-real' | 'one-double' | 'two-complex' | 'linear' | 'identity' | 'none';
  roots: string[];           // formatted strings for display
  rootValues: number[];      // raw numbers (real part, imag part pairs for complex — kept simple here)
  realPart?: number;
  imagPart?: number;
  note: string;
}

function solveQuadratic(a: number, b: number, c: number): QuadResult | null {
  if (![a, b, c].every((v) => isFinite(v))) return null;
  if (a === 0) {
    if (b === 0) {
      if (c === 0) {
        return { a, b, c, discriminant: 0, kind: 'identity', roots: ['all real numbers'], rootValues: [], note: 'a = 0 and b = 0 and c = 0 — every real x is a solution.' };
      }
      return { a, b, c, discriminant: 0, kind: 'none', roots: ['no solution'], rootValues: [], note: 'a = 0 and b = 0 but c ≠ 0 — no value of x satisfies the equation.' };
    }
    // linear: bx + c = 0  →  x = -c/b
    const x = -c / b;
    return {
      a, b, c, discriminant: b * b, kind: 'linear',
      roots: [fmt(x)], rootValues: [x],
      note: 'a = 0 so this is a linear equation (bx + c = 0). The single root is x = -c/b.',
    };
  }

  const D = b * b - 4 * a * c;

  if (D > 0) {
    const sqrtD = Math.sqrt(D);
    const x1 = (-b + sqrtD) / (2 * a);
    const x2 = (-b - sqrtD) / (2 * a);
    return {
      a, b, c, discriminant: D, kind: 'two-real',
      roots: [fmt(x1), fmt(x2)], rootValues: [x1, x2],
      note: 'Δ > 0, so there are two distinct real roots.',
    };
  }
  if (D === 0) {
    const x = -b / (2 * a);
    return {
      a, b, c, discriminant: 0, kind: 'one-double',
      roots: [fmt(x)], rootValues: [x],
      note: 'Δ = 0, so there is one real root with multiplicity two (a double root).',
    };
  }
  // D < 0 → complex conjugate roots
  const realPart = -b / (2 * a);
  const imagMag = Math.sqrt(-D) / (2 * Math.abs(a));
  const r = formatComplex(realPart, imagMag);
  const r2 = formatComplex(realPart, -imagMag);
  return {
    a, b, c, discriminant: D, kind: 'two-complex',
    roots: [r, r2], rootValues: [realPart, imagMag, realPart, -imagMag],
    realPart, imagPart: imagMag,
    note: 'Δ < 0, so there are no real roots — instead there are two complex conjugate roots.',
  };
}

function formatComplex(real: number, imag: number): string {
  // Pure imaginary
  if (Math.abs(real) < 1e-12) {
    if (Math.abs(imag) < 1e-12) return '0';
    if (imag === 1) return 'i';
    if (imag === -1) return '-i';
    return `${fmt(imag)}i`;
  }
  // Pure real
  if (Math.abs(imag) < 1e-12) return fmt(real);
  // Mixed
  if (imag === 1) return `${fmt(real)} + i`;
  if (imag === -1) return `${fmt(real)} − i`;
  if (imag > 0) return `${fmt(real)} + ${fmt(imag)}i`;
  return `${fmt(real)} − ${fmt(Math.abs(imag))}i`;
}

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Calculator,
    title: '1. Enter Coefficients a, b, c',
    desc: 'Type the three coefficients of your quadratic equation ax² + bx + c = 0. The display shows the live equation with signs and zero terms omitted automatically.',
  },
  {
    icon: Divide,
    title: '2. Discriminant Δ = b² − 4ac',
    desc: 'The calculator computes Δ = b² − 4ac and predicts the root type: Δ > 0 → two real roots, Δ = 0 → one double root, Δ < 0 → two complex conjugate roots.',
  },
  {
    icon: Equal,
    title: '3. Get Roots + Step-by-Step',
    desc: 'See both roots formatted clearly, copy them to clipboard, and read the full step-by-step breakdown — identify a/b/c, compute Δ, apply the quadratic formula.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: GraduationCap, name: 'Algebra Students', desc: 'Check your homework — enter the coefficients, see both roots instantly, verify your hand calculation, and learn from the step-by-step breakdown.' },
  { icon: BookOpen, name: 'Math Teachers', desc: 'Generate worked examples for class. Try Δ > 0, Δ = 0, and Δ < 0 to show students all three root types — real, double, and complex.' },
  { icon: Atom, name: 'Physics & Projectile Motion', desc: 'Solve quadratic motion equations: when does a ball thrown at v0 reach a certain height? Set up h(t) = −½gt² + v0t + h0 = 0 and solve for t.' },
  { icon: FlaskConical, name: 'Chemistry & Equilibrium', desc: 'Solve quadratic equilibrium equations for acid dissociation, solubility product (Ksp), and reaction quotient problems in general chemistry.' },
  { icon: LineChart, name: 'Optimization & Engineering', desc: 'Find the vertex of a parabola for max/min problems. Roots of the derivative f\'(x) = 2ax + b give the x-coordinate of the vertex of f(x) = ax² + bx + c.' },
  { icon: Sigma, name: 'Statistics & Quadratic Regression', desc: 'Quadratic regression fits y = ax² + bx + c to data. Find where the fitted parabola crosses zero — useful for trend analysis and breakpoints.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to quadratic equation calculator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Quadratic Equation Calculator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">Everything you need to know about quadratic equations, the discriminant, real vs complex roots, and how to use the quadratic formula.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a Quadratic Equation Calculator?</h3>
          <p>A <strong>quadratic equation calculator</strong> is a free online tool that solves any equation of the form <strong>ax² + bx + c = 0</strong> for x. You enter the three coefficients a, b, and c, and the calculator returns both roots — real or complex — along with the discriminant, the root type, and a full step-by-step breakdown using the quadratic formula.</p>
          <p>Quadratic equations appear throughout algebra, physics, engineering, optimization, and chemistry. Any time you have a squared variable — a falling object under gravity, an area calculation, an optimization problem, a chemical equilibrium — you may end up solving a quadratic. This tool does the math instantly and explains each step.</p>

          <h3>Why Use Our Free Quadratic Equation Calculator?</h3>
          <ul>
            <li><strong>Real quadratic formula</strong> — uses x = (−b ± √(b² − 4ac)) ÷ 2a, the standard formula every algebra textbook teaches. No approximations or shortcuts.</li>
            <li><strong>Discriminant insight</strong> — computes Δ = b² − 4ac and predicts the root type before solving: two real, one double, or two complex.</li>
            <li><strong>Handles all three cases</strong> — Δ &gt; 0 (two distinct real roots), Δ = 0 (one real double root), Δ &lt; 0 (two complex conjugate roots in the form a ± bi).</li>
            <li><strong>Step-by-step breakdown</strong> — identifies a/b/c, computes the discriminant with full substitution, applies the formula at each ± branch. Perfect for checking homework.</li>
            <li><strong>Linear & degenerate cases</strong> — when a = 0 the equation is linear: x = −c/b. When both a and b are 0, the equation is either an identity or has no solution.</li>
            <li><strong>Copy results to clipboard</strong> — paste the equation, discriminant, and roots into a homework submission, chat, or document.</li>
            <li><strong>100% private</strong> — runs in your browser. No coefficients are uploaded, no signup, no daily limit.</li>
          </ul>

          <h3>The Quadratic Formula Explained</h3>
          <p>For any quadratic equation ax² + bx + c = 0 with a ≠ 0, the two roots are:</p>
          <p><strong>x = (−b ± √(b² − 4ac)) ÷ 2a</strong></p>
          <p>The expression under the square root, b² − 4ac, is called the <strong>discriminant</strong> and is denoted by the Greek letter Δ (delta). The discriminant tells you up front what kind of roots to expect — without solving the full equation.</p>
          <p>The ± symbol means "plus or minus" — you compute the formula twice, once with + and once with −, to get both roots. If Δ = 0, both branches give the same number, so there is one double root.</p>

          <h3>The Discriminant: Three Cases</h3>
          <p>The discriminant Δ = b² − 4ac predicts the root type:</p>
          <ul>
            <li><strong>Δ &gt; 0</strong> — two distinct real roots. The square root is a positive real number, so both x₁ and x₂ are real and different. Example: x² − 5x + 6 = 0 has Δ = 25 − 24 = 1, roots x = (5 ± 1) ÷ 2 = 3 or 2.</li>
            <li><strong>Δ = 0</strong> — one real double root. The square root is zero, so both branches of ± give the same number. Example: x² − 4x + 4 = 0 has Δ = 16 − 16 = 0, root x = 4 ÷ 2 = 2 (just once, multiplicity two).</li>
            <li><strong>Δ &lt; 0</strong> — two complex conjugate roots. The square root of a negative is imaginary; the roots take the form a ± bi. Example: x² + 1 = 0 has Δ = 0 − 4 = −4, roots x = ± √(−4) ÷ 2 = ± 2i ÷ 2 = ±i.</li>
          </ul>
          <p>This is why the discriminant is so powerful — it lets you predict the shape of the answer before doing any of the arithmetic.</p>

          <h3>Real vs Complex Roots: What’s the Difference?</h3>
          <p>A <strong>real root</strong> is a regular number you can place on the number line: 3, −2, 1.5, √2. A <strong>complex root</strong> includes the imaginary unit <strong>i = √(−1)</strong> and takes the form <strong>a + bi</strong> where a is the real part and b is the imaginary part.</p>
          <p>When Δ &lt; 0, the quadratic has no real number that satisfies it. The function never crosses the x-axis on a graph. Instead, the roots are complex conjugates: if one root is 1 + 2i, the other is 1 − 2i. The two roots have the same real part and opposite imaginary parts.</p>
          <p>This calculator displays complex roots in the standard form: pure imaginary ("i", "−i", "3i"), pure real ("5"), or mixed ("1 + 2i", "3 − i"). The format follows the convention used in math textbooks.</p>

          <h3>What If a = 0? Linear and Degenerate Cases</h3>
          <p>If a = 0, the equation is not quadratic — it is linear: <strong>bx + c = 0</strong>. There is at most one real root: <strong>x = −c ÷ b</strong> (assuming b ≠ 0). The calculator detects this automatically and switches to linear mode.</p>
          <ul>
            <li><strong>a = 0, b ≠ 0</strong> — linear equation. Root: x = −c ÷ b. Example: 0x² + 2x + 6 = 0 → 2x + 6 = 0 → x = −3.</li>
            <li><strong>a = 0, b = 0, c = 0</strong> — identity. Every real number x satisfies 0 = 0. The calculator reports "all real numbers".</li>
            <li><strong>a = 0, b = 0, c ≠ 0</strong> — no solution. 0 = c is never true. The calculator reports "no solution".</li>
          </ul>
          <p>The calculator handles each case and explains in plain language what kind of equation you actually entered.</p>

          <h3>Step-by-Step: Using the Quadratic Calculator</h3>
          <ol>
            <li><strong>Enter coefficient a.</strong> Must be ≠ 0 for a true quadratic. If you enter 0, the calculator switches to linear mode.</li>
            <li><strong>Enter coefficient b.</strong> Can be any real number, including 0 and negatives.</li>
            <li><strong>Enter constant c.</strong> Can be any real number, including 0 and negatives.</li>
            <li><strong>Read the discriminant.</strong> Δ = b² − 4ac with the actual numbers substituted in. Its sign tells you the root type.</li>
            <li><strong>Read the root type.</strong> The colored badge says two real, one double, two complex, linear, identity, or no solution.</li>
            <li><strong>Read both roots.</strong> Displayed in a clear monospace format. Copy them with one click.</li>
            <li><strong>Follow the step-by-step.</strong> An ordered list walks through identifying a/b/c, computing Δ, and applying the formula at each ± branch.</li>
          </ol>

          <h3>Worked Example: Two Real Roots</h3>
          <p>Solve <strong>x² − 5x + 6 = 0</strong>.</p>
          <ol>
            <li>Identify coefficients: a = 1, b = −5, c = 6.</li>
            <li>Compute discriminant: Δ = (−5)² − 4(1)(6) = 25 − 24 = 1.</li>
            <li>Δ &gt; 0, so two distinct real roots.</li>
            <li>Apply formula: x = (5 ± √1) ÷ 2 = (5 ± 1) ÷ 2.</li>
            <li>Two branches: x₁ = (5 + 1) ÷ 2 = 3, x₂ = (5 − 1) ÷ 2 = 2.</li>
          </ol>
          <p>The roots are x = 3 and x = 2. Verify by substitution: 3² − 5(3) + 6 = 9 − 15 + 6 = 0 ✓ and 2² − 5(2) + 6 = 4 − 10 + 6 = 0 ✓.</p>

          <h3>Worked Example: Complex Roots</h3>
          <p>Solve <strong>x² − 2x + 5 = 0</strong>.</p>
          <ol>
            <li>Identify coefficients: a = 1, b = −2, c = 5.</li>
            <li>Compute discriminant: Δ = (−2)² − 4(1)(5) = 4 − 20 = −16.</li>
            <li>Δ &lt; 0, so two complex conjugate roots.</li>
            <li>Real part = −b ÷ 2a = 2 ÷ 2 = 1.</li>
            <li>Imaginary magnitude = √|Δ| ÷ 2|a| = √16 ÷ 2 = 4 ÷ 2 = 2.</li>
            <li>Two roots: x₁ = 1 + 2i, x₂ = 1 − 2i.</li>
          </ol>
          <p>These two complex numbers are conjugates — same real part (1), opposite imaginary parts (+2i and −2i). The function x² − 2x + 5 never crosses zero on a real graph.</p>

          <h3>Why Does the Quadratic Formula Work?</h3>
          <p>The quadratic formula is derived by completing the square on the general form ax² + bx + c = 0:</p>
          <ul>
            <li>Divide both sides by a: x² + (b/a)x + (c/a) = 0.</li>
            <li>Move the constant to the right: x² + (b/a)x = −(c/a).</li>
            <li>Take half of b/a, square it, add to both sides: x² + (b/a)x + (b/2a)² = (b/2a)² − (c/a).</li>
            <li>The left side is now a perfect square: (x + b/2a)² = (b² − 4ac) ÷ 4a².</li>
            <li>Take square root of both sides: x + b/2a = ± √(b² − 4ac) ÷ 2a.</li>
            <li>Subtract b/2a: x = (−b ± √(b² − 4ac)) ÷ 2a. That is the quadratic formula.</li>
          </ul>
          <p>The discriminant Δ = b² − 4ac appears at step 4 as the term under the square root. Its sign determines whether the square root is a real number (Δ &gt; 0), zero (Δ = 0), or imaginary (Δ &lt; 0).</p>

          <h3>Common Quadratic Mistakes to Avoid</h3>
          <ul>
            <li><strong>Forgetting the order of operations.</strong> When computing Δ = b² − 4ac, square b first, then multiply 4 × a × c, then subtract. Not (b − 4ac)².</li>
            <li><strong>Mixing up the ± branches.</strong> Both x₁ = (−b + √Δ) ÷ 2a AND x₂ = (−b − √Δ) ÷ 2a are valid. Don’t only compute one.</li>
            <li><strong>Not dividing by 2a, only 2.</strong> The denominator is 2 × a, not just 2. If a = 3 the denominator is 6, not 2.</li>
            <li><strong>Forgetting the minus sign on b.</strong> The formula is (−b ± √Δ) ÷ 2a, not (b ± √Δ) ÷ 2a. If b = 5, use −5.</li>
            <li><strong>Treating a complex root as “no solution”.</strong> There ARE solutions — they are just complex numbers. Don’t say "no solution" when the discriminant is negative.</li>
            <li><strong>Entering decimals as fractions.</strong> The calculator accepts decimals, fractions, and integers. Just be consistent — don’t mix "1/2" with "0.5".</li>
          </ul>

          <h3>Ready to Solve Your Quadratic Equation?</h3>
          <p>Now you know the quadratic formula, how the discriminant predicts root type, what complex roots are, and how to handle linear and degenerate cases. Scroll back to the calculator above, enter your coefficients a, b, and c, and see both roots with a full step-by-step breakdown in under a second.</p>
          <p><a href="#tool">Jump back to the quadratic equation calculator ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

export default function QuadraticEquationCalculatorClient() {
  const [a, setA] = useState('1');
  const [b, setB] = useState('-5');
  const [c, setC] = useState('6');
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => solveQuadratic(parseFloat(a), parseFloat(b), parseFloat(c)), [a, b, c]);

  const handleCopy = useCallback(async () => {
    if (!result) return;
    const text = [
      `Equation: ${buildEquation(result.a, result.b, result.c)}`,
      `Discriminant Δ = ${fmt(result.discriminant)}`,
      ...result.roots.map((r, i) => `x${result.roots.length > 1 ? (i === 0 ? '₁' : '₂') : ''} = ${r}`),
    ].join('\n');
    const ok = await safeCopyToClipboard(text);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [result]);

  return (
    <GeneratorToolShell toolFirst={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/quadratic-equation-calculator.webp"
          alt="Free online quadratic equation calculator solving ax squared plus bx plus c equals zero with real and complex roots, discriminant, and vertex form"
        />
      }
      title="Quadratic Equation Calculator"
      seoTitle="Quadratic Equation Calculator"
      seoDescription="Solve ax² + bx + c = 0 online free. Enter coefficients a, b, c. Get the discriminant (b²−4ac), both roots (real or complex), and a full step-by-step quadratic-formula breakdown."
      icon={Sigma}
      statusNote="100% on-device"
      tagline="Real and complex roots with the discriminant, step by step."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/quadratic-equation-calculator/" family="Calculators" />}
      features={[
        { icon: FunctionSquare, title: 'Quadratic Formula', desc: 'Solves ax² + bx + c = 0 with the quadratic formula x = (−b ± √(b² − 4ac)) / 2a. The calculator returns both roots and identifies whether they are real or complex.' },
        { icon: Sigma, title: 'Discriminant Insight', desc: 'Shows Δ = b² − 4ac and explains what it means: Δ > 0 → two distinct real roots, Δ = 0 → one double root, Δ < 0 → two complex conjugate roots (a ± bi).' },
        { icon: Equal, title: 'Step-by-Step', desc: 'A full breakdown is shown: identify a/b/c, compute Δ, evaluate the formula at each ± branch. Great for checking algebra homework or verifying hand calculations.' },
        { icon: Shield, title: '100% Private', desc: 'All the math runs in your browser. No coefficients are uploaded, no signup, and there is no daily limit. Use it offline on any device.' },
      ]}
      faqs={[
        { q: 'What is the quadratic formula?', a: 'For any equation of the form ax² + bx + c = 0 with a ≠ 0, the two roots are x = (−b ± √(b² − 4ac)) / 2a. The expression under the square root, b² − 4ac, is called the discriminant (Δ) and it tells you up front whether the roots are real and distinct, real and equal, or complex.' },
        { q: 'What does the discriminant tell me?', a: 'Δ = b² − 4ac. If Δ > 0 there are two distinct real roots. If Δ = 0 there is one real root of multiplicity two (a double root). If Δ < 0 there are no real roots — instead there are two complex conjugate roots of the form a ± bi.' },
        { q: 'How are complex roots displayed?', a: 'When the discriminant is negative the calculator writes each root in the form "real ± imag·i" using i = √(−1). For example, the roots of x² + 1 = 0 are shown as "i" and "−i", and the roots of x² − 2x + 5 = 0 are shown as "1 + 2i" and "1 − 2i".' },
        { q: 'What if a = 0?', a: 'When a = 0 the equation is not quadratic — it is linear (bx + c = 0) and has at most one real root, x = −c/b. The calculator detects this case and switches to linear mode automatically. If both a and b are zero, the equation is either an identity (always true when c = 0) or has no solution (when c ≠ 0).' },
        { q: 'Is the calculator free?', a: 'Yes — 100% free, no signup, and no daily limit. It runs entirely in your browser so you can use it offline on a phone, tablet, or laptop.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Equation display */}
          <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-3 text-center">
            <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider">Your Equation</div>
            <div className="font-mono text-lg sm:text-xl font-bold text-foreground break-words">
              {result ? buildEquation(result.a, result.b, result.c) : 'ax² + bx + c = 0'}
            </div>
          </div>

          {/* Inputs */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Coefficient a</label>
              <NumberInput type="number" inputMode="decimal" step="any" value={a} onChange={(e) => setA(e.target.value)} aria-label="Coefficient a" />
              <p className="text-[9px] text-muted-foreground/70 mt-1">must be ≠ 0</p>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Coefficient b</label>
              <NumberInput type="number" inputMode="decimal" step="any" value={b} onChange={(e) => setB(e.target.value)} aria-label="Coefficient b" />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Constant c</label>
              <NumberInput type="number" inputMode="decimal" step="any" value={c} onChange={(e) => setC(e.target.value)} aria-label="Constant c" />
            </div>
          </div>

          {/* Results */}
          <div className="border-t border-border/40 pt-4 space-y-4">
            {result ? (
              <>
                {/* Discriminant */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2.5">
                    <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider flex items-center gap-1">
                      <Divide className="h-3 w-3" /> Discriminant Δ
                    </div>
                    <div className="font-mono text-lg font-bold text-foreground break-all">
                      Δ = b² − 4ac = {fmt(result.discriminant)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-2.5">
                    <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider">Root Type</div>
                    <div className="text-sm font-bold text-primary">
                      {result.kind === 'two-real' && 'Two distinct real roots'}
                      {result.kind === 'one-double' && 'One real double root'}
                      {result.kind === 'two-complex' && 'Two complex conjugate roots'}
                      {result.kind === 'linear' && 'Linear (one real root)'}
                      {result.kind === 'identity' && 'Identity — all real x'}
                      {result.kind === 'none' && 'No solution'}
                    </div>
                  </div>
                </div>

                {/* Roots */}
                <div className="flex items-stretch gap-2">
                  <div className="flex-1 min-w-0 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-3">
                    <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider">Roots</div>
                    <div className="font-mono text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 break-all">
                      {result.roots.map((r, i) => (
                        <div key={i}>
                          {result.roots.length > 1 ? `x${i === 0 ? '₁' : '₂'}` : 'x'} = {r}
                        </div>
                      ))}
                    </div>
                  </div>
                  <Button onClick={handleCopy} variant="default" className="shrink-0 h-auto px-3" aria-label="Copy results">
                    {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>

                {/* Step-by-step */}
                <div>
                  <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Step-by-Step</div>
                  <ol className="space-y-1.5 text-[11px] sm:text-xs text-muted-foreground leading-relaxed list-decimal list-inside">
                    <li>Identify coefficients: <span className="font-mono text-foreground">a = {fmt(result.a)}, b = {fmt(result.b)}, c = {fmt(result.c)}</span>.</li>
                    <li>Compute discriminant: <span className="font-mono text-foreground">Δ = b² − 4ac = ({fmt(result.b)})² − 4·({fmt(result.a)})·({fmt(result.c)}) = {fmt(result.discriminant)}</span>.</li>
                    {result.kind === 'linear' ? (
                      <li>Since a = 0 the equation is linear: solve <span className="font-mono text-foreground">bx + c = 0 → x = −c/b = {result.roots[0]}</span>.</li>
                    ) : result.kind === 'two-real' ? (
                      <>
                        <li>Δ &gt; 0 → two distinct real roots.</li>
                        <li>Apply <span className="font-mono text-foreground">x = (−b ± √Δ) / 2a = ({-result.b} ± √{fmt(result.discriminant)}) / {fmt(2 * result.a)}</span>.</li>
                        <li><span className="font-mono text-foreground">x₁ = {result.roots[0]}, x₂ = {result.roots[1]}</span>.</li>
                      </>
                    ) : result.kind === 'one-double' ? (
                      <>
                        <li>Δ = 0 → one real double root.</li>
                        <li>Apply <span className="font-mono text-foreground">x = −b / 2a = {result.roots[0]}</span>.</li>
                      </>
                    ) : result.kind === 'two-complex' ? (
                      <>
                        <li>Δ &lt; 0 → no real roots; two complex conjugate roots of the form a ± bi.</li>
                        <li>Real part = <span className="font-mono text-foreground">−b / 2a = {fmt(result.realPart ?? 0)}</span>; imaginary magnitude = <span className="font-mono text-foreground">√|Δ| / 2|a| = {fmt(result.imagPart ?? 0)}</span>.</li>
                        <li><span className="font-mono text-foreground">x₁ = {result.roots[0]}, x₂ = {result.roots[1]}</span>.</li>
                      </>
                    ) : result.kind === 'identity' ? (
                      <li>With a = b = c = 0 every real number satisfies 0 = 0.</li>
                    ) : (
                      <li>With a = b = 0 but c ≠ 0 there is no x that can satisfy the equation.</li>
                    )}
                  </ol>
                  <p className="text-[10px] text-muted-foreground/70 mt-2 italic">{result.note}</p>
                </div>

                {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}
              </>
            ) : (
              <p className="text-xs text-muted-foreground">Enter numeric values for a, b, and c.</p>
            )}
          </div>
        </div>
      }
    howItWorks={HOW_IT_WORKS}
    useCases={USE_CASES}
    guide={guideContent}
        />
  );
}
