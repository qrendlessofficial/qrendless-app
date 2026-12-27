'use client';

import { useState, useMemo, useEffect } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { CompareBars, ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { TrendingDown, CalendarDays, PiggyBank, Receipt } from '@/components/shared/sprite-icons';
import { amortizationSchedule } from '@/lib/finance-math';

/**
 * Mortgage Payoff Calculator — scheduled payoff vs payoff with extra monthly principal.
 *
 * Runs amortizationSchedule twice on the same balance:
 *   base = schedule(balance, rate, months, extra=0)
 *   fast = schedule(balance, rate, months, extra)
 * Interest saved = base.totalInterest − fast.totalInterest.
 * New payoff date = today + fast.months months.
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtMonths(m: number): string {
  if (!isFinite(m) || m <= 0) return '—';
  const y = Math.floor(m / 12);
  const mo = m % 12;
  if (y === 0) return `${mo} months`;
  return mo === 0 ? `${y} years` : `${y} years, ${mo} months`;
}

function parseNum(s: string): number {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

interface Props { faqs: { q: string; a: string }[] }

export default function MortgagePayoffCalculatorClient({ faqs }: Props) {
  const [balance, setBalance] = useState<number>(250000);
  const [ratePct, setRatePct] = useState<number>(6.0);
  const [years, setYears] = useState<number>(25);
  const [extra, setExtra] = useState<number>(100);

  // Resolved client-side only so the payoff date never mismatches during hydration.
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setToday(new Date()), 0);
    return () => window.clearTimeout(id);
  }, []);

  const calc = useMemo(() => {
    const B = Math.max(0, balance);
    const months = Math.max(1, Math.round(Math.max(0, years) * 12));
    const valid = B > 0 && years > 0 && ratePct >= 0;
    const base = valid ? amortizationSchedule(B, ratePct, months, 0) : null;
    const fast = valid ? amortizationSchedule(B, ratePct, months, Math.max(0, extra)) : null;
    const ok = !!base && base.rows.length > 0;
    const okFast = !!fast && fast.rows.length > 0;

    const saved = ok && okFast && base && fast ? base.totalInterest - fast.totalInterest : NaN;
    const monthsCut = ok && okFast && base && fast ? base.months - fast.months : 0;

    const payoffDate = (() => {
      if (!today || !okFast || !fast) return null;
      // Month arithmetic anchored to day 1 so JS never rolls over
      // (May 31 + 1 month must read June, not July).
      return new Date(today.getFullYear(), today.getMonth() + fast.months, 1);
    })();

    return {
      valid, ok, okFast, base, fast, saved, monthsCut, payoffDate,
      months: months,
      baseInterest: ok && base ? base.totalInterest : NaN,
      fastInterest: okFast && fast ? fast.totalInterest : NaN,
      baseMonthly: ok && base ? base.payment : NaN,
      fastMonthly: ok && base ? base.payment + Math.max(0, extra) : NaN,
    };
  }, [balance, ratePct, years, extra, today]);

  const payoffDateStr = calc.payoffDate
    ? new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(calc.payoffDate)
    : '—';

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  const yearsBase = calc.ok && calc.base ? calc.base.months / 12 : 0;
  const yearsFast = calc.okFast && calc.fast ? calc.fast.months / 12 : 0;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Mortgage Payoff Calculator"
      seoTitle="Mortgage Payoff Calculator"
      seoDescription="Enter your remaining balance, rate, and term, then add an extra monthly payment to see the shortened payoff time, total interest saved, and new payoff date."
      icon={TrendingDown}
      statusNote="100% on-device"
      tagline="How much faster you pay off — and how much interest you keep."
      features={[
        { icon: TrendingDown, title: 'Before / After Payoff Time', desc: 'Runs the full amortization twice — scheduled payments versus payments with your extra amount — and shows both payoff lengths in years and months.' },
        { icon: CalendarDays, title: 'New Payoff Date', desc: 'Converts the shortened schedule into a real calendar month and year, so "22 years" becomes an actual month you can plan around.' },
        { icon: PiggyBank, title: 'Interest Saved in Dollars', desc: 'Subtracts the two lifetime interest totals so you see the exact dollar value of the extra payments — roughly $33,000 saved for $100/month on the defaults.' },
        { icon: Receipt, title: 'Payment Reality Check', desc: 'Shows the effective monthly outlay with the extra included, so you can confirm the accelerated plan fits your budget before committing.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: CalendarDays, title: '1. Enter Current Loan', desc: 'Type your remaining balance, interest rate, and years left — not the original loan figures, but what you owe today.' },
        { icon: PiggyBank, title: '2. Set Extra Monthly Payment', desc: 'Enter any additional amount you can pay toward principal each month — even $50 moves the payoff meaningfully.' },
        { icon: Receipt, title: '3. Compare the Two Payoffs', desc: 'Read the side-by-side payoff times, interest totals, interest saved, and the new month your mortgage ends.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="payoff-balance">Current Balance ($)</label>
                    <NumberInput id="payoff-balance" type="number" inputMode="decimal" step="1000" min={0}
                      value={balance || ''}
                      onChange={(e) => setBalance(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="250000" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="payoff-rate">Rate (% / yr)</label>
                    <NumberInput id="payoff-rate" type="number" inputMode="decimal" step="0.05" min={0}
                      value={ratePct || ''}
                      onChange={(e) => setRatePct(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="6.0" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="payoff-years">Remaining Term (Years)</label>
                    <NumberInput id="payoff-years" type="number" inputMode="numeric" step="1" min={1}
                      value={years || ''}
                      onChange={(e) => setYears(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="25" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="payoff-extra">Extra Monthly Payment ($)</label>
                    <NumberInput id="payoff-extra" type="number" inputMode="decimal" step="25" min={0}
                      value={extra || ''}
                      onChange={(e) => setExtra(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="100" />
                  </div>
                </div>

                {/* Live stat cards */}
                <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Payoff Without Extra</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.ok && calc.base ? fmtMonths(calc.base.months) : '—'}</div>
                    <div className="text-[9px] text-muted-foreground/70">{fmtUSD(calc.baseMonthly)}/mo scheduled</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Payoff With Extra</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{calc.okFast && calc.fast ? fmtMonths(calc.fast.months) : '—'}</div>
                    <div className="text-[9px] text-muted-foreground/70">{fmtUSD(calc.fastMonthly)}/mo total</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Interest Saved</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{isFinite(calc.saved) ? fmtUSD(calc.saved) : '—'}</div>
                    <div className="text-[9px] text-muted-foreground/70">{calc.monthsCut > 0 ? `${calc.monthsCut} months earlier` : 'same payoff time'}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">New Payoff Date</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{payoffDateStr}</div>
                    <div className="text-[9px] text-muted-foreground/70">month and year</div>
                  </div>
                </div>

                {/* Summary note */}
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  {calc.ok && calc.okFast && calc.base && calc.fast ? (
                    <>
                      Paying an extra <span className="font-bold text-foreground">{fmtUSD(Math.max(0, extra))}/month</span> takes your payoff from{' '}
                      <span className="font-bold text-foreground">{fmtMonths(calc.base.months)}</span> to{' '}
                      <span className="font-bold text-signal">{fmtMonths(calc.fast.months)}</span> and cuts interest from{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.baseInterest)}</span> to{' '}
                      <span className="font-bold text-signal">{fmtUSD(calc.fastInterest)}</span>.
                    </>
                  ) : (
                    <>Enter a positive balance, rate, and remaining term to compare payoff plans.</>
                  )}
                </p>

                {!calc.valid && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] text-red-500">
                    Invalid loan: the balance must be greater than 0 and the remaining term at least 1 year.
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT — live comparison bars */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>With vs Without Extra</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <CompareBars
                  ariaLabel="Comparison bars: payoff years and total interest without versus with the extra monthly payment"
                  rows={[
                    { label: 'Years Without Extra', value: yearsBase, formatted: calc.ok ? `${yearsBase.toFixed(1)} yrs` : '—', color: CHART_INK },
                    { label: 'Years With Extra', value: yearsFast, formatted: calc.okFast ? `${yearsFast.toFixed(1)} yrs` : '—', color: CHART_SIGNAL },
                    { label: 'Interest Without Extra', value: calc.ok ? calc.baseInterest : 0, formatted: fmtUSD(calc.baseInterest), color: CHART_MUTED },
                    { label: 'Interest With Extra', value: calc.okFast ? calc.fastInterest : 0, formatted: fmtUSD(calc.fastInterest), color: CHART_PRIMARY },
                  ]}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — the shorter bar pair is the payoff clock, the longer pair is the lifetime interest bill.
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
