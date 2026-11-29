'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { fmtMoney, futureValueAnnuity } from '@/lib/finance-math';
import { Boxes, TrendingUp, Percent, BarChart3 } from '@/components/shared/sprite-icons';

/**
 * Mutual Fund Calculator — growth net of the expense ratio, SIP included.
 *
 * net return = gross − expense ratio
 * FV_net     = futureValueAnnuity(sip, net,  years, 12, initial)
 * FV_gross   = futureValueAnnuity(sip, gross, years, 12, initial)
 * invested   = initial + sip × 12 × years
 * fee drag   = FV_gross − FV_net   (what the expense ratio costs in dollars)
 *
 * 100% browser-based — no server, no storage.
 */

interface Props { faqs: { q: string; a: string }[] }

export default function MutualFundCalculatorClient({ faqs }: Props) {
  const [initial, setInitial] = useState<number>(10000);
  const [sip, setSip] = useState<number>(500);
  const [gross, setGross] = useState<number>(8);
  const [expense, setExpense] = useState<number>(0.75);
  const [years, setYears] = useState<number>(15);

  const parse = (s: string): number => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const result = useMemo(() => {
    const P = initial;
    const c = sip;
    const g = gross;
    const e = expense;
    const yrs = Math.floor(years);
    const net = g - e;
    if (P < 0 || c < 0 || yrs <= 0 || yrs > 80 || g < -100 || e < 0 || net <= -100 || !isFinite(P + c + g + e + yrs)) return null;

    const fvNet = futureValueAnnuity(c, net, yrs, 12, P);
    const fvGross = futureValueAnnuity(c, g, yrs, 12, P);
    const invested = P + c * 12 * yrs;
    const gain = fvNet - invested;
    const drag = fvGross - fvNet;

    return { P, c, yrs, net, fvNet, fvGross, invested, gain, drag, dragShare: fvGross > 0 ? (drag / fvGross) * 100 : NaN };
  }, [initial, sip, gross, expense, years]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Mutual Fund Calculator"
      seoTitle="Mutual Fund Calculator"
      seoDescription="Project a mutual fund or SIP net of its expense ratio — future value, total invested, gain, and the exact dollar cost of fees versus the gross-return path."
      icon={Boxes}
      statusNote="100% on-device"
      tagline="Where a lump sum plus a monthly SIP lands — after the fund's expense ratio takes its cut."
      features={[
        { icon: Boxes, title: 'Lump Sum + SIP Together', desc: 'Models an initial investment and recurring monthly contributions in one projection — $10,000 plus $500/month for 15 years puts $100,000 of your own money to work.' },
        { icon: Percent, title: 'Fees Priced in Dollars', desc: 'Runs the same portfolio at gross and net-of-fee returns side by side: 8% gross minus a 0.75% expense ratio shows a $14,545 gap over 15 years, not an abstract decimal.' },
        { icon: TrendingUp, title: 'Net Return Compounding', desc: 'Every contribution compounds monthly at the true net rate (gross − expense), matching how fund statements report after-fee performance.' },
        { icon: BarChart3, title: 'Invested vs Growth Split', desc: 'Bars separate the money you deposited from the money the market added, so you can see at a glance how much of the final balance is gain versus principal.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Boxes, title: '1. Enter Your Plan', desc: 'Initial investment and the monthly SIP amount — either can be zero if you only do one.' },
        { icon: Percent, title: '2. Add Returns and Fees', desc: 'Gross annual return from the fund fact sheet, plus its expense ratio. The net rate is computed automatically.' },
        { icon: BarChart3, title: '3. Compare Net vs Gross', desc: 'Read the net future value and total gain, then check the chart to see exactly how many dollars the expense ratio consumed.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="mf-initial" className={labelCls}>Initial Investment ($)</label>
                  <NumberInput id="mf-initial" type="number" inputMode="decimal" min={0} step="500" value={initial || ''} onChange={(e) => setInitial(parse(e.target.value))} className={inputCls} placeholder="10000" />
                </div>
                <div>
                  <label htmlFor="mf-sip" className={labelCls}>Monthly SIP ($)</label>
                  <NumberInput id="mf-sip" type="number" inputMode="decimal" min={0} step="50" value={sip || ''} onChange={(e) => setSip(parse(e.target.value))} className={inputCls} placeholder="500" />
                </div>
                <div>
                  <label htmlFor="mf-gross" className={labelCls}>Gross Return (%/yr)</label>
                  <NumberInput id="mf-gross" type="number" inputMode="decimal" min={0} step="0.5" value={gross || ''} onChange={(e) => setGross(parse(e.target.value))} className={inputCls} placeholder="8" />
                </div>
                <div>
                  <label htmlFor="mf-expense" className={labelCls}>Expense Ratio (%/yr)</label>
                  <NumberInput id="mf-expense" type="number" inputMode="decimal" min={0} step="0.05" value={expense || ''} onChange={(e) => setExpense(parse(e.target.value))} className={inputCls} placeholder="0.75" />
                </div>
                <div className="col-span-2">
                  <label htmlFor="mf-years" className={labelCls}>Years</label>
                  <NumberInput id="mf-years" type="number" inputMode="numeric" min={1} step="1" value={years || ''} onChange={(e) => setYears(parse(e.target.value))} className={inputCls} placeholder="15" />
                </div>
              </div>

              {/* Invalid state */}
              {!result && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Enter a term of 1 to 80 years; investments cannot be negative and the expense ratio cannot exceed the return by 100 points.</p>
                </div>
              )}

              {/* Results */}
              {result && (
                <>
                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Future Value (net)</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtMoney(result.fvNet)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{result.net.toFixed(2)}% net rate</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Invested</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.invested)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{result.yrs * 12} monthly SIPs</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Gain</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.gain)}</div>
                      <div className="text-[9px] text-muted-foreground/70">net of fees</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Expense Drag</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.drag)}</div>
                      <div className="text-[9px] text-muted-foreground/70">vs gross path</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    The same portfolio at {gross}% gross reaches <span className="font-bold text-foreground">{fmtMoney(result.fvGross)}</span> — the{' '}
                    {expense}% expense ratio costs <span className="font-bold text-signal">{fmtMoney(result.drag)}</span> over{' '}
                    {result.yrs} years, roughly <span className="font-bold text-foreground">{isFinite(result.dragShare) ? `${result.dragShare.toFixed(1)}%` : '—'}</span> of the gross outcome.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {result ? (
                <CompareBars
                  ariaLabel={`Invested ${result.invested.toFixed(0)} dollars, net-of-fee future value ${result.fvNet.toFixed(0)} dollars, gross future value ${result.fvGross.toFixed(0)} dollars — the gap is the expense drag`}
                  rows={[
                    { label: 'Invested', value: result.invested, formatted: fmtMoney(result.invested), color: CHART_INK },
                    { label: 'Net FV (after fees)', value: Math.max(0, result.fvNet), formatted: fmtMoney(result.fvNet), color: CHART_PRIMARY },
                    { label: 'Gross FV (no fees)', value: Math.max(0, result.fvGross), formatted: fmtMoney(result.fvGross), color: CHART_SIGNAL },
                  ]}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter an investment plan to compare invested principal, the net-of-fee value, and the fee-free value.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the gap between the two outer bars is exactly what the expense ratio costs you by the end of the term.
            </p>
          </div>
        </div>
      }
    />
  );
}
