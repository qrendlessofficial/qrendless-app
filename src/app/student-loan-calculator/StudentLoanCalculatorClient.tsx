'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { GraduationCap, Receipt, TrendingDown, Hourglass } from '@/components/shared/sprite-icons';
import { amortizationSchedule } from '@/lib/finance-math';

/**
 * Student Loan Calculator — extra-payment impact.
 *
 * base    = amortizationSchedule(balance, rate, months, 0)
 * withExtra = amortizationSchedule(balance, rate, months, extra)
 * Both run a real period-by-period simulation: interest accrues on the live
 * balance and the extra amount hits principal every month, exactly the way
 * servicers apply it. Reported: payoff months for each path, interest saved,
 * time saved, and the base monthly payment.
 */

interface Props { faqs: { q: string; a: string }[] }

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtPayoffLong(m: number): string {
  if (!isFinite(m) || m < 1) return '—';
  const y = Math.floor(m / 12);
  const mo = m % 12;
  return `${y} year${y === 1 ? '' : 's'} ${mo} month${mo === 1 ? '' : 's'}`;
}

const HOW_IT_WORKS = [
  { icon: Receipt, title: '1. Enter Your Loan', desc: 'Type your current balance, the interest rate, and the term your payment is built on — 10 years is the standard federal term.' },
  { icon: GraduationCap, title: '2. Set an Extra Amount', desc: 'Add any extra you can pay per month. It goes straight to principal every period, shrinking the balance the interest is charged on.' },
  { icon: TrendingDown, title: '3. Compare the Two Paths', desc: 'The bars show payoff time and total interest with and without the extra — the difference is exactly what prepaying buys you.' },
];

export default function StudentLoanCalculatorClient({ faqs }: Props) {
  const [balance, setBalance] = useState<number>(35000);
  const [ratePct, setRatePct] = useState<number>(5.8);
  const [termYears, setTermYears] = useState<number>(10);
  const [extraMonthly, setExtraMonthly] = useState<number>(50);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const B = Math.max(0, balance);
    const rate = Math.max(0, ratePct);
    const months = Math.max(0, Math.round((termYears || 0) * 12));
    const extra = Math.max(0, extraMonthly);
    const valid = B > 0 && months > 0;
    if (!valid) {
      return { valid, payment: 0, baseMonths: NaN, extraMonths: NaN, baseInterest: NaN, extraInterest: NaN, interestSaved: NaN, timeSaved: NaN };
    }
    const base = amortizationSchedule(B, rate, months, 0);
    const withExtra = amortizationSchedule(B, rate, months, extra);
    const baseMonths = base.months;
    const extraMonths = withExtra.months;
    const baseInterest = base.totalInterest;
    const extraInterest = withExtra.totalInterest;
    const interestSaved = baseInterest - extraInterest;
    const timeSaved = baseMonths - extraMonths;
    return { valid, payment: base.payment, baseMonths, extraMonths, baseInterest, extraInterest, interestSaved, timeSaved };
  }, [balance, ratePct, termYears, extraMonthly]);

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Student Loan Calculator"
      seoTitle="Student Loan Calculator"
      seoDescription="Free student loan calculator. Enter your balance, rate, term and an extra monthly amount to see both payoff timelines, the interest saved and time knocked off the loan."
      icon={GraduationCap}
      statusNote="100% on-device"
      tagline="See exactly what extra monthly payments save on your student loan."
      features={[
        { icon: GraduationCap, title: 'True Extra-Payment Simulation', desc: 'Not a formula shortcut — the loan is simulated period by period with the extra applied to principal each month, matching how servicers actually post prepayments.' },
        { icon: Receipt, title: 'Payoff Date, Both Ways', desc: 'See "9 years 10 months" versus "10 years 0 months" style payoff statements for your balance with and without the extra — e.g. $50 extra on $35,000 at 5.8%.' },
        { icon: TrendingDown, title: 'Interest Saved in Dollars', desc: 'The headline card shows the exact dollars the extra knocks off total interest, so you can weigh prepaying the loan against investing or other goals.' },
        { icon: Hourglass, title: 'Time Saved, in Months', desc: 'Every month cut from the term is a month of payments you never make — the comparison bars quantify it side by side.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div>
                <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Loan Balance ($)</label>
                <NumberInput
                  type="number" inputMode="decimal" step="500" min={0}
                  value={balance || ''}
                  onChange={(e) => setBalance(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="35000"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Interest Rate (%)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="0.1" min={0}
                    value={ratePct || ''}
                    onChange={(e) => setRatePct(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="5.8"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Term (Years)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="1" min={0}
                    value={termYears || ''}
                    onChange={(e) => setTermYears(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="10"
                  />
                </div>
              </div>

              <div>
                <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Extra Monthly ($)</label>
                <NumberInput
                  type="number" inputMode="decimal" step="25" min={0}
                  value={extraMonthly || ''}
                  onChange={(e) => setExtraMonthly(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="50"
                />
              </div>

              {/* Invalid state */}
              {!calc.valid && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                    Enter a balance above zero and a term of at least one month to simulate the loan.
                  </p>
                </div>
              )}

              {/* Live stat cards */}
              {calc.valid && (
                <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Monthly Payment</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.payment)}</div>
                    <div className="text-[9px] text-muted-foreground/70">before extra</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Payoff With Extra</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtPayoffLong(calc.extraMonths)}</div>
                    <div className="text-[9px] text-muted-foreground/70">{fmtPayoffLong(calc.baseMonths)} without</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Interest Saved</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.interestSaved)}</div>
                    <div className="text-[9px] text-muted-foreground/70">{fmtUSD(calc.baseInterest)} → {fmtUSD(calc.extraInterest)}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Time Saved</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{isFinite(calc.timeSaved) ? `${calc.timeSaved} month${calc.timeSaved === 1 ? '' : 's'}` : '—'}</div>
                    <div className="text-[9px] text-muted-foreground/70">off the term</div>
                  </div>
                </div>
              )}

              {/* Summary note */}
              {calc.valid && (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  Adding <span className="font-bold text-signal">{fmtUSD(extraMonthly || 0)}</span>/month pays <span className="font-bold text-foreground">{fmtUSD(calc.payment + (extraMonthly || 0))}</span> total and retires the loan in <span className="font-bold text-foreground">{fmtPayoffLong(calc.extraMonths)}</span> instead of {fmtPayoffLong(calc.baseMonths)} — saving <span className="font-bold text-signal">{fmtUSD(calc.interestSaved)}</span> in interest.
                </p>
              )}
            </div>
          </div>

          {/* RIGHT — live comparison bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Standard vs Extra Payment</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-6 py-2">
              <div>
                <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Payoff Time (months)</div>
                <CompareBars
                  ariaLabel="Bar chart comparing payoff months with and without extra payments"
                  rows={[
                    { label: 'Standard', value: Number.isFinite(calc.baseMonths) ? calc.baseMonths : 0, formatted: fmtPayoffLong(calc.baseMonths), color: CHART_INK },
                    { label: 'With Extra', value: Number.isFinite(calc.extraMonths) ? calc.extraMonths : 0, formatted: fmtPayoffLong(calc.extraMonths), color: CHART_SIGNAL },
                  ]}
                />
              </div>
              <div>
                <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Total Interest</div>
                <CompareBars
                  ariaLabel="Bar chart comparing total interest with and without extra payments"
                  rows={[
                    { label: 'Standard', value: Number.isFinite(calc.baseInterest) ? calc.baseInterest : 0, formatted: fmtUSD(calc.baseInterest), color: CHART_INK },
                    { label: 'With Extra', value: Number.isFinite(calc.extraInterest) ? calc.extraInterest : 0, formatted: fmtUSD(calc.extraInterest), color: CHART_SIGNAL },
                  ]}
                />
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — shorter bars mean a faster payoff and less interest handed to the lender.
            </p>
          </div>
        </div>
      }
    />
  );
}
