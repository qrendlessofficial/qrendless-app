'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Coins, TrendingDown, CalendarDays, Percent } from '@/components/shared/sprite-icons';
import { presentValueLump, presentValueAnnuity } from '@/lib/finance-math';

/**
 * Present Value Calculator — two modes.
 *
 * (a) Future Amount:  PV = FV / (1 + r)^years            (annual compounding)
 *     → presentValueLump(fv, rate, years, 1)
 * (b) Payment Stream: PV = PMT × (1 − (1+i)^−n) / i,  i = r/100/12, n = years×12
 *     → presentValueAnnuity(pmt, rate, years, 12)        (ordinary annuity)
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

export default function PresentValueClient({ faqs }: Props) {
  const [mode, setMode] = useState<string>('future');

  // Mode A — future amount
  const [fv, setFv] = useState<number>(50000);
  const [rateA, setRateA] = useState<number>(6);
  const [yearsA, setYearsA] = useState<number>(10);

  // Mode B — payment stream
  const [pmt, setPmt] = useState<number>(1000);
  const [rateB, setRateB] = useState<number>(6);
  const [yearsB, setYearsB] = useState<number>(5);

  const calc = useMemo(() => {
    if (mode === 'future') {
      const ok = isFinite(fv) && fv > 0 && isFinite(rateA) && 1 + rateA / 100 > 0 && isFinite(yearsA) && yearsA > 0;
      const pv = ok ? presentValueLump(fv, rateA, yearsA, 1) : NaN;
      return { ok, pv, discount: isFinite(pv) ? fv - pv : NaN, periods: 1 };
    }
    const ok = isFinite(pmt) && pmt > 0 && isFinite(rateB) && 1 + rateB / 100 > 0 && isFinite(yearsB) && yearsB > 0;
    const pv = ok ? presentValueAnnuity(pmt, rateB, yearsB, 12) : NaN;
    const totalPaid = isFinite(pv) ? pmt * 12 * yearsB : NaN;
    return { ok, pv, discount: isFinite(pv) ? totalPaid - pv : NaN, periods: 2 };
  }, [mode, fv, rateA, yearsA, pmt, rateB, yearsB]);

  const isFuture = mode === 'future';
  const pvLabel = isFuture ? 'Present Value of Future Amount' : 'Present Value of Payment Stream';
  const note = isFuture
    ? <>You’d need to invest <span className="font-bold text-signal">{fmtUSD(calc.pv)}</span> today at{' '}<span className="font-bold text-foreground">{fmtPct(rateA)}</span> to end with{' '}<span className="font-bold text-foreground">{fmtUSD(fv)}</span> in {yearsA} years.</>
    : <>The stream of <span className="font-bold text-foreground">{fmtUSD(pmt)}</span>/month for {yearsB} years is worth{' '}<span className="font-bold text-signal">{fmtUSD(calc.pv)}</span> today at{' '}<span className="font-bold text-foreground">{fmtPct(rateB)}</span> — you could take the lump sum instead.</>;

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Present Value Calculator"
      seoTitle="Present Value Calculator"
      seoDescription="Discount a single future amount or a monthly payment stream back to today's value at any rate, and see exactly how much the waiting costs."
      icon={Coins}
      statusNote="100% on-device"
      tagline="What tomorrow's money is worth today — discounted at your rate."
      features={[
        { icon: Coins, title: 'Two Cashflow Shapes', desc: 'Discount one future lump sum, or a whole monthly stream with the ordinary-annuity formula — the two structures behind leases, settlements, and pensions.' },
        { icon: TrendingDown, title: 'Sees the Discount in Dollars', desc: 'Shows the gap between nominal and present value side by side, so a $50,000 promise 10 years out is judged as the ~$27,920 it really is at 6%.' },
        { icon: Percent, title: 'Any Opportunity Cost', desc: 'Rates from near-zero to double digits work instantly — set the rate to your actual alternative return and the comparison becomes yours, not a textbook\u2019s.' },
        { icon: CalendarDays, title: 'Exact Period Handling', desc: 'Lump sums compound annually; streams use monthly periods with the periodic rate annual ÷ 12, matching how real payment schedules work.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Coins, title: '1. Pick the Cashflow Type', desc: 'Choose "Future Amount" for one payment, or "Payment Stream" for recurring monthly money like a lease or pension.' },
        { icon: Percent, title: '2. Set Rate and Horizon', desc: 'Enter your discount rate and the number of years out — the rate should be the return you could earn on money today.' },
        { icon: TrendingDown, title: '3. Compare Values', desc: 'Read the present value, then check the chart: the taller the gap to the nominal amount, the more the waiting costs you.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div>
                <label htmlFor="pv-mode" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Cashflow Type
                </label>
                <Select value={mode} onValueChange={(v) => setMode(v)}>
                  <SelectTrigger id="pv-mode" className="h-11 w-full text-sm" aria-label="Cashflow type">
                    <SelectValue placeholder="Select mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="future">Future Amount</SelectItem>
                    <SelectItem value="stream">Payment Stream</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {isFuture ? (
                <>
                  <div>
                    <label htmlFor="pv-fv" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                      Future Amount ($)
                    </label>
                    <NumberInput
                      id="pv-fv"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={1000}
                      value={fv || ''}
                      onChange={(e) => setFv(parseFloat(e.target.value) || 0)}
                      className="h-11 text-sm"
                      placeholder="50000"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="pv-rate-a" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                        Discount Rate (% / year)
                      </label>
                      <NumberInput
                        id="pv-rate-a"
                        type="number"
                        inputMode="decimal"
                        step={0.5}
                        value={rateA || ''}
                        onChange={(e) => setRateA(parseFloat(e.target.value) || 0)}
                        className="h-11 text-sm"
                        placeholder="6"
                      />
                    </div>
                    <div>
                      <label htmlFor="pv-years-a" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                        Years Until Payment
                      </label>
                      <NumberInput
                        id="pv-years-a"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        step={1}
                        value={yearsA || ''}
                        onChange={(e) => setYearsA(Math.max(0, Math.floor(parseFloat(e.target.value) || 0)))}
                        className="h-11 text-sm"
                        placeholder="10"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label htmlFor="pv-pmt" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                      Payment ($ per month)
                    </label>
                    <NumberInput
                      id="pv-pmt"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={50}
                      value={pmt || ''}
                      onChange={(e) => setPmt(parseFloat(e.target.value) || 0)}
                      className="h-11 text-sm"
                      placeholder="1000"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="pv-rate-b" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                        Discount Rate (% / year)
                      </label>
                      <NumberInput
                        id="pv-rate-b"
                        type="number"
                        inputMode="decimal"
                        step={0.5}
                        value={rateB || ''}
                        onChange={(e) => setRateB(parseFloat(e.target.value) || 0)}
                        className="h-11 text-sm"
                        placeholder="6"
                      />
                    </div>
                    <div>
                      <label htmlFor="pv-years-b" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                        Years of Payments
                      </label>
                      <NumberInput
                        id="pv-years-b"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        step={1}
                        value={yearsB || ''}
                        onChange={(e) => setYearsB(Math.max(0, Math.floor(parseFloat(e.target.value) || 0)))}
                        className="h-11 text-sm"
                        placeholder="5"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-2.5 border-t border-border pt-4">
                {!calc.ok ? (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-500" role="status">
                    Enter a positive {isFuture ? 'future amount, rate, and term' : 'payment, rate, and term'} — all three drive the discounting math.
                  </div>
                ) : (
                  <>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{pvLabel}</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.pv)}</div>
                      <div className="text-[9px] text-muted-foreground/70">today’s equivalent</div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{isFuture ? 'Nominal Amount' : 'Total Paid'}</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                          {isFuture ? fmtUSD(fv) : fmtUSD(pmt * 12 * yearsB)}
                        </div>
                        <div className="text-[9px] text-muted-foreground/70">{isFuture ? `in ${yearsA} years` : `${yearsB * 12} payments`}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Discount Cost</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.discount)}</div>
                        <div className="text-[9px] text-muted-foreground/70">what waiting erases</div>
                      </div>
                    </div>

                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">{note}</p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={isFuture
                  ? `Bar chart comparing the future amount ${fmtUSD(fv)} with its present value ${fmtUSD(calc.pv)}`
                  : `Bar chart comparing total paid ${fmtUSD(pmt * 12 * yearsB)} with the stream's present value ${fmtUSD(calc.pv)}`}
                rows={[
                  {
                    label: isFuture ? 'Future Amount' : 'Total Paid',
                    value: isFuture ? fv : pmt * 12 * yearsB,
                    formatted: isFuture ? fmtUSD(fv) : fmtUSD(pmt * 12 * yearsB),
                    color: CHART_INK,
                  },
                  {
                    label: 'Present Value',
                    value: calc.pv,
                    formatted: fmtUSD(calc.pv),
                    color: CHART_SIGNAL,
                  },
                ]}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the gap between the bars is the discount: the value lost by having to wait for the money.
            </p>
          </div>
        </div>
      }
    />
  );
}
