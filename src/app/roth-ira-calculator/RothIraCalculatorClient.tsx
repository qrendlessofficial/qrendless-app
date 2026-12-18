'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { ShieldCheck, PiggyBank, TrendingUp, Scale } from '@/components/shared/sprite-icons';
import { futureValueAnnuity } from '@/lib/finance-math';

/**
 * Roth IRA Calculator — Roth vs traditional after-tax comparison.
 *
 *   FV         = futureValueAnnuity(monthly, return, years, 12, initial)
 *   Roth net   = FV                       (qualified withdrawals tax-free)
 *   Trad net   = FV × (1 − retirementTax/100)  (withdrawals taxed as income)
 *   winner     = whichever NET is larger — i.e. Roth unless the traditional's
 *                net exceeds it (the current-year deduction is not reinvested
 *                in this model, so the retirement rate alone sets the gap)
 *
 * Defaults: $10,000 initial, $500/mo, 7%, 20 years, 22% vs 22% brackets.
 * 100% browser-based, no network.
 */

const TAX_RATES = [10, 12, 22, 24, 32, 35, 37];

function fmtUSD(n: number, decimals = 0): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  }).format(n);
}

function fmtPct(n: number, decimals = 0): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(decimals)}%`;
}

interface Props { faqs: { q: string; a: string }[] }

export default function RothIraCalculatorClient({ faqs }: Props) {
  const [initial, setInitial] = useState(10000);
  const [monthly, setMonthly] = useState(500);
  const [returnPct, setReturnPct] = useState(7);
  const [years, setYears] = useState(20);
  const [currentTax, setCurrentTax] = useState(22);
  const [retTax, setRetTax] = useState(22);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const y = Math.floor(years);
    if (!isFinite(y) || y < 1 || y > 60) return null;
    const fv = futureValueAnnuity(Math.max(0, monthly), Math.max(0, returnPct), y, 12, Math.max(0, initial));
    const contributed = Math.max(0, initial) + Math.max(0, monthly) * 12 * y;
    const rothNet = fv;
    const effRetTax = Math.max(0, Math.min(retTax, 100)) / 100;
    const tradNet = fv * (1 - effRetTax);
    // Winner must agree with the displayed numbers: the Roth nets the full FV,
    // the traditional nets FV × (1 − retirement rate). Naming "Traditional"
    // from the current-rate comparison would contradict the bars whenever
    // currentTax > retTax, so derive it from the nets instead.
    const winner = tradNet > rothNet + 0.005 ? 'Traditional' : 'Roth';
    return { fv, contributed, rothNet, tradNet, winner, delta: Math.abs(rothNet - tradNet), growth: fv - contributed, taxAtWithdrawal: fv * effRetTax, y };
  }, [initial, monthly, returnPct, years, retTax]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Roth IRA Calculator"
      seoTitle="Roth IRA Calculator"
      seoDescription="Project Roth IRA growth monthly-compounded and compare the after-tax net with a traditional account at your tax rates."
      icon={ShieldCheck}
      statusNote="100% on-device"
      tagline="Same contributions, two tax treatments — see which account nets more at retirement given your brackets today and later."
      features={[
        { icon: ShieldCheck, title: 'True After-Tax Comparison', desc: 'Roth nets the full balance tax-free; traditional is reduced by your retirement bracket. A $300,851 Roth beats a $234,664 traditional net at equal 22% rates.' },
        { icon: PiggyBank, title: 'Monthly-Compounded Growth', desc: 'Contributions and the opening balance compound monthly with the ordinary-annuity future value — the same math broker retirement projections use.' },
        { icon: Scale, title: 'Bracket-Aware Winner Chip', desc: 'Pick current and retirement brackets from the 2025 rates (10-37%) — the retirement bracket sizes the traditional\u2019s tax bill, and the tool names the winner with the exact dollar gap between the two strategies.' },
        { icon: TrendingUp, title: 'Tax-Free Growth Isolated', desc: 'See exactly how much of the balance is your own money versus growth — $130,000 contributed, $170,851 of it tax-free compounding.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: PiggyBank, title: '1. Enter Your Savings Plan', desc: 'Type your starting balance, monthly contribution, expected return, and years to withdrawal — both accounts use identical inputs.' },
        { icon: Scale, title: '2. Set Both Tax Brackets', desc: 'Choose your current marginal rate and the rate you expect to pay in retirement from the 2025 federal brackets.' },
        { icon: ShieldCheck, title: '3. Compare the Nets', desc: 'Roth and traditional after-tax values appear live with a winner chip — flip the retirement rate to see the crossover.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ri-initial" className={labelCls}>Initial Balance ($)</label>
                  <NumberInput id="ri-initial" type="number" inputMode="numeric" min={0} className="h-11 text-sm" value={initial || ''} onChange={(e) => setInitial(parseNum(e.target.value))} placeholder="10000" />
                </div>
                <div>
                  <label htmlFor="ri-monthly" className={labelCls}>Monthly Contribution ($)</label>
                  <NumberInput id="ri-monthly" type="number" inputMode="numeric" min={0} className="h-11 text-sm" value={monthly || ''} onChange={(e) => setMonthly(parseNum(e.target.value))} placeholder="500" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ri-return" className={labelCls}>Annual Return (%)</label>
                  <NumberInput id="ri-return" type="number" inputMode="decimal" min={0} step="0.1" className="h-11 text-sm" value={returnPct || ''} onChange={(e) => setReturnPct(parseNum(e.target.value))} placeholder="7" />
                </div>
                <div>
                  <label htmlFor="ri-years" className={labelCls}>Years</label>
                  <NumberInput id="ri-years" type="number" inputMode="numeric" min={1} max={60} className="h-11 text-sm" value={years || ''} onChange={(e) => setYears(parseNum(e.target.value))} placeholder="20" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ri-current" className={labelCls}>Current Marginal Tax Rate</label>
                  <Select value={String(currentTax)} onValueChange={(v) => setCurrentTax(Number(v))}>
                    <SelectTrigger id="ri-current" aria-label="Current marginal tax rate" className="h-11 w-full text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TAX_RATES.map((r) => (
                        <SelectItem key={r} value={String(r)}>{r}%</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label htmlFor="ri-ret" className={labelCls}>Expected Retirement Tax Rate</label>
                  <Select value={String(retTax)} onValueChange={(v) => setRetTax(Number(v))}>
                    <SelectTrigger id="ri-ret" aria-label="Expected retirement tax rate" className="h-11 w-full text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TAX_RATES.map((r) => (
                        <SelectItem key={r} value={String(r)}>{r}%</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {calc ? (
                <>
                  {/* Primary result */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Roth IRA Net at Retirement</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none tabular-nums">{fmtUSD(calc.rothNet)}</div>
                    <div className="mt-2.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary">
                        {calc.winner} comes out ahead by {fmtUSD(calc.delta)}
                      </span>
                    </div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Traditional Net</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.tradNet)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Contributed</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.contributed)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Tax-Free Growth</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.growth)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Traditional Tax Bill</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.taxAtWithdrawal)}</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Both accounts hold <span className="font-bold text-foreground">{fmtUSD(calc.fv)}</span> after{' '}
                    <span className="font-bold text-foreground">{calc.y} years</span>. The Roth withdraws tax-free for{' '}
                    <span className="font-bold text-signal">{fmtUSD(calc.rothNet)}</span>; the traditional nets{' '}
                    <span className="font-bold text-foreground">{fmtUSD(calc.tradNet)}</span> after the{' '}
                    <span className="font-bold text-foreground">{fmtPct(retTax)}</span> withdrawal tax — a{' '}
                    <span className="font-bold text-foreground">{fmtUSD(calc.taxAtWithdrawal)}</span> bill that is the entire gap. The{' '}
                    <span className="font-bold text-foreground">{fmtPct(currentTax)}</span> deduction now only pulls the traditional ahead if you
                    reinvest the refund rather than spend it (see the FAQ).
                  </p>
                </>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Enter a horizon of 1-60 years to project both accounts.</p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — Roth vs Traditional bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc ? (
                <CompareBars
                  ariaLabel={`After-tax comparison: Roth nets ${fmtUSD(calc.rothNet)}, traditional nets ${fmtUSD(calc.tradNet)}`}
                  rows={[
                    { label: `Roth Net (Tax-Free)`, value: calc.rothNet, formatted: fmtUSD(calc.rothNet), color: CHART_SIGNAL },
                    { label: `Traditional Net (After ${retTax}% Tax)`, value: calc.tradNet, formatted: fmtUSD(calc.tradNet), color: CHART_PRIMARY },
                  ]}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter valid inputs to compare Roth and traditional after-tax values.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars show each account's spendable value at retirement after its tax treatment.
            </p>
          </div>
        </div>
      }
    />
  );
}
