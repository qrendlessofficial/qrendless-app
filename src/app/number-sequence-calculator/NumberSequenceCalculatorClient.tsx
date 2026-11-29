'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_PRIMARY, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { ListOrdered, Hash, Sigma, TrendingUp } from '@/components/shared/sprite-icons';

/**
 * Number Sequence Calculator — pure JS, no math libraries.
 *
 * Arithmetic    : aₙ = a₁ + (n−1)d        Sₙ = n(2a₁ + (n−1)d)/2
 * Geometric     : aₙ = a₁ · r^(n−1)       Sₙ = a₁(rⁿ − 1)/(r − 1); r = 1 → Sₙ = a₁·n
 * Fibonacci-like: t₁ = a, t₂ = b, tₙ = tₙ₋₁ + tₙ₋₂ (looped, sum accumulated)
 *
 * Every value is guarded against NaN/Infinity → em-dash "—".
 * Chips are capped at 30 terms; the chart plots the first 10.
 */

type SeqMode = 'arithmetic' | 'geometric' | 'fibonacci';

const SEQ_OPTIONS: { value: SeqMode; label: string }[] = [
  { value: 'arithmetic', label: 'Arithmetic — add a common difference' },
  { value: 'geometric', label: 'Geometric — multiply by a common ratio' },
  { value: 'fibonacci', label: 'Fibonacci-like — sum the previous two' },
];

const SUBS = ['₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉', '₁₀'];

function num(s: string): number | null {
  const t = s.trim();
  if (t === '' || !Number.isFinite(Number(t))) return null;
  return Number(t);
}

function fmt(n: number, dp = 6): string {
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (Number.isInteger(n) && abs < 1e15) return n.toLocaleString('en-US');
  if (abs !== 0 && (abs < 1e-6 || abs >= 1e15)) return n.toExponential(4);
  return n.toFixed(dp).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

type SeqResult =
  | { ok: false; reason: 'n' | 'terms' }
  | { ok: true; chips: number[]; truncated: boolean; overflow: boolean; nth: number; sum: number; n: number; note: string };

interface Props {
  faqs: { q: string; a: string }[];
}

export default function NumberSequenceCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<SeqMode>('arithmetic');
  const [firstStr, setFirstStr] = useState('2');
  const [stepStr, setStepStr] = useState('3');
  const [secondStr, setSecondStr] = useState('1');
  const [nStr, setNStr] = useState('10');

  const result = useMemo<SeqResult>(() => {
    const n = num(nStr);
    if (n === null || !Number.isInteger(n) || n < 1 || n > 1000) {
      return { ok: false, reason: 'n' };
    }
    if (mode === 'fibonacci') {
      const a = num(firstStr);
      const b = num(secondStr);
      if (a === null || b === null) return { ok: false, reason: 'terms' };
      const terms: number[] = [];
      let x = a;
      let y = b;
      for (let k = 1; k <= n; k++) {
        if (k === 1) terms.push(a);
        else if (k === 2) terms.push(b);
        else {
          const next = x + y;
          x = y;
          y = next;
          terms.push(next);
        }
      }
      const sum = terms.reduce((s, v) => s + v, 0);
      const nth = terms[terms.length - 1];
      return {
        ok: true,
        chips: terms.slice(0, 30),
        truncated: n > 30,
        overflow: !Number.isFinite(sum) || !Number.isFinite(nth),
        nth,
        sum,
        n,
        note: `tₙ = tₙ₋₁ + tₙ₋₂ · with t₁ = ${fmt(a)} and t₂ = ${fmt(b)}: t${n} = ${fmt(nth)} and the partial sum S${n} = ${fmt(sum)}.`,
      };
    }
    const a = num(firstStr);
    const r = num(stepStr);
    if (a === null || r === null) return { ok: false, reason: 'terms' };
    const chips: number[] = [];
    let overflow = false;
    for (let k = 0; k < Math.min(n, 30); k++) {
      const t = mode === 'geometric' ? a * Math.pow(r, k) : a + k * r;
      if (!Number.isFinite(t)) {
        overflow = true;
        break;
      }
      chips.push(t);
    }
    const nth = mode === 'geometric' ? a * Math.pow(r, n - 1) : a + (n - 1) * r;
    const sum =
      mode === 'geometric'
        ? r === 1
          ? a * n
          : (a * (Math.pow(r, n) - 1)) / (r - 1)
        : (n * (2 * a + (n - 1) * r)) / 2;
    const note =
      mode === 'arithmetic'
        ? `aₙ = a₁ + (n−1)d = ${fmt(a)} + (${n} − 1) × ${fmt(r)} = ${fmt(nth)} · Sₙ = n(2a₁ + (n−1)d)/2 = ${fmt(sum)}.`
        : `aₙ = a₁·r^(n−1) = ${fmt(a)} × ${fmt(r)}^${n - 1} = ${fmt(nth)} · Sₙ = a₁(rⁿ−1)/(r−1) = ${fmt(sum)}${r === 1 ? ' (r = 1 → Sₙ = a₁·n)' : ''}.`;
    return { ok: true, chips, truncated: n > chips.length, overflow, nth, sum, n, note };
  }, [mode, firstStr, stepStr, secondStr, nStr]);

  const stepLabel = mode === 'arithmetic' ? 'Common Difference d' : mode === 'geometric' ? 'Common Ratio r' : 'Second Term t₂';
  const stepHint = mode === 'arithmetic' ? 'added to each term' : mode === 'geometric' ? 'multiplies each term' : 'second starting value';
  const sym = mode === 'fibonacci' ? 't' : 'a';

  const chartRows = result.ok
    ? result.chips.slice(0, 10).map((v, i) => ({
        label: `${sym}${SUBS[i] ?? i + 1}`,
        value: v,
        formatted: fmt(v),
        color: i === Math.min(result.chips.length, 10) - 1 ? CHART_SIGNAL : CHART_PRIMARY,
      }))
    : [];
  const hasNegative = chartRows.some((r) => r.value < 0);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Number Sequence Calculator"
      seoTitle="Number Sequence Calculator"
      seoDescription="Generate arithmetic, geometric, and Fibonacci-like sequences with every term, the nth term, and the partial sum."
      icon={ListOrdered}
      statusNote="100% on-device"
      tagline="Terms, nth term, and partial sum for arithmetic, geometric, and Fibonacci-like sequences."
      features={[
        {
          icon: ListOrdered,
          title: 'Three Sequence Families',
          desc: 'Arithmetic (aₙ = a₁ + (n−1)d), geometric (aₙ = a₁·rⁿ⁻¹), and Fibonacci-like (tₙ = tₙ₋₁ + tₙ₋₂). Switch modes without losing your term count.',
        },
        {
          icon: Sigma,
          title: 'Exact Closed-Form Sums',
          desc: 'Partial sums use Sₙ = n(2a₁+(n−1)d)/2 and a₁(rⁿ−1)/(r−1) — no loop drift, and the r = 1 degenerate case falls back to a₁·n.',
        },
        {
          icon: Hash,
          title: 'nth Term + Term Chips',
          desc: 'The first 30 terms render as chips for a quick eyeball check while aₙ and Sₙ are computed for the full n you request (up to 1,000 terms).',
        },
        {
          icon: TrendingUp,
          title: 'Live Term Chart',
          desc: 'The first 10 term values plot as bars that move as you type — watch arithmetic grow linearly while geometric growth explodes.',
        },
      ]}
      faqs={faqs}
      howItWorks={[
        {
          icon: Hash,
          title: '1. Pick a Sequence Type',
          desc: 'Choose arithmetic, geometric, or Fibonacci-like — the input labels change to match (common difference, common ratio, or second term).',
        },
        {
          icon: Sigma,
          title: '2. Enter Starting Values & n',
          desc: 'Type the first term (plus difference/ratio, or the second term) and how many terms you want — any whole number from 1 to 1,000.',
        },
        {
          icon: TrendingUp,
          title: '3. Read nth Term & Partial Sum',
          desc: 'Terms appear as chips with aₙ and Sₙ computed live; the chart plots the first 10 values so you can see the shape of growth.',
        },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Sequence type */}
              <div>
                <label className={labelCls} htmlFor="seq-type">Sequence Type</label>
                <Select value={mode} onValueChange={(v) => setMode(v as SeqMode)}>
                  <SelectTrigger id="seq-type" className={inputCls} aria-label="Sequence type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SEQ_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelCls} htmlFor="seq-first">{mode === 'fibonacci' ? 'First Term t₁' : 'First Term a₁'}</label>
                  <NumberInput id="seq-first" type="number" inputMode="decimal" step="any" value={firstStr} onChange={(e) => setFirstStr(e.target.value)} className={inputCls} />
                </div>
                {mode !== 'fibonacci' ? (
                  <div>
                    <label className={labelCls} htmlFor="seq-step">{stepLabel}</label>
                    <NumberInput id="seq-step" type="number" inputMode="decimal" step="any" value={stepStr} onChange={(e) => setStepStr(e.target.value)} className={inputCls} />
                    <p className="mt-1 text-[9px] text-muted-foreground/70">{stepHint}</p>
                  </div>
                ) : (
                  <div>
                    <label className={labelCls} htmlFor="seq-second">Second Term t₂</label>
                    <NumberInput id="seq-second" type="number" inputMode="decimal" step="any" value={secondStr} onChange={(e) => setSecondStr(e.target.value)} className={inputCls} />
                    <p className="mt-1 text-[9px] text-muted-foreground/70">second starting value</p>
                  </div>
                )}
                <div>
                  <label className={labelCls} htmlFor="seq-n">Number of Terms n</label>
                  <NumberInput id="seq-n" type="number" inputMode="numeric" step="1" min="1" max="1000" value={nStr} onChange={(e) => setNStr(e.target.value)} className={inputCls} />
                  <p className="mt-1 text-[9px] text-muted-foreground/70">1 – 1,000</p>
                </div>
              </div>

              {/* Invalid state */}
              {result && !result.ok && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">
                    {result.reason === 'n'
                      ? 'Enter a whole number of terms between 1 and 1,000.'
                      : 'Enter valid numbers for the starting term(s) above.'}
                  </p>
                </div>
              )}

              {/* Result */}
              {result && result.ok && (
                <>
                  {/* Sequence chips */}
                  <div className="border-t border-border pt-4">
                    <div className="mb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Sequence Terms {result.truncated ? `(first 30 of ${result.n.toLocaleString('en-US')})` : `(${result.n})`}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {result.chips.map((v, i) => (
                        <span
                          key={i}
                          className="rounded-md border border-border/60 bg-muted/40 px-2 py-1 font-mono text-xs font-semibold tabular-nums text-foreground"
                          title={`${sym}${SUBS[i] ?? i + 1} = ${fmt(v)}`}
                        >
                          {fmt(v)}
                        </span>
                      ))}
                      {result.truncated && (
                        <span className="rounded-md border border-dashed border-border/60 px-2 py-1 font-mono text-xs text-muted-foreground">
                          +{(result.n - result.chips.length).toLocaleString('en-US')} more
                        </span>
                      )}
                    </div>
                    {result.overflow && (
                      <p className="mt-2 text-[11px] font-semibold text-red-500">
                        Later terms exceed the numeric range (±1.8 × 10³⁰⁸) and are shown as —.
                      </p>
                    )}
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">nth Term {sym}ₙ</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmt(result.nth)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Partial Sum Sₙ</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(result.sum)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Mean of Terms</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(result.sum / result.n)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Terms (n)</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{result.n.toLocaleString('en-US')}</div>
                    </div>
                  </div>

                  {/* Formula note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {result.note}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live term chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {result.ok && chartRows.length > 0 ? (
                <CompareBars
                  ariaLabel={`First ${chartRows.length} term values of the sequence: ${chartRows.map((r) => `${r.label} = ${r.formatted}`).join(', ')}`}
                  rows={chartRows}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                  {result.ok
                    ? 'The first term already overflows the numeric range — reduce the starting values or ratio to plot terms.'
                    : 'Enter a valid sequence to plot its first 10 terms.'}
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars compare the first 10 term values, with the latest term highlighted
              {hasNegative ? '. Negative values show zero-width bars' : ''}.
            </p>
          </div>
        </div>
      }
    />
  );
}
