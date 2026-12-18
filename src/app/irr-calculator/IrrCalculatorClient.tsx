'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_INK, CHART_MUTED } from '@/components/shared/ToolCharts';
import { LineChart, Percent, TrendingUp, Scale } from '@/components/shared/sprite-icons';
import { irr, npv } from '@/lib/finance-math';

/**
 * IRR Calculator — yearly cashflows (periodic rate = effective annual rate).
 *
 * Cashflow series: CF₀ = −initialInvestment, CF₁..CF₅ = yearly inflows.
 *   IRR  : r where NPV(r) = 0   (Newton-Raphson + bisection, from finance-math)
 *   NPV  : Σ CF_t / (1 + i)^t at the user's hurdle rate i = hurdle%/100
 * Verdict: IRR > hurdle → project clears the bar.
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n);
}

function fmtPct(n: number, digits = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(digits)}%`;
}

interface Props { faqs: { q: string; a: string }[] }

export default function IrrCalculatorClient({ faqs }: Props) {
  const [initial, setInitial] = useState<number>(100000);
  const [inflows, setInflows] = useState<number[]>([20000, 25000, 30000, 30000, 35000]);
  const [hurdle, setHurdle] = useState<number>(10);

  const setInflow = (idx: number, v: number) => {
    setInflows((prev) => prev.map((x, i) => (i === idx ? v : x)));
  };

  const calc = useMemo(() => {
    const validInitial = isFinite(initial) && initial > 0;
    const flows = [-Math.abs(initial), ...inflows.map((v) => (isFinite(v) ? v : 0))];
    const totalIn = inflows.reduce((a, b) => a + (isFinite(b) ? b : 0), 0);
    if (!validInitial) {
      return { flows, totalIn, irrPct: NaN, npvHurdle: NaN, profitable: false, hasIrr: false };
    }
    const r = irr(flows);
    const hasIrr = isFinite(r);
    const h = isFinite(hurdle) ? hurdle / 100 : NaN;
    const npvHurdle = isFinite(h) ? npv(h, flows) : NaN;
    return {
      flows,
      totalIn,
      irrPct: r * 100,
      npvHurdle,
      profitable: hasIrr && isFinite(h) && r * 100 > hurdle,
      hasIrr,
    };
  }, [initial, inflows, hurdle]);

  const chartRows = calc.flows.map((cf, t) => ({
    label: t === 0 ? 'Year 0 (outlay)' : `Year ${t}`,
    value: cf,
    formatted: fmtUSD(cf),
    color: cf >= 0 ? CHART_INK : CHART_MUTED,
  }));

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="IRR Calculator"
      seoTitle="IRR Calculator"
      seoDescription="Compute the internal rate of return of an upfront investment with yearly cash inflows, cross-check NPV at your hurdle rate, and get a go / no-go verdict."
      icon={LineChart}
      statusNote="100% on-device"
      tagline="The annualized return your cashflow series actually earns — and whether it beats your hurdle."
      features={[
        { icon: LineChart, title: 'Newton-Raphson IRR Solver', desc: 'Solves NPV = 0 numerically over annual rates, with a bisection fallback that scans from −99.99% to 1,000% — including awkwardly lumpy cashflow shapes.' },
        { icon: Percent, title: 'Hurdle-Rate Cross-Check', desc: 'Enter any discount rate and see the project\u2019s NPV in dollars at that rate, so you can confirm the IRR verdict instead of trusting one number.' },
        { icon: TrendingUp, title: 'Clear Profit Verdict', desc: 'A live chip compares IRR to your hurdle: green when the project clears the bar, explicit "no IRR" state when the flows never repay the outlay.' },
        { icon: Scale, title: 'Honest Guardrails', desc: 'Detects the no-sign-change case where IRR is mathematically undefined, and shows total returned vs total invested so scale is never hidden behind a percentage.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Scale, title: '1. Enter the Outlay', desc: 'Type the upfront investment — it is stored internally as a negative Year-0 cashflow, the standard NPV convention.' },
        { icon: LineChart, title: '2. Add Yearly Inflows', desc: 'Fill in the cash the project returns each year (up to five years by default). Zero is a valid year — losses and gaps are allowed.' },
        { icon: Percent, title: '3. Compare to Your Hurdle', desc: 'Set the minimum return you require. The IRR panel and the NPV cross-check update live and should agree on the verdict.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div>
                <label htmlFor="irr-initial" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Initial Investment ($)
                </label>
                <NumberInput
                  id="irr-initial"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={1000}
                  value={initial || ''}
                  onChange={(e) => setInitial(parseFloat(e.target.value) || 0)}
                  className="h-11 text-sm"
                  placeholder="100000"
                />
              </div>

              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Yearly Cash Inflows ($)
                </span>
                <div className="space-y-2">
                  {inflows.map((cf, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <span className="w-16 shrink-0 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Year {i + 1}</span>
                      <label htmlFor={`irr-inflow-${i}`} className="sr-only">Year {i + 1} cash inflow in dollars</label>
                      <NumberInput
                        id={`irr-inflow-${i}`}
                        type="number"
                        inputMode="decimal"
                        step={1000}
                        value={cf || ''}
                        onChange={(e) => setInflow(i, parseFloat(e.target.value) || 0)}
                        className="h-11 text-sm"
                        placeholder="0"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="irr-hurdle" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Hurdle / Discount Rate (% per year)
                </label>
                <NumberInput
                  id="irr-hurdle"
                  type="number"
                  inputMode="decimal"
                  step={0.5}
                  value={hurdle || ''}
                  onChange={(e) => setHurdle(parseFloat(e.target.value) || 0)}
                  className="h-11 text-sm"
                  placeholder="10"
                />
              </div>

              <div className="space-y-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Internal Rate of Return (annual)</div>
                  <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-signal tabular-nums">{calc.hasIrr ? fmtPct(calc.irrPct) : '—'}</div>
                  <div className="text-[9px] text-muted-foreground/70">rate where NPV = 0</div>
                </div>

                {!calc.hasIrr ? (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-500" role="status">
                    <span className="font-bold">No IRR exists.</span> These cashflows never change from outflow to positive recovery, so no discount
                    rate makes NPV zero — the inflows total {fmtUSD(calc.totalIn)} against a {fmtUSD(initial)} outlay.
                  </div>
                ) : (
                  <div
                    className={
                      calc.profitable
                        ? 'rounded-lg border border-signal/30 bg-signal/10 px-3.5 py-3 text-[12px] leading-relaxed text-signal'
                        : 'rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-[12px] leading-relaxed text-red-500'
                    }
                    role="status"
                  >
                    {calc.profitable ? (
                      <>
                        <span className="font-bold">Profitable:</span> IRR {fmtPct(calc.irrPct)} beats your {fmtPct(hurdle)} hurdle — the project earns{' '}
                        {fmtPct(calc.irrPct - hurdle)} more than required.
                      </>
                    ) : (
                      <>
                        <span className="font-bold">Below hurdle:</span> IRR {fmtPct(calc.irrPct)} falls short of your {fmtPct(hurdle)} hurdle — the
                        project earns less than your alternative.
                      </>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">NPV @ Hurdle</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.npvHurdle)}</div>
                    <div className="text-[9px] text-muted-foreground/70">at {fmtPct(hurdle)}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Returned</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalIn)}</div>
                    <div className="text-[9px] text-muted-foreground/70">sum of inflows</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Net Profit</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalIn - initial)}</div>
                    <div className="text-[9px] text-muted-foreground/70">undiscounted</div>
                  </div>
                </div>

                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  A {fmtUSD(initial)} outlay returning{' '}
                  <span className="font-bold text-foreground">{fmtUSD(calc.totalIn)}</span> over 5 years works out to{' '}
                  <span className="font-bold text-signal">{calc.hasIrr ? fmtPct(calc.irrPct) : '—'}</span> per year. NPV at your hurdle rate is{' '}
                  <span className="font-bold text-foreground">{fmtUSD(calc.npvHurdle)}</span> — positive NPV and IRR above the hurdle always agree.
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={`Horizontal bar chart of yearly cashflows: year 0 outflow ${fmtUSD(-Math.abs(initial))}, then inflows of ${inflows.map((v) => fmtUSD(v)).join(', ')}`}
                rows={chartRows}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Bars scale against your largest cashflow — the Year-0 outlay renders as an empty bar because it flows out, with its exact size labelled.
            </p>
          </div>
        </div>
      }
    />
  );
}
