'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, DonutChart, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { Activity, Landmark, TrendingUp, Sigma } from '@/components/shared/sprite-icons';

/**
 * GDP Calculator.
 *   Expenditure approach: GDP = C + I + G + (X − M)      [all $B]
 *     net exports NX = X − M;  per capita = GDP × 10⁹ ÷ (population × 10⁶)
 *     real GDP = nominal ÷ deflator × 100
 *   Growth rate: growth % = (GDP₂ ÷ GDP₁ − 1) × 100
 */

type Mode = 'expenditure' | 'growth';

interface Props { faqs: { q: string; a: string }[] }

function fmtB(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  const abs = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  return `${sign}$${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(abs)}B`;
}

function fmtUSD(n: number, d = 0): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
}

const HOW_IT_WORKS = [
  { icon: Landmark, title: '1. Choose the Mode', desc: 'Work from the expenditure components (C, I, G, X, M) or enter two years of GDP to measure growth.' },
  { icon: Activity, title: '2. Enter the Components', desc: 'Type spending in billions of dollars — add a population for per-capita GDP and a deflator to convert nominal to real.' },
  { icon: TrendingUp, title: '3. Read GDP and Shares', desc: 'See headline GDP, net exports, per-capita value, and the real-GDP figure, with each component\'s share drawn in the ring.' },
];

export default function GdpCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<Mode>('expenditure');

  // Expenditure inputs ($B).
  const [c, setC] = useState<number>(14000);
  const [i, setI] = useState<number>(4500);
  const [g, setG] = useState<number>(3800);
  const [x, setX] = useState<number>(2500);
  const [m, setM] = useState<number>(3100);
  const [pop, setPop] = useState<number>(330); // millions
  const [deflator, setDeflator] = useState<number>(105);

  // Growth inputs ($B).
  const [g1, setG1] = useState<number>(21000);
  const [g2, setG2] = useState<number>(21700);

  const calc = useMemo(() => {
    if (mode === 'expenditure') {
      const nx = x - m;
      const gdp = c + i + g + nx;
      const perCapita = pop > 0 ? (gdp * 1e9) / (pop * 1e6) : NaN;
      const real = deflator > 0 ? (gdp / deflator) * 100 : NaN;
      const valid = gdp !== 0;
      return {
        mode,
        gdp, nx, perCapita, real,
        valid,
        growth: NaN, growthAbs: NaN,
        centerValue: gdp >= 1000 ? `$${fmtNumSafe(gdp / 1000)}T` : fmtB(gdp),
        note: (
          <>
            <span className="font-bold text-signal">{fmtB(gdp)}</span> nominal ÷ deflator{' '}
            <span className="font-bold text-foreground">{fmtNumSafe(deflator, 0)}</span> × 100 ={' '}
            <span className="font-bold text-foreground">{fmtB(real)}</span> real GDP in base-year dollars — the gap is measured price inflation.
          </>
        ),
      };
    }
    const ok = g1 > 0;
    const growth = ok ? ((g2 / g1) - 1) * 100 : NaN;
    return {
      mode,
      gdp: NaN, nx: NaN, perCapita: NaN, real: NaN,
      valid: ok,
      growth, growthAbs: g2 - g1,
      centerValue: ok ? `${fmtNumSafe(growth, 2)}%` : '—',
      note: (
        <>
          <span className="font-bold text-signal">{fmtB(g2)}</span> ÷{' '}
          <span className="font-bold text-foreground">{fmtB(g1)}</span> − 1 × 100 ={' '}
          <span className="font-bold text-foreground">{fmtNumSafe(growth, 2)}%</span> growth — {fmtB(Math.abs(g2 - g1))} {g2 >= g1 ? 'added' : 'lost'} year over year.
        </>
      ),
    };
  }, [mode, c, i, g, x, m, pop, deflator, g1, g2]);

  const numField = (id: string, label: string, value: number, setter: (n: number) => void) => (
    <div>
      <label htmlFor={id} className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">{label}</label>
      <NumberInput
        id={id}
        type="number" inputMode="decimal" step="100"
        value={isFinite(value) ? value : ''}
        onChange={(e) => setter(e.target.value === '' ? 0 : parseFloat(e.target.value))}
        className="h-11 text-sm"
      />
    </div>
  );

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="GDP Calculator"
      seoTitle="GDP Calculator"
      seoDescription="GDP from C + I + G + (X − M) with net exports, per-capita, real-vs-nominal deflator, and year-over-year growth in one place."
      icon={Activity}
      statusNote="100% on-device"
      tagline="The expenditure approach to GDP, solved live in billions of dollars."
      features={[
        { icon: Activity, title: 'Expenditure Approach', desc: 'GDP = C + I + G + (X − M) with a live net-exports stat — the exact identity from macro textbooks, computed as you type.' },
        { icon: Landmark, title: 'Nominal → Real', desc: 'Enter a GDP deflator (105 by default) and the calculator deflates nominal GDP to base-year dollars so price changes stop masquerading as growth.' },
        { icon: TrendingUp, title: 'Growth Rate Mode', desc: 'Two years of GDP in, annual growth percent out — 21,000 → 21,700 computes as +3.33% with the absolute change shown alongside.' },
        { icon: Sigma, title: 'Per-Capita Included', desc: 'Add a population in millions (330 by default) and see output per person instantly — the headline number everyone actually quotes.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mode */}
              <div>
                <label htmlFor="gc-mode" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Mode</label>
                <Select value={mode} onValueChange={(v) => setMode(v === 'growth' ? 'growth' : 'expenditure')}>
                  <SelectTrigger id="gc-mode" className="h-11 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expenditure">Expenditure approach — C + I + G + NX</SelectItem>
                    <SelectItem value="growth">Growth rate — two years of GDP</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {mode === 'expenditure' ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {numField('gc-c', 'Consumption C ($B)', c, setC)}
                    {numField('gc-i', 'Investment I ($B)', i, setI)}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {numField('gc-g', 'Government G ($B)', g, setG)}
                    {numField('gc-x', 'Exports X ($B)', x, setX)}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {numField('gc-m', 'Imports M ($B)', m, setM)}
                    {numField('gc-pop', 'Population (millions)', pop, setPop)}
                  </div>

                  {/* Results */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Nominal GDP</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtB(calc.gdp)}</div>
                      <div className="text-[9px] text-muted-foreground/70">C + I + G + (X − M)</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Net Exports</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtB(calc.nx)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{calc.nx < 0 ? 'trade deficit' : calc.nx > 0 ? 'trade surplus' : 'balanced'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Per Capita</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.perCapita)}</div>
                      <div className="text-[9px] text-muted-foreground/70">GDP ÷ population</div>
                    </div>
                  </div>

                  {/* Real vs nominal deflator card */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 p-3.5">
                    <div className="mb-1.5 flex items-baseline justify-between gap-2">
                      <label htmlFor="gc-def" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Real vs Nominal — GDP Deflator</label>
                      <NumberInput
                        id="gc-def"
                        type="number" inputMode="decimal" step="1" min={0}
                        value={isFinite(deflator) ? deflator : ''}
                        onChange={(e) => setDeflator(e.target.value === '' ? 0 : parseFloat(e.target.value))}
                        className="h-9 w-28 text-center text-sm font-semibold"
                      />
                    </div>
                    <p className="text-[12px] leading-relaxed text-muted-foreground">{calc.note}</p>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {numField('gc-g1', 'GDP Year 1 ($B)', g1, setG1)}
                    {numField('gc-g2', 'GDP Year 2 ($B)', g2, setG2)}
                  </div>

                  {/* Results */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Growth Rate</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtNumSafe(calc.growth, 2)}%</div>
                      <div className="text-[9px] text-muted-foreground/70">(g₂ ÷ g₁ − 1) × 100</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Absolute Change</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtB(calc.growthAbs)}</div>
                      <div className="text-[9px] text-muted-foreground/70">year 2 − year 1</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Ratio</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{g1 > 0 ? `×${fmtNumSafe(g2 / g1, 4)}` : '—'}</div>
                      <div className="text-[9px] text-muted-foreground/70">g₂ ÷ g₁</div>
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {calc.note}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {mode === 'expenditure' ? (
                <DonutChart
                  ariaLabel={`Donut chart of GDP components: consumption ${fmtB(c)}, investment ${fmtB(i)}, government spending ${fmtB(g)}, and net exports ${fmtB(calc.nx)}; total GDP ${fmtB(calc.gdp)}`}
                  segments={[
                    { label: 'Consumption C', value: isFinite(c) ? Math.max(0, c) : 0, formatted: fmtB(c), color: CHART_INK },
                    { label: 'Investment I', value: isFinite(i) ? Math.max(0, i) : 0, formatted: fmtB(i), color: CHART_SIGNAL },
                    { label: 'Government G', value: isFinite(g) ? Math.max(0, g) : 0, formatted: fmtB(g), color: CHART_PRIMARY },
                    { label: 'Net exports NX', value: isFinite(calc.nx) ? Math.max(0, calc.nx) : 0, formatted: fmtB(calc.nx), color: CHART_MUTED },
                  ]}
                  centerLabel="Nominal GDP"
                  centerValue={calc.centerValue}
                />
              ) : (
                <CompareBars
                  ariaLabel={`Bar chart comparing GDP in year one (${fmtB(g1)}) and year two (${fmtB(g2)}), a ${fmtNumSafe(calc.growth, 2)} percent change`}
                  rows={[
                    { label: 'Year 1', value: isFinite(g1) ? Math.max(0, g1) : 0, formatted: fmtB(g1), color: CHART_INK },
                    { label: 'Year 2', value: isFinite(g2) ? Math.max(0, g2) : 0, formatted: fmtB(g2), color: CHART_SIGNAL },
                  ]}
                />
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              {mode === 'expenditure'
                ? 'Updates live as you edit — when net exports are negative (a trade deficit) the ring shows the domestic components C + I + G only; add the −NX figure back to reach total GDP.'
                : 'Updates live as you edit — the bars compare the two years directly, so a contraction shows as a shorter Year 2 bar.'}
            </p>
          </div>
        </div>
      }
    />
  );
}

function fmtNumSafe(n: number, d = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
}
