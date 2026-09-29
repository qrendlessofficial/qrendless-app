'use client';

import { useState, useMemo, useCallback } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import {
  Divide, Calculator, Shield, Zap, AlertTriangle, Copy, Check,
} from 'lucide-react';

/**
 * Fraction Calculator — 100% browser-based, pure JS math.
 * Add / subtract / multiply / divide two fractions.
 * Outputs the simplified fraction + decimal, with the step shown.
 * Division by zero (zero denominator or zero divisor) is surfaced as an error.
 */

type Op = '+' | '-' | '*' | '/';

interface Frac { num: number; den: number; }

/** Greatest common divisor (Euclidean algorithm) — handles negatives & 0. */
function gcd(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { [a, b] = [b, a % b]; }
  return a || 1;
}

/** Simplify a fraction (and normalize the sign to the numerator). */
function simplify(f: Frac): Frac {
  if (f.den === 0) return f; // caller handles zero-denom error
  const g = gcd(f.num, f.den);
  let num = f.num / g;
  let den = f.den / g;
  if (den < 0) { num = -num; den = -den; }
  return { num, den };
}

function formatFrac(f: Frac): string {
  if (f.den === 1) return `${f.num}`;
  if (f.num === 0) return '0';
  return `${f.num}/${f.den}`;
}

function compute(a: Frac, b: Frac, op: Op): { result?: Frac; step: string; error?: string } {
  if (a.den === 0 || isNaN(a.num) || isNaN(a.den)) return { step: '', error: 'The first fraction has a zero denominator. A fraction cannot have zero in the denominator.' };
  if (b.den === 0 || isNaN(b.num) || isNaN(b.den)) return { step: '', error: 'The second fraction has a zero denominator. A fraction cannot have zero in the denominator.' };

  const aStr = formatFrac(a);
  const bStr = formatFrac(b);
  const opSymbol = op === '*' ? '×' : op === '/' ? '÷' : op;

  let resultNum: number;
  let resultDen: number;
  let stepDetail: string;

  switch (op) {
    case '+':
    case '-': {
      // Common denominator: a.num*b.den ± b.num*a.den over a.den*b.den
      const sign = op === '+' ? 1 : -1;
      resultNum = a.num * b.den + sign * b.num * a.den;
      resultDen = a.den * b.den;
      stepDetail = `Common denominator: ${a.den} × ${b.den} = ${resultDen}. ${a.num}×${b.den} ${opSymbol} ${b.num}×${a.den} = ${resultNum}.`;
      break;
    }
    case '*': {
      resultNum = a.num * b.num;
      resultDen = a.den * b.den;
      stepDetail = `Multiply straight across: ${a.num}×${b.num} = ${resultNum}, ${a.den}×${b.den} = ${resultDen}.`;
      break;
    }
    case '/': {
      if (b.num === 0) return { step: '', error: 'Cannot divide by zero. The second fraction (the divisor) equals 0.' };
      // a/b ÷ c/d = a*d / b*c
      resultNum = a.num * b.den;
      resultDen = a.den * b.num;
      stepDetail = `Invert the second fraction and multiply: ${a.num}×${b.den} = ${resultNum}, ${a.den}×${b.num} = ${resultDen}.`;
      break;
    }
  }

  const simplified = simplify({ num: resultNum, den: resultDen });
  const step = `${aStr} ${opSymbol} ${bStr} = ${formatFrac({ num: resultNum, den: resultDen })}${(simplified.num !== resultNum || simplified.den !== resultDen) ? ` = ${formatFrac(simplified)} (simplified)` : ''}`;
  return { result: simplified, step: step + ' ' + stepDetail };
}

export default function FractionCalculatorClient() {
  const [n1, setN1] = useState('1');
  const [d1, setD1] = useState('2');
  const [n2, setN2] = useState('1');
  const [d2, setD2] = useState('3');
  const [op, setOp] = useState<Op>('+');
  const [copied, setCopied] = useState(false);

  const a: Frac = useMemo(() => ({
    num: parseInt(n1, 10),
    den: parseInt(d1, 10),
  }), [n1, d1]);
  const b: Frac = useMemo(() => ({
    num: parseInt(n2, 10),
    den: parseInt(d2, 10),
  }), [n2, d2]);

  const { result, step, error } = useMemo(() => compute(a, b, op), [a, b, op]);

  const decimal = result ? (result.num / result.den) : NaN;

  const handleCopy = useCallback(async () => {
    if (!result) return;
    const text = `${formatFrac(result)} (${decimal.toFixed(6).replace(/\.?0+$/, '')})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* ignore */ }
  }, [result, decimal]);

  return (
    <GeneratorToolShell toolFirst={true}
      title="Fraction Calculator"
      seoTitle="Fraction Calculator"
      seoDescription="Add, subtract, multiply, and divide fractions online. Get a simplified fraction result plus the decimal value, with the step-by-step working shown. Handles division by zero. 100% browser-based, no signup."
      features={[
        { icon: Divide, title: 'All Four Operations', desc: 'Add (+), subtract (−), multiply (×), and divide (÷) two fractions. Each fraction is entered as a numerator and denominator separately.' },
        { icon: Calculator, title: 'Auto-Simplification', desc: 'Results are reduced to lowest terms using the Euclidean GCD algorithm. The sign is normalized to the numerator so the denominator is always positive.' },
        { icon: Zap, title: 'Step-by-Step Working', desc: 'The exact arithmetic is shown — common denominators for ±, cross-multiplication for ÷, and straight-across for × — so you can follow how the answer was reached.' },
        { icon: Shield, title: '100% Private', desc: 'All calculation happens in your browser. No fractions are sent to a server, no signup required, and there is no daily limit.' },
      ]}
      faqs={[
        { q: 'How does the fraction calculator simplify results?', a: 'It uses the Euclidean algorithm to find the greatest common divisor (GCD) of the numerator and denominator, then divides both by the GCD. The sign is moved to the numerator so the denominator is always positive.' },
        { q: 'How are addition and subtraction done?', a: 'For a/b ± c/d, the calculator uses the common-denominator method: (a·d ± c·b) / (b·d). It does not require finding the least common multiple — the result is simplified afterwards.' },
        { q: 'How is fraction division handled?', a: 'To divide a/b by c/d, the second fraction is inverted and the two are multiplied: (a·d) / (b·c). If the divisor (the second fraction) equals 0, the calculator shows a "cannot divide by zero" error.' },
        { q: 'What happens if I enter 0 as a denominator?', a: 'A fraction cannot have 0 in the denominator — the calculator shows an error and refuses to compute. This applies to either input fraction, and to the divisor in division.' },
        { q: 'Does it show the decimal value too?', a: 'Yes. Alongside the simplified fraction result, the decimal equivalent is shown to 6 decimal places (trailing zeros removed).' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Inputs */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Fractions</label>
            <div className="flex flex-wrap items-end gap-2 sm:gap-3">
              {/* Fraction 1 */}
              <div className="flex flex-col items-center">
                <Input
                  type="number" inputMode="numeric" value={n1} onChange={(e) => setN1(e.target.value)}
                  className="w-20 sm:w-24 text-center" aria-label="First numerator"
                />
                <div className="h-px w-20 sm:w-24 bg-border my-1" />
                <Input
                  type="number" inputMode="numeric" value={d1} onChange={(e) => setD1(e.target.value)}
                  className="w-20 sm:w-24 text-center" aria-label="First denominator"
                />
              </div>

              {/* Operation */}
              <div className="pb-1">
                <Select value={op} onValueChange={(v) => setOp(v as Op)}>
                  <SelectTrigger className="w-16 justify-center text-base font-bold" aria-label="Operation">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="+">+</SelectItem>
                    <SelectItem value="-">−</SelectItem>
                    <SelectItem value="*">×</SelectItem>
                    <SelectItem value="/">÷</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Fraction 2 */}
              <div className="flex flex-col items-center">
                <Input
                  type="number" inputMode="numeric" value={n2} onChange={(e) => setN2(e.target.value)}
                  className="w-20 sm:w-24 text-center" aria-label="Second numerator"
                />
                <div className="h-px w-20 sm:w-24 bg-border my-1" />
                <Input
                  type="number" inputMode="numeric" value={d2} onChange={(e) => setD2(e.target.value)}
                  className="w-20 sm:w-24 text-center" aria-label="Second denominator"
                />
              </div>

              <div className="pb-2 px-1 text-xl font-bold text-muted-foreground">=</div>
            </div>
          </div>

          {/* Result */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Result</label>
            {error ? (
              <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-3">
                <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                <p className="text-xs text-red-700 dark:text-red-400 font-medium">{error}</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-stretch gap-2">
                  <div className="flex-1 min-w-0 rounded-lg border border-border/60 bg-muted/30 px-3 py-3">
                    <div className="text-xs text-muted-foreground mb-1">Simplified Fraction</div>
                    <div className="font-mono text-xl sm:text-2xl font-bold text-foreground break-all">
                      {result ? formatFrac(result) : '—'}
                    </div>
                  </div>
                  <Button onClick={handleCopy} variant="default" className="shrink-0 h-auto px-3" aria-label="Copy result">
                    {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2.5">
                  <div className="text-[10px] text-muted-foreground mb-0.5">Decimal Value</div>
                  <div className="font-mono text-sm sm:text-base font-semibold text-foreground">
                    {result ? decimal.toFixed(6).replace(/\.?0+$/, '') : '—'}
                  </div>
                </div>
                {step && (
                  <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2.5">
                    <div className="text-[10px] text-muted-foreground mb-1">Step</div>
                    <p className="text-xs text-foreground leading-relaxed font-mono break-words">{step}</p>
                  </div>
                )}
                {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}
              </div>
            )}
          </div>

          {/* Quick preset examples */}
          <div className="border-t border-border/40 pt-4">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Quick Examples</div>
            <div className="flex flex-wrap gap-2">
              {[
                { n1: '1', d1: '2', n2: '1', d2: '3', op: '+' as Op, label: '½ + ⅓' },
                { n1: '3', d1: '4', n2: '2', d2: '3', op: '-' as Op, label: '¾ − ⅔' },
                { n1: '2', d1: '5', n2: '3', d2: '7', op: '*' as Op, label: '⅖ × 3⁄7' },
                { n1: '7', d1: '8', n2: '1', d2: '4', op: '/' as Op, label: '⅞ ÷ ¼' },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => { setN1(p.n1); setD1(p.d1); setN2(p.n2); setD2(p.d2); setOp(p.op); }}
                  className="rounded-md border border-border/40 bg-background px-2.5 py-1.5 text-[11px] font-medium text-foreground hover:bg-muted/40 transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      }
    />
  );
}
