'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Sigma, FunctionSquare, Hash, Calculator } from '@/components/shared/sprite-icons';

/**
 * Log Calculator — logarithm in any base via the change-of-base formula.
 *   result = ln(number) / ln(base) = Math.log(number) / Math.log(base)
 * Domain guards: number > 0; base > 0 and base ≠ 1. Result shown to 6 decimals.
 */

type BaseMode = '10' | 'e' | '2' | 'custom';

function fmtNum(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { maximumSignificantDigits: 8 }).format(n);
}

const IDENTITIES = [
  { formula: 'log_b(xy) = log_b(x) + log_b(y)', desc: 'products inside a log become sums' },
  { formula: 'log_b(x/y) = log_b(x) − log_b(y)', desc: 'quotients become differences' },
  { formula: 'log_b(x^n) = n · log_b(x)', desc: 'exponents come out front' },
  { formula: 'log_b(1) = 0,  log_b(b) = 1', desc: 'the two anchor values' },
  { formula: 'log_b(x) = ln(x) / ln(b)', desc: 'change of base — what this tool computes' },
  { formula: 'b^(log_b(x)) = x', desc: 'logs undo exponentials' },
];

interface Props { faqs: { q: string; a: string }[] }

export default function LogCalculatorClient({ faqs }: Props) {
  const [num, setNum] = useState<number>(100);
  const [baseMode, setBaseMode] = useState<BaseMode>('10');
  const [customBase, setCustomBase] = useState<number>(10);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const base = baseMode === '10' ? 10 : baseMode === 'e' ? Math.E : baseMode === '2' ? 2 : customBase;

  const baseLabel = baseMode === '10' ? 'log₁₀' : baseMode === 'e' ? 'ln' : baseMode === '2' ? 'log₂' : `log(${fmtNum(base)})`;
  const baseStr = baseMode === 'e' ? 'e' : fmtNum(base);

  const calc = useMemo(() => {
    const x = num;
    const b = base;
    if (!isFinite(x) || !isFinite(b)) return { ok: false, result: NaN, msg: 'Enter finite numbers.' };
    if (x <= 0) return { ok: false, result: NaN, msg: 'Log is undefined for numbers ≤ 0 — only positive values have real logarithms.' };
    if (b <= 0) return { ok: false, result: NaN, msg: 'The log base must be positive.' };
    if (b === 1) return { ok: false, result: NaN, msg: 'Log base 1 is undefined — 1 raised to any power is always 1, so no exponent can reach your number.' };
    return { ok: true, result: Math.log(x) / Math.log(b), msg: '' };
  }, [num, base]);

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Log Calculator"
      seoTitle="Log Calculator"
      seoDescription="Logarithms in any base — 10, natural log (ln), 2, or custom — with clear domain guards."
      icon={Sigma}
      statusNote="100% on-device"
      tagline="Logarithms in any base — 10, e, 2, or custom — with the identities beside you."
      features={[
        { icon: Sigma, title: 'Any Base, One Field', desc: 'Pick base 10, e, or 2 with one tap, or enter any custom base — even 0.5 — and the change-of-base math handles it.' },
        { icon: FunctionSquare, title: 'ln and log₂ Shortcuts', desc: 'The two most-used bases in science and computing are one click away — no remembering that ln means base e.' },
        { icon: Hash, title: 'Hard Domain Guards', desc: 'Non-positive numbers, base 1, and base 0 are caught with clear explanations instead of a silent NaN — log\'s real domain is enforced.' },
        { icon: Calculator, title: 'Identities Panel', desc: 'The log laws — products to sums, powers out front, change of base — sit beside the result so you can verify manipulations by hand.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Hash, title: '1. Enter the Number', desc: 'Type any positive value — 100, 0.5, or your own data point.' },
        { icon: Sigma, title: '2. Choose the Base', desc: 'Tap 10, e, or 2 — or pick Custom and enter any positive base other than 1.' },
        { icon: Calculator, title: '3. Read the Exponent', desc: 'The result is the power that turns the base into your number — six decimals, no rounding surprises.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + result */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Number */}
              <div>
                <label htmlFor="log-number" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Number (must be &gt; 0)</label>
                <NumberInput
                  id="log-number" type="number" inputMode="decimal" step="any"
                  value={num || ''}
                  onChange={(e) => setNum(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="100"
                />
              </div>

              {/* Base select */}
              <div>
                <label htmlFor="log-base" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Base</label>
                <Select value={baseMode} onValueChange={(v) => setBaseMode(v as BaseMode)}>
                  <SelectTrigger id="log-base" className="h-11 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">Base 10 — common log</SelectItem>
                    <SelectItem value="e">Base e — natural log (ln)</SelectItem>
                    <SelectItem value="2">Base 2 — binary log</SelectItem>
                    <SelectItem value="custom">Custom base</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Custom base input */}
              {baseMode === 'custom' && (
                <div>
                  <label htmlFor="log-custom-base" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Custom Base (&gt; 0, ≠ 1)</label>
                  <NumberInput
                    id="log-custom-base" type="number" inputMode="decimal" step="any"
                    value={customBase || ''}
                    onChange={(e) => setCustomBase(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="2.5"
                  />
                </div>
              )}

              {/* Result */}
              {calc.ok ? (
                <div className="rounded-lg border border-border/40 bg-muted/30 px-4 py-4">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Result</div>
                  <div className="mt-1 break-all text-3xl sm:text-4xl font-bold text-signal tabular-nums">{calc.result.toFixed(6)}</div>
                  <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                    {baseLabel}({fmtNum(num)}) = {calc.result.toFixed(6)} — because {baseStr}^{calc.result.toFixed(6)} = {fmtNum(Math.pow(base, calc.result))}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[13px] font-semibold text-red-500">{calc.msg}</p>
                  <p className="mt-1 text-[12px] text-red-500/80">Result: —</p>
                </div>
              )}

              {/* Summary note */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                A logarithm is the <span className="font-bold text-foreground">inverse of an exponential</span>: this result is the exponent you must raise{' '}
                <span className="font-bold text-foreground">{baseStr}</span> to, to get{' '}
                <span className="font-bold text-signal">{fmtNum(num)}</span>. Computed as{' '}
                <span className="font-mono font-bold text-signal">ln(x) / ln(b)</span> — the change-of-base formula.
              </p>
            </div>
          </div>

          {/* RIGHT — log identities card (no chart; keeps the two-column balance) */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Log Identities</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center">
              <div className="space-y-2.5">
                {IDENTITIES.map((id) => (
                  <div key={id.formula} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5">
                    <div className="font-mono text-xs font-bold text-foreground">{id.formula}</div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">{id.desc}</div>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Every identity follows from one fact — a logarithm answers &quot;the base, to what power, gives this number?&quot;
            </p>
          </div>
        </div>
      }
    />
  );
}
