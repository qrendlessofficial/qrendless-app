'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_MUTED } from '@/components/shared/ToolCharts';
import { BarChart3, TrendingUp, Percent, Sigma } from '@/components/shared/sprite-icons';

/**
 * Average Return Calculator.
 *
 * Parse a list of yearly percentage returns (comma/space separated, non-numbers skipped).
 *   arithmetic mean   = (Σ r_i) / n
 *   geometric mean    = (Π (1 + r_i/100))^(1/n) − 1   (×100)
 *   cumulative growth = $10,000 × Π (1 + r_i/100)
 *   std deviation     = population σ = sqrt( Σ (r_i − mean)² / n )
 */

function fmtPct(n: number, digits = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(digits)}%`;
}

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n);
}

interface Props { faqs: { q: string; a: string }[] }

export default function AverageReturnClient({ faqs }: Props) {
  const [returnsText, setReturnsText] = useState<string>('10, -3, 25, 8, 15');

  const calc = useMemo(() => {
    const tokens = returnsText.split(/[\s,;]+/).filter((t) => t.length > 0);
    const returns: number[] = [];
    for (const t of tokens) {
      const v = parseFloat(t);
      if (!isNaN(v) && isFinite(v)) returns.push(v);
    }
    const n = returns.length;
    if (n === 0) {
      return { returns, n, arith: NaN, geo: NaN, growthFactor: NaN, finalValue: NaN, sd: NaN, drag: NaN };
    }
    const sum = returns.reduce((a, b) => a + b, 0);
    const arith = sum / n;
    const growthFactor = returns.reduce((acc, r) => acc * (1 + r / 100), 1);
    // growthFactor === 0 (a −100% year) is well-defined: geo = −100%, final = $0.
    // Only a NEGATIVE factor (return below −100%) is undefined → NaN → UI shows "—".
    const geo = growthFactor >= 0 ? (Math.pow(growthFactor, 1 / n) - 1) * 100 : NaN;
    const finalValue = growthFactor >= 0 ? 10000 * growthFactor : NaN;
    const variance = returns.reduce((acc, r) => acc + (r - arith) * (r - arith), 0) / n;
    const sd = Math.sqrt(variance);
    const drag = isFinite(geo) ? arith - geo : NaN;
    return { returns, n, arith, geo, growthFactor, finalValue, sd, drag };
  }, [returnsText]);

  const hasResults = calc.n > 0;
  const hasGrowth = isFinite(calc.geo);
  const showDragWarning = hasGrowth && isFinite(calc.arith) && calc.arith > calc.geo && calc.drag > 0.0005;

  const chartRows = calc.returns.slice(0, 40).map((r, i) => ({
    label: `Year ${i + 1}`,
    value: r,
    formatted: `${r > 0 ? '+' : ''}${r.toFixed(2)}%`,
    color: r >= 0 ? CHART_SIGNAL : CHART_MUTED,
  }));

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Average Return Calculator"
      seoTitle="Average Return Calculator"
      seoDescription="Paste yearly returns and get the arithmetic mean, geometric (compounded) mean, standard deviation, and what $10,000 grows to."
      icon={BarChart3}
      statusNote="100% on-device"
      tagline="Arithmetic vs geometric mean of any return series — see the volatility drag."
      features={[
        { icon: BarChart3, title: 'Two Averages, One Box', desc: 'Paste returns in any format — "10, -3, 25" or one per line. Non-numeric tokens are skipped, so you can paste straight from a spreadsheet column with headers.' },
        { icon: TrendingUp, title: 'Compounded Result in Dollars', desc: 'See exactly what a $10,000 starting balance becomes over the whole period, not just an abstract percentage — growth factor applied multiplicatively.' },
        { icon: Percent, title: 'Volatility Drag Warning', desc: 'A live chip flags when the arithmetic mean overstates the compounded return, and quantifies the gap in percentage points per year.' },
        { icon: Sigma, title: 'Population Standard Deviation', desc: 'Get the swing of your yearly returns around the mean in percentage points — the quick risk yardstick behind the drag warning.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: TrendingUp, title: '1. Paste Your Returns', desc: 'Type or paste yearly returns as percentages — commas, spaces, or new lines all work. Negative years like -3 are handled natively.' },
        { icon: Percent, title: '2. Read Both Averages', desc: 'The arithmetic mean shows raw outperformance; the geometric mean shows what actually compounds. The chip between them measures the drag.' },
        { icon: Sigma, title: '3. Judge Risk vs Reward', desc: 'Compare the standard deviation against the geometric mean — a σ larger than the mean means highly erratic compounding.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div>
                <label htmlFor="ar-returns" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Yearly Returns (% per year, comma or space separated)
                </label>
                <Input
                  id="ar-returns"
                  type="text"
                  inputMode="text"
                  value={returnsText}
                  onChange={(e) => setReturnsText(e.target.value)}
                  placeholder="10, -3, 25, 8, 15"
                  className="h-11 text-sm font-mono"
                  aria-describedby="ar-returns-hint"
                />
                <p id="ar-returns-hint" className="mt-1.5 text-[11px] text-muted-foreground">
                  {calc.n === 0
                    ? 'Enter at least one return to compute results.'
                    : `${calc.n} year${calc.n > 1 ? 's' : ''} parsed — non-numeric tokens are ignored.`}
                </p>
              </div>

              {!hasResults ? (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <BarChart3 className="mx-auto h-6 w-6 text-muted-foreground/50" aria-hidden="true" />
                  <p className="mt-2 text-[12px] text-muted-foreground">Waiting for a return series…</p>
                </div>
              ) : (
                <>
                  {/* Big stats: arithmetic vs geometric */}
                  <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Arithmetic Mean</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.arith)}</div>
                      <div className="text-[9px] text-muted-foreground/70">simple average</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Geometric Mean</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtPct(calc.geo)}</div>
                      <div className="text-[9px] text-muted-foreground/70">compounded (CAGR-style)</div>
                    </div>
                  </div>

                  {showDragWarning && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-[12px] leading-relaxed text-amber-500" role="status">
                      <span className="font-bold">Volatility drag:</span> the arithmetic mean overstates compounded growth by{' '}
                      <span className="font-bold tabular-nums">{fmtPct(calc.drag)}</span> per year — losses compound harder than equal-sized gains.
                    </div>
                  )}

                  {/* Final value + std dev */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">$10,000 Becomes</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{hasGrowth ? fmtUSD(calc.finalValue) : '—'}</div>
                      <div className="text-[9px] text-muted-foreground/70">over {calc.n} years</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Std Deviation</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.sd)}</div>
                      <div className="text-[9px] text-muted-foreground/70">population σ of the series</div>
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Over <span className="font-bold text-foreground">{calc.n}</span> years the series compounds at{' '}
                    <span className="font-bold text-signal">{fmtPct(calc.geo)}</span> per year, turning{' '}
                    <span className="font-bold text-foreground">$10,000</span> into{' '}
                    <span className="font-bold text-signal">{hasGrowth ? fmtUSD(calc.finalValue) : '—'}</span> — a{' '}
                    <span className="font-bold text-foreground">{hasGrowth ? `${((calc.growthFactor - 1) * 100).toFixed(1)}%` : '—'}</span> cumulative move.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {chartRows.length > 0 ? (
                <div className="max-h-96 overflow-y-auto pr-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-1.5">
                  <CompareBars
                    ariaLabel={`Horizontal bar chart of yearly returns: ${calc.returns.map((r) => `${r > 0 ? 'plus' : 'minus'} ${Math.abs(r).toFixed(1)} percent`).join(', ')}`}
                    rows={chartRows}
                  />
                </div>
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <TrendingUp className="mx-auto h-6 w-6 text-muted-foreground/50" aria-hidden="true" />
                  <p className="mt-2 text-[12px] text-muted-foreground">Bars appear as soon as you type a return.</p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Bars scale against your strongest year — loss years render as empty bars with the exact negative figure shown beside them.
            </p>
          </div>
        </div>
      }
    />
  );
}
