'use client';

import { useState, useMemo, useCallback } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Button } from '@/components/ui/button';
import { NumberInput } from '@/components/ui/number-input';
import { FunctionSquare, Shield, Sigma, Copy, Check, Equal, Divide, Calculator } from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { ChartLabel, GrowthLineChart, CHART_SIGNAL } from '@/components/shared/ToolCharts';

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

export default function QuadraticEquationCalculatorClient() {
  const [a, setA] = useState('1');
  const [b, setB] = useState('-5');
  const [c, setC] = useState('6');
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => solveQuadratic(parseFloat(a), parseFloat(b), parseFloat(c)), [a, b, c]);

  // Presentation-only: vertex coordinates of the parabola (for the stat card).
  const vertex = (() => {
    if (!result || result.a === 0) return null;
    const x = -result.b / (2 * result.a);
    return { x, y: result.a * x * x + result.b * x + result.c };
  })();

  // Presentation-only: 60 evenly spaced samples of y = a·x² + b·x + c across a
  // window centered on the vertex (or the linear root), scaled to the root spread.
  const parabola = (() => {
    if (!result || result.kind === 'identity' || result.kind === 'none') return null;
    const va = result.a;
    const vb = result.b;
    const vc = result.c;
    let cx: number;
    let half: number;
    if (va !== 0) {
      cx = -vb / (2 * va); // vertex x
      const rootHalf = result.kind === 'two-real'
        ? Math.abs(result.rootValues[0] - result.rootValues[1]) / 2
        : Math.sqrt(Math.abs(result.discriminant)) / (2 * Math.abs(va));
      half = Math.max(rootHalf * 2.5, 1.5);
      half = Math.min(half, Math.max(Math.abs(cx) * 3, 1e4)); // clip to a sane window
    } else {
      if (vb === 0) return null;
      cx = -vc / vb; // linear root
      half = Math.max(Math.abs(cx) * 0.75, 2);
    }
    const N = 60;
    const points: number[] = new Array(N);
    const xMin = cx - half;
    const dx = (half * 2) / (N - 1);
    for (let i = 0; i < N; i++) {
      const x = xMin + i * dx;
      points[i] = va * x * x + vb * x + vc;
    }
    return points;
  })();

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
    <GeneratorToolShell toolFirst={true} bareTool={true}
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
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                {/* Equation display */}
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3 text-center">
                  <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider">Your Equation</div>
                  <div className="font-mono text-lg sm:text-xl font-bold text-foreground break-words">
                    {result ? buildEquation(result.a, result.b, result.c) : 'ax² + bx + c = 0'}
                  </div>
                </div>

                {/* Inputs */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Coefficient a</label>
                    <NumberInput type="number" inputMode="decimal" step="any" value={a} onChange={(e) => setA(e.target.value)} aria-label="Coefficient a" />
                    <p className="text-[9px] text-muted-foreground/70 mt-1">must be ≠ 0</p>
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Coefficient b</label>
                    <NumberInput type="number" inputMode="decimal" step="any" value={b} onChange={(e) => setB(e.target.value)} aria-label="Coefficient b" />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Constant c</label>
                    <NumberInput type="number" inputMode="decimal" step="any" value={c} onChange={(e) => setC(e.target.value)} aria-label="Constant c" />
                  </div>
                </div>

                {result ? (
                  <>
                    {/* Live stat cards */}
                    <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Discriminant Δ = b² − 4ac</div>
                        <div className="mt-0.5 text-base sm:text-lg font-bold text-signal tabular-nums break-all">
                          {fmt(result.discriminant)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Root Type</div>
                        <div className="mt-0.5 text-sm sm:text-base font-bold text-primary leading-snug">
                          {result.kind === 'two-real' && 'Two distinct real roots'}
                          {result.kind === 'one-double' && 'One real double root'}
                          {result.kind === 'two-complex' && 'Two complex conjugate roots'}
                          {result.kind === 'linear' && 'Linear (one real root)'}
                          {result.kind === 'identity' && 'Identity — all real x'}
                          {result.kind === 'none' && 'No solution'}
                        </div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Vertex (x, y)</div>
                        <div className="mt-0.5 text-sm sm:text-base font-bold text-foreground tabular-nums break-all">
                          {vertex ? `(${fmt(vertex.x)}, ${fmt(vertex.y)})` : '—'}
                        </div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Real Roots</div>
                        <div className="mt-0.5 text-sm sm:text-base font-bold text-foreground tabular-nums break-all">
                          {result.kind === 'two-real' ? `x₁ = ${result.roots[0]}, x₂ = ${result.roots[1]}` : result.kind === 'linear' || result.kind === 'one-double' ? `x = ${result.roots[0]}` : result.roots[0]}
                        </div>
                      </div>
                    </div>

                    {/* Roots — copyable display */}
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
                    {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}

                    {/* Note */}
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      {result.note} The <span className="font-bold text-foreground">live parabola</span> on the right crosses <span className="font-bold text-foreground">y = 0</span> exactly at the real roots.
                    </p>
                  </>
                ) : (
                  <p className="border-t border-border pt-4 text-xs text-muted-foreground">Enter numeric values for a, b, and c.</p>
                )}
              </div>
            </div>

            {/* RIGHT — live parabola graph */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {parabola ? (
                <GrowthLineChart
                  points={parabola}
                  color={CHART_SIGNAL}
                  formatY={(n) => fmt(n)}
                  xLabels={['x min', 'x max']}
                  baselineZero={false}
                  ariaLabel="Live parabola of the entered quadratic equation"
                />
              ) : (
                <div className="rounded-lg border border-dashed border-border/60 px-4 py-8 text-center text-xs text-muted-foreground">
                  Type numeric coefficients a, b, and c to draw the live parabola.
                </div>
              )}
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit a, b, or c — 60 sampled points of y = a·x² + b·x + c across a window around the vertex and roots.
              </p>
            </div>
          </div>

          {/* Step-by-step — full width */}
          {result && (
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Step-by-Step</ChartLabel>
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
            </div>
          )}
        </div>
      }
    howItWorks={HOW_IT_WORKS}
        />
  );
}
