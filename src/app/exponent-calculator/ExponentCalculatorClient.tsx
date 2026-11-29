'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { FunctionSquare, Sigma, Hash, Calculator } from '@/components/shared/sprite-icons';

/**
 * Exponent Calculator — powers and n-th roots.
 *   Power : result = base^exp          (Math.pow, guarded)
 *   Root  : result = base^(1/n)        (sign trick for real odd roots of negatives)
 * Guards: 0^negative → undefined; negative base with fractional exponent → not real;
 *         overflow beyond ~1.8e308 → undefined. Printed with 12 significant digits.
 */

type Mode = 'power' | 'root';

const fmtBig = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 12 });

function fmtNum(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { maximumSignificantDigits: 6 }).format(n);
}

const LAWS = [
  { formula: 'b^m × b^n = b^(m+n)', desc: 'multiplying powers adds the exponents' },
  { formula: 'b^m ÷ b^n = b^(m−n)', desc: 'dividing powers subtracts the exponents' },
  { formula: '(b^m)^n = b^(m·n)', desc: 'a power of a power multiplies exponents' },
  { formula: 'b^0 = 1', desc: 'any nonzero base to the zero power is 1' },
  { formula: 'b^(−n) = 1 / b^n', desc: 'negative exponents are reciprocals' },
  { formula: 'b^(1/n) = n-th root of b', desc: 'fractional exponents are roots' },
];

interface Props { faqs: { q: string; a: string }[] }

export default function ExponentCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<Mode>('power');
  const [base, setBase] = useState<number>(2);
  const [exp, setExp] = useState<number>(10);
  const [n, setN] = useState<number>(2);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const v = parseFloat(s);
    return isNaN(v) ? 0 : v;
  };

  const calc = useMemo(() => {
    const b = base;
    const e = mode === 'power' ? exp : 1 / n;
    const invalid = (msg: string) => ({ ok: false, result: NaN, msg, expr: '' });

    if (!isFinite(b) || !isFinite(exp) || !isFinite(n)) return invalid('Enter finite numbers.');

    if (mode === 'power') {
      if (b === 0 && exp < 0) return invalid('0 raised to a negative power is undefined — it means dividing by zero.');
      if (b < 0 && !Number.isInteger(exp)) return invalid('A negative base with a fractional exponent is not a real number.');
      const result = Math.pow(b, exp);
      if (isNaN(result)) return invalid('That combination has no real-number result.');
      if (!isFinite(result)) return invalid('The result overflows the 64-bit float range — try smaller inputs.');
      return { ok: true, result, msg: '', expr: `${fmtNum(b)} ^ ${fmtNum(exp)}` };
    }

    // Root mode: b^(1/n)
    if (n === 0) return invalid('The 0th root is undefined — no exponent turns a base into your number via 1/0.');
    if (b === 0 && n < 0) return invalid('0 to a negative power is undefined — the n-th root of 0 needs a positive index.');
    if (b < 0) {
      if (Number.isInteger(n) && n % 2 !== 0) {
        // Real odd root of a negative — sign trick.
        const result = -Math.pow(-b, 1 / n);
        if (!isFinite(result)) return invalid('The result overflows the 64-bit float range — try smaller inputs.');
        return { ok: true, result, msg: '', expr: `${fmtNum(b)} ^ (1/${fmtNum(n)})` };
      }
      return invalid(Number.isInteger(n)
        ? 'An even root of a negative number is not a real number.'
        : 'A negative base with a fractional root index is not a real number.');
    }
    const result = Math.pow(b, 1 / n);
    if (isNaN(result)) return invalid('That combination has no real-number result.');
    if (!isFinite(result)) return invalid('The result overflows the 64-bit float range — try smaller inputs.');
    return { ok: true, result, msg: '', expr: `${fmtNum(b)} ^ (1/${fmtNum(n)})` };
  }, [mode, base, exp, n]);

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Exponent Calculator"
      seoTitle="Exponent Calculator"
      seoDescription="Powers of any base — decimals, negatives, and n-th roots — with real-number guards and exponent laws."
      icon={FunctionSquare}
      statusNote="100% on-device"
      tagline="Raise any base to any power — decimals, negatives, and roots included."
      features={[
        { icon: FunctionSquare, title: 'Decimals & Negatives', desc: 'Exponents accept any value — 2^0.5 for square roots, 2^−10 for reciprocals, (−2)^7 for signed powers — with proper real-number guards.' },
        { icon: Sigma, title: 'Laws Baked In', desc: 'The side panel lists the exponent laws (b^m · b^n = b^(m+n) and friends) so you can sanity-check why each answer came out the way it did.' },
        { icon: Hash, title: 'n-th Root Mode', desc: 'Flip to root mode to solve b^(1/n): cube roots, fourth roots, any index — including real odd roots of negatives like the cube root of −27 = −3.' },
        { icon: Calculator, title: '12-Significant-Digit Output', desc: 'Results print with up to 12 significant digits in clean thousands grouping — precise enough to paste straight into a report.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: FunctionSquare, title: '1. Enter the Base', desc: 'Type the number being raised — negative bases are supported for integer exponents.' },
        { icon: Hash, title: '2. Enter the Exponent', desc: 'Any decimal or negative exponent works; or switch to root mode and set the root index n.' },
        { icon: Sigma, title: '3. Read the Result', desc: 'The value appears instantly with up to 12 significant digits — invalid real-number cases are flagged, never guessed.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + result */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mode toggle */}
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Operation</div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={mode === 'power' ? 'default' : 'secondary'}
                    className="h-9 text-xs font-semibold"
                    aria-pressed={mode === 'power'}
                    onClick={() => setMode('power')}
                  >Power (b^e)</Button>
                  <Button
                    type="button"
                    variant={mode === 'root' ? 'default' : 'secondary'}
                    className="h-9 text-xs font-semibold"
                    aria-pressed={mode === 'root'}
                    onClick={() => setMode('root')}
                  >n-th root of base</Button>
                </div>
              </div>

              {/* Base */}
              <div>
                <label htmlFor="exp-base" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Base</label>
                <NumberInput
                  id="exp-base" type="number" inputMode="decimal" step="any"
                  value={base || ''}
                  onChange={(e) => setBase(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="2"
                />
              </div>

              {/* Exponent or root index */}
              {mode === 'power' ? (
                <div>
                  <label htmlFor="exp-exponent" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Exponent (decimals & negatives OK)</label>
                  <NumberInput
                    id="exp-exponent" type="number" inputMode="decimal" step="any"
                    value={exp || ''}
                    onChange={(e) => setExp(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="10"
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="exp-n" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Root Index n (2 = square root)</label>
                  <NumberInput
                    id="exp-n" type="number" inputMode="decimal" step="any"
                    value={n || ''}
                    onChange={(e) => setN(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="2"
                  />
                </div>
              )}

              {/* Result */}
              {calc.ok ? (
                <div className="rounded-lg border border-border/40 bg-muted/30 px-4 py-4">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Result</div>
                  <div className="mt-1 break-all text-3xl sm:text-4xl font-bold text-signal tabular-nums">{fmtBig.format(calc.result)}</div>
                  <div className="mt-1 font-mono text-[11px] text-muted-foreground">{calc.expr} = {fmtBig.format(calc.result)}</div>
                </div>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[13px] font-semibold text-red-500">{calc.msg}</p>
                  <p className="mt-1 text-[12px] text-red-500/80">Result: —</p>
                </div>
              )}

              {/* Interpretation note */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                {mode === 'power' ? (
                  <>
                    Any nonzero base to the <span className="font-bold text-foreground">0</span> power is <span className="font-bold text-foreground">1</span> — so{' '}
                    <span className="font-mono font-bold text-foreground">b^0 = 1</span> — and{' '}
                    <span className="font-bold text-foreground">b^1 is just b</span>. Negative exponents flip to a fraction:{' '}
                    <span className="font-mono font-bold text-signal">2^−10 = 1/1,024</span>.
                  </>
                ) : (
                  <>
                    The n-th root is the inverse of a power: <span className="font-mono font-bold text-signal">8^(1/3) = 2</span> because{' '}
                    <span className="font-mono font-bold text-foreground">2³ = 8</span>. This tool computes the root as{' '}
                    <span className="font-mono font-bold text-foreground">base^(1/n)</span>, with real odd roots of negatives supported.
                  </>
                )}
              </p>
            </div>
          </div>

          {/* RIGHT — laws of exponents card (no chart; keeps the two-column balance) */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Laws of Exponents</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center">
              <div className="space-y-2.5">
                {LAWS.map((law) => (
                  <div key={law.formula} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5">
                    <div className="font-mono text-xs font-bold text-foreground">{law.formula}</div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">{law.desc}</div>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Every result on the left follows from these laws — combine them to simplify almost any power expression by hand.
            </p>
          </div>
        </div>
      }
    />
  );
}
