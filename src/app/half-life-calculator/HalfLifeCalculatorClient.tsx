'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_PRIMARY, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Atom, Hourglass, TrendingDown, FunctionSquare } from '@/components/shared/sprite-icons';

/**
 * Half-Life Calculator — solves any variable of N = N₀ · (1/2)^(t/h). Pure JS.
 *
 *   remaining amount : N  = N₀ · (1/2)^(t/h)          (given N₀, h, t)
 *   elapsed time     : t  = h · log₂(N₀/N)            (given N₀, N, h)
 *   half-life        : h  = t · log₂(N₀/N)            (given N₀, N, t)
 *
 * Also reports: half-lives elapsed (t/h), decay constant λ = ln2/h,
 * percent remaining (N/N₀), and reduction factor (N₀/N).
 * Guards: N₀ > 0, h > 0, t ≥ 0, N > 0, N ≤ N₀ — invalid → red state / "—".
 */

type SolveFor = 'remaining' | 'time' | 'halflife';

const SOLVE_OPTIONS: { value: SolveFor; label: string }[] = [
  { value: 'remaining', label: 'Remaining amount N (from N₀, h, t)' },
  { value: 'time', label: 'Elapsed time t (from N₀, N, h)' },
  { value: 'halflife', label: 'Half-life h (from N₀, N, t)' },
];

const UNITS = ['years', 'days', 'hours', 'minutes', 'seconds'] as const;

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

type HlResult =
  | { ok: false; bad: string[]; reason?: 'increase' | 'same' }
  | {
      ok: true;
      kind: SolveFor;
      value: number;
      halfLives: number;
      lambda: number;
      percentRemaining: number;
      reductionFactor: number;
      N0: number;
      Nfinal: number;
      note: string;
    };

interface Props {
  faqs: { q: string; a: string }[];
}

export default function HalfLifeCalculatorClient({ faqs }: Props) {
  const [solveFor, setSolveFor] = useState<SolveFor>('remaining');
  const [n0Str, setN0Str] = useState('100');
  const [hStr, setHStr] = useState('5');
  const [tStr, setTStr] = useState('10');
  const [nStr, setNStr] = useState('25');
  const [unit, setUnit] = useState<string>('years');

  const result = useMemo<HlResult>(() => {
    const N0 = num(n0Str);
    const H = num(hStr);
    const T = num(tStr);
    const N = num(nStr);
    const bad: string[] = [];
    if (N0 === null || N0 <= 0) bad.push('initial amount N₀');

    if (solveFor === 'remaining') {
      if (H === null || H <= 0) bad.push('half-life h');
      if (T === null || T < 0) bad.push('elapsed time t');
      if (bad.length) return { ok: false, bad };
      const value = N0 * Math.pow(0.5, T / H);
      const halfLives = T / H;
      return {
        ok: true,
        kind: 'remaining',
        value,
        halfLives,
        lambda: Math.LN2 / H,
        percentRemaining: (value / N0) * 100,
        reductionFactor: N0 / value,
        N0,
        Nfinal: value,
        note: `N = N₀ × (1/2)^(t/h) = ${fmt(N0)} × (1/2)^(${fmt(T)} ÷ ${fmt(H)}) = ${fmt(value)} — after ${fmt(halfLives)} half-lives the amount has halved ${fmt(halfLives)} times.`,
      };
    }

    if (solveFor === 'time') {
      if (H === null || H <= 0) bad.push('half-life h');
      if (N === null || N <= 0) bad.push('remaining amount N');
      if (bad.length) return { ok: false, bad };
      if (N > N0) return { ok: false, bad, reason: 'increase' };
      const value = H * (Math.log(N0 / N) / Math.LN2);
      const halfLives = H > 0 ? value / H : 0;
      return {
        ok: true,
        kind: 'time',
        value,
        halfLives,
        lambda: Math.LN2 / H,
        percentRemaining: (N / N0) * 100,
        reductionFactor: N0 / N,
        N0,
        Nfinal: N,
        note: `t = h × log₂(N₀/N) = ${fmt(H)} × log₂(${fmt(N0)} ÷ ${fmt(N)}) = ${fmt(value)} ${unit} — ${fmt(halfLives)} half-lives reduce ${fmt(N0)} to ${fmt(N)}.`,
      };
    }

    // halflife
    if (T === null || T <= 0) bad.push('elapsed time t');
    if (N === null || N <= 0) bad.push('remaining amount N');
    if (bad.length) return { ok: false, bad };
    if (N === N0) return { ok: false, bad: [], reason: 'same' };
    if (N > N0) return { ok: false, bad: [], reason: 'increase' };
    const value = T / (Math.log(N0 / N) / Math.LN2);
    const halfLives = value > 0 ? T / value : 0;
    return {
      ok: true,
      kind: 'halflife',
      value,
      halfLives,
      lambda: Math.LN2 / value,
      percentRemaining: (N / N0) * 100,
      reductionFactor: N0 / N,
      N0,
      Nfinal: N,
      note: `h = t ÷ log₂(N₀/N) = ${fmt(T)} ÷ log₂(${fmt(N0)} ÷ ${fmt(N)}) = ${fmt(value)} ${unit} — each ${fmt(value)} ${unit} the amount halves again.`,
    };
  }, [solveFor, n0Str, hStr, tStr, nStr, unit]);

  const resultLabel =
    result.ok && result.kind === 'remaining'
      ? 'Remaining Amount N'
      : result.ok && result.kind === 'time'
        ? 'Elapsed Time t'
        : 'Half-Life h';
  const resultUnit = result.ok && result.kind === 'remaining' ? '' : result.ok ? ` ${unit}` : '';
  const valueSuffix = result.ok && result.kind === 'remaining' ? ` of ${fmt(result.N0)} initially` : '';

  const badField = (label: string) =>
    !result.ok && result.bad.includes(label) ? ' border-red-500/60 focus-visible:ring-red-500' : '';

  const chartRows = result.ok
    ? [1, 2, 3, 4, 5].map((k) => ({
        label: `${k} half-life${k > 1 ? 's' : ''}`,
        value: result.N0 * Math.pow(0.5, k),
        formatted: fmt(result.N0 * Math.pow(0.5, k)),
        color: result.halfLives > 0 && k === Math.round(result.halfLives) ? CHART_SIGNAL : CHART_PRIMARY,
      }))
    : [];

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Half-Life Calculator"
      seoTitle="Half-Life Calculator"
      seoDescription="Exponential decay solver: remaining amount, elapsed time, or half-life, with λ and half-lives elapsed."
      icon={Atom}
      statusNote="100% on-device"
      tagline="Solve remaining amount, elapsed time, or half-life from any exponential decay pair."
      features={[
        {
          icon: Atom,
          title: 'Solve Any Variable',
          desc: 'Three modes: remaining amount from t and h, elapsed time from N₀ and N, or the half-life itself from a before/after pair — the input panel adapts to each.',
        },
        {
          icon: Hourglass,
          title: 'Half-Lives Elapsed',
          desc: 'Every result reports t/h — how many times the amount halved — alongside the percent remaining and the reduction factor (N₀/N).',
        },
        {
          icon: FunctionSquare,
          title: 'Decay Constant λ',
          desc: 'Shows λ = ln 2 / h in per-year (or per-day/hour) units, bridging the halving view and the continuous N₀·e^(−λt) form.',
        },
        {
          icon: TrendingDown,
          title: 'Decay Bar Chart',
          desc: 'A live chart of the amount after each of the first five half-lives; the bar matching your elapsed half-lives is highlighted.',
        },
      ]}
      faqs={faqs}
      howItWorks={[
        {
          icon: Hourglass,
          title: '1. Choose What to Solve For',
          desc: 'Pick remaining amount, elapsed time, or half-life — the fields you do not need disappear from the panel.',
        },
        {
          icon: TrendingDown,
          title: '2. Enter the Known Values',
          desc: 'Give the initial amount plus the other two quantities; everything must be positive, and the remaining amount cannot exceed the initial.',
        },
        {
          icon: FunctionSquare,
          title: '3. Read the Result',
          desc: 'The answer appears large with its unit, alongside half-lives elapsed, decay constant λ, and the after-each-half-life decay chart.',
        },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Solve-for + unit */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="hl-solve">Solve For</label>
                  <Select value={solveFor} onValueChange={(v) => setSolveFor(v as SolveFor)}>
                    <SelectTrigger id="hl-solve" className={inputCls} aria-label="Variable to solve for">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SOLVE_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className={labelCls} htmlFor="hl-unit">Time Unit</label>
                  <Select value={unit} onValueChange={setUnit}>
                    <SelectTrigger id="hl-unit" className={inputCls} aria-label="Time unit">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {UNITS.map((u) => (
                        <SelectItem key={u} value={u}>{u}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Quantity inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="hl-n0">Initial Amount N₀</label>
                  <NumberInput id="hl-n0" type="number" inputMode="decimal" step="any" value={n0Str} onChange={(e) => setN0Str(e.target.value)} className={inputCls + badField('initial amount N₀')} />
                </div>
                {solveFor !== 'halflife' && (
                  <div>
                    <label className={labelCls} htmlFor="hl-h">Half-life h ({unit})</label>
                    <NumberInput id="hl-h" type="number" inputMode="decimal" step="any" value={hStr} onChange={(e) => setHStr(e.target.value)} className={inputCls + badField('half-life h')} />
                    <p className="mt-1 text-[9px] text-muted-foreground/70">time for the amount to halve</p>
                  </div>
                )}
                {solveFor !== 'time' && (
                  <div>
                    <label className={labelCls} htmlFor="hl-t">Elapsed Time t ({unit})</label>
                    <NumberInput id="hl-t" type="number" inputMode="decimal" step="any" value={tStr} onChange={(e) => setTStr(e.target.value)} className={inputCls + badField('elapsed time t')} />
                  </div>
                )}
                {solveFor !== 'remaining' && (
                  <div>
                    <label className={labelCls} htmlFor="hl-n">Remaining Amount N</label>
                    <NumberInput id="hl-n" type="number" inputMode="decimal" step="any" value={nStr} onChange={(e) => setNStr(e.target.value)} className={inputCls + badField('remaining amount N')} />
                  </div>
                )}
              </div>

              {/* Invalid state */}
              {result && !result.ok && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">
                    {result.bad.length > 0
                      ? `Enter a valid positive number for: ${result.bad.join(', ')}.`
                      : result.reason === 'increase'
                        ? 'The remaining amount cannot exceed the initial amount — decay only goes down.'
                        : 'Remaining equals initial, so the pair carries no half-life information — enter a different remaining amount.'}
                  </p>
                </div>
              )}

              {/* Result */}
              {result && result.ok && (
                <>
                  {/* Primary result */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{resultLabel}</div>
                    <div className="font-mono text-3xl sm:text-4xl font-bold leading-none text-foreground break-all">
                      {fmt(result.value)}
                      <span className="text-base font-semibold text-muted-foreground">{resultUnit}</span>
                    </div>
                    <div className="mt-1.5 text-[11px] text-muted-foreground">{valueSuffix}</div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Half-Lives Elapsed</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmt(result.halfLives, 4)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Decay Constant λ</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(result.lambda)}</div>
                      <div className="text-[9px] text-muted-foreground/70">per {unit}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">% Remaining</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(result.percentRemaining, 3)}%</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Reduction Factor</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">× {fmt(result.reductionFactor, 4)}</div>
                    </div>
                  </div>

                  {/* Note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {result.note} The continuous form uses <span className="font-bold text-foreground">λ = ln 2 / h = {fmt(result.lambda)} per {unit}</span> with{' '}
                    <span className="font-bold text-signal">N = N₀·e^(−λt)</span>.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — decay-per-half-life bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {result.ok ? (
                <CompareBars
                  ariaLabel={`Amount remaining after each of the first five half-lives: ${chartRows.map((r) => `${r.label} — ${r.formatted}`).join(', ')}`}
                  rows={chartRows}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                  Enter the known quantities to plot the amount remaining after each of the first five half-lives.
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Bars show the initial amount halved 1–5 times — the bar matching your elapsed half-lives is highlighted.
            </p>
          </div>
        </div>
      }
    />
  );
}
