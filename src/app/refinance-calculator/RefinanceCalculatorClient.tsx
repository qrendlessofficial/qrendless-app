'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { CompareBars, ChartLabel, CHART_INK, CHART_SIGNAL, CHART_MUTED } from '@/components/shared/ToolCharts';
import { RefreshCw, Receipt, Percent, Scale } from '@/components/shared/sprite-icons';
import { amortizationPayment, amortizationSchedule } from '@/lib/finance-math';

/**
 * Refinance Calculator — current loan vs new loan on the same balance.
 *
 * oldPayment = amortizationPayment(balance, curRate, curMonths)
 * newPayment = amortizationPayment(balance, newRate, newMonths)
 * monthlySavings = oldPayment − newPayment
 * breakEvenMonths = closingCosts ÷ monthlySavings
 * lifetimeNet = (old remaining interest) − (new total interest) − closingCosts
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtBreakEven(m: number): string {
  if (!isFinite(m) || m <= 0) return '—';
  return `${m.toFixed(1)} months`;
}

function parseNum(s: string): number {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

interface Props { faqs: { q: string; a: string }[] }

export default function RefinanceCalculatorClient({ faqs }: Props) {
  const [balance, setBalance] = useState<number>(250000);
  const [curRate, setCurRate] = useState<number>(7.25);
  const [curYears, setCurYears] = useState<number>(25);
  const [newRate, setNewRate] = useState<number>(5.75);
  const [newYears, setNewYears] = useState<number>(30);
  const [costs, setCosts] = useState<number>(3500);

  const calc = useMemo(() => {
    const B = Math.max(0, balance);
    const curMonths = Math.max(1, Math.round(Math.max(0, curYears) * 12));
    const newMonths = Math.max(1, Math.round(Math.max(0, newYears) * 12));
    const C = Math.max(0, costs);
    const valid = B > 0 && curYears > 0 && newYears > 0 && curRate >= 0 && newRate >= 0;

    const oldPayment = valid ? amortizationPayment(B, curRate, curMonths) : NaN;
    const newPayment = valid ? amortizationPayment(B, newRate, newMonths) : NaN;
    const oldInterest = valid ? amortizationSchedule(B, curRate, curMonths, 0).totalInterest : NaN;
    const newInterest = valid ? amortizationSchedule(B, newRate, newMonths, 0).totalInterest : NaN;

    const savings = oldPayment - newPayment;
    const breakEven = savings > 0 ? C / savings : NaN;
    const lifetimeNet = oldInterest - newInterest - C;
    const termExtends = newMonths > curMonths;

    return {
      valid, termExtends, oldPayment, newPayment, oldInterest, newInterest,
      savings, breakEven, lifetimeNet, costs: C,
      curMonths, newMonths, curYears, newYears,
    };
  }, [balance, curRate, curYears, newRate, newYears, costs]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';
  const savingsOk = isFinite(calc.savings) && calc.savings > 0;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Refinance Calculator"
      seoTitle="Refinance Calculator"
      seoDescription="Compare your current loan with a refinance offer: old vs new monthly payment, monthly savings, break-even month on closing costs, and lifetime interest difference."
      icon={RefreshCw}
      statusNote="100% on-device"
      tagline="Monthly savings, break-even month, and the lifetime interest trade-off."
      features={[
        { icon: RefreshCw, title: 'Old vs New Payment', desc: 'Prices both loans on the same remaining balance — your current rate and years left against the offered rate and term, computed with standard amortization.' },
        { icon: Receipt, title: 'Break-Even Month', desc: 'Divides your closing costs by the monthly savings to show exactly when the refinance pays for itself — 10.1 months on the default 7.25%-to-5.75% example.' },
        { icon: Percent, title: 'Monthly Savings in Dollars', desc: 'The payment drop per month, shown alongside both interest totals so a smaller payment is never confused with a cheaper loan.' },
        { icon: Scale, title: 'Lifetime Interest Net', desc: 'Weighs interest saved against interest added when the term stretches — the tool flags a 30-year refinance against a 25-year remaining loan so the extension is a visible decision, not a hidden one.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Receipt, title: '1. Enter Your Current Loan', desc: 'Type the balance you owe today, your current rate, and the years remaining on the existing loan.' },
        { icon: RefreshCw, title: '2. Enter the New Offer', desc: 'Add the quoted rate, the new term in years, and total closing costs — points, origination, and lender fees all count.' },
        { icon: Scale, title: '3. Check Break-Even First', desc: 'If you will keep the loan longer than the break-even months, savings are real — then compare the lifetime interest net for the full picture.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div>
                  <label className={labelCls} htmlFor="refi-balance">Loan Balance ($)</label>
                  <NumberInput id="refi-balance" type="number" inputMode="decimal" step="1000" min={0}
                    value={balance || ''}
                    onChange={(e) => setBalance(parseNum(e.target.value))}
                    className="h-11 text-sm" placeholder="250000" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="refi-cur-rate">Current Rate (%)</label>
                    <NumberInput id="refi-cur-rate" type="number" inputMode="decimal" step="0.05" min={0}
                      value={curRate || ''}
                      onChange={(e) => setCurRate(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="7.25" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="refi-new-rate">New Rate (%)</label>
                    <NumberInput id="refi-new-rate" type="number" inputMode="decimal" step="0.05" min={0}
                      value={newRate || ''}
                      onChange={(e) => setNewRate(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="5.75" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="refi-costs">Closing Costs ($)</label>
                    <NumberInput id="refi-costs" type="number" inputMode="decimal" step="100" min={0}
                      value={costs || ''}
                      onChange={(e) => setCosts(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="3500" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="refi-cur-years">Years Left (Current)</label>
                    <NumberInput id="refi-cur-years" type="number" inputMode="numeric" step="1" min={1}
                      value={curYears || ''}
                      onChange={(e) => setCurYears(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="25" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="refi-new-years">New Term (Years)</label>
                    <NumberInput id="refi-new-years" type="number" inputMode="numeric" step="1" min={1}
                      value={newYears || ''}
                      onChange={(e) => setNewYears(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="30" />
                  </div>
                </div>

                {/* Live stat cards */}
                <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Current Payment</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.oldPayment)}</div>
                    <div className="text-[9px] text-muted-foreground/70">{calc.curYears} yrs remaining</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">New Payment</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.newPayment)}</div>
                    <div className="text-[9px] text-muted-foreground/70">{calc.newYears} yr term</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Monthly Savings</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{isFinite(calc.savings) ? fmtUSD(calc.savings) : '—'}</div>
                    <div className="text-[9px] text-muted-foreground/70">{savingsOk ? 'per month' : 'no savings'}</div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Break-Even</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{savingsOk ? fmtBreakEven(calc.breakEven) : '—'}</div>
                    <div className="text-[9px] text-muted-foreground/70">{fmtUSD(calc.costs)} costs</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Interest Remaining</div>
                    <div className="mt-0.5 break-all text-[13px] sm:text-[15px] font-bold text-foreground tabular-nums">{fmtUSD(calc.oldInterest)}</div>
                    <div className="text-[9px] text-muted-foreground/70">current loan</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Lifetime Net</div>
                    <div className={`mt-0.5 break-all text-[13px] sm:text-[15px] font-bold tabular-nums ${isFinite(calc.lifetimeNet) && calc.lifetimeNet >= 0 ? 'text-signal' : 'text-red-500'}`}>
                      {isFinite(calc.lifetimeNet) ? (calc.lifetimeNet >= 0 ? '' : '−') + fmtUSD(Math.abs(calc.lifetimeNet)) : '—'}
                    </div>
                    <div className="text-[9px] text-muted-foreground/70">interest saved − costs</div>
                  </div>
                </div>

                {/* Summary note */}
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  {calc.valid && savingsOk ? (
                    <>
                      {calc.termExtends ? (
                        <>
                          The new term runs <span className="font-bold text-foreground">{calc.newYears} years</span> vs{' '}
                          <span className="font-bold text-foreground">{calc.curYears} years</span> remaining, so judge by lifetime interest, not payment alone — the refinance is{' '}
                          <span className="font-bold text-signal">{fmtUSD(calc.oldInterest)}</span> old vs{' '}
                          <span className="font-bold text-foreground">{fmtUSD(calc.newInterest)}</span> new, netting{' '}
                          <span className={`font-bold ${calc.lifetimeNet >= 0 ? 'text-signal' : 'text-red-500'}`}>
                            {(calc.lifetimeNet >= 0 ? '' : '−') + fmtUSD(Math.abs(calc.lifetimeNet))}
                          </span>{' '}after {fmtUSD(calc.costs)} in costs.
                        </>
                      ) : (
                        <>
                          You break even in <span className="font-bold text-signal">{fmtBreakEven(calc.breakEven)}</span> — keep the loan past that month and every payment saves you money.
                        </>
                      )}
                    </>
                  ) : calc.valid ? (
                    <>The new payment is not lower than your current payment — this offer does not save money monthly as entered.</>
                  ) : (
                    <>Enter a positive balance, rates, and terms to compare the refinance.</>
                  )}
                </p>

                {!calc.valid && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] text-red-500">
                    Invalid input: the balance must be greater than 0 and both terms at least 1 year.
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT — live comparison bars */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Payment Comparison</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <CompareBars
                  ariaLabel="Comparison bars: current monthly payment versus new refinance payment"
                  rows={[
                    { label: 'Current Payment', value: calc.oldPayment || 0, formatted: fmtUSD(calc.oldPayment), color: CHART_INK },
                    { label: 'New Payment', value: calc.newPayment || 0, formatted: fmtUSD(calc.newPayment), color: CHART_SIGNAL },
                    { label: 'Monthly Savings', value: savingsOk ? calc.savings : 0, formatted: fmtUSD(calc.savings), color: CHART_MUTED },
                  ]}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                {savingsOk
                  ? `Break-even marker: ${fmtBreakEven(calc.breakEven)} — that is how long the ${fmtUSD(calc.costs)} in closing costs take to repay through monthly savings.`
                  : 'Updates live as you edit — enter a lower new rate to see the savings bar appear.'}
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
