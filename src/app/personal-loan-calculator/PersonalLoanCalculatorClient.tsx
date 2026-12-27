'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { ChartLabel, DonutChart, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Banknote, Receipt, Percent, CalendarDays } from '@/components/shared/sprite-icons';
import { amortizationPayment, amortizationSchedule, solveApr } from '@/lib/finance-math';

/**
 * Personal Loan Calculator.
 *
 * payment   = amortizationPayment(P, rate, months)
 * fee$      = P × fee%/100        (deducted from proceeds, not financed)
 * proceeds  = P × (1 − fee%/100)
 * totalInterest = payment×months − P
 * APR       = solveApr(proceeds, payment, months)  — bisection on the annuity PV
 * Yearly rows aggregate amortizationSchedule() 12 periods at a time.
 */

interface Props { faqs: { q: string; a: string }[] }

interface YearRow { year: number; principal: number; interest: number; balance: number }

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtPct(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(2)}%`;
}

function yearlyRows(schedule: ReturnType<typeof amortizationSchedule>): YearRow[] {
  const out: YearRow[] = [];
  for (const row of schedule.rows) {
    const year = Math.ceil(row.n / 12);
    const last = out[out.length - 1];
    if (last && last.year === year) {
      last.principal += row.principal;
      last.interest += row.interest;
      last.balance = row.balance;
    } else {
      out.push({ year, principal: row.principal, interest: row.interest, balance: row.balance });
    }
  }
  return out;
}

const HOW_IT_WORKS = [
  { icon: Receipt, title: '1. Set the Loan Terms', desc: 'Enter the amount you want to borrow, the quoted interest rate, and the term in years (2–7 years is typical for personal loans).' },
  { icon: Percent, title: '2. Add the Origination Fee', desc: 'Many lenders charge 0.5%–12% up front. The fee is deducted from your proceeds, and the true APR is solved from what you actually receive.' },
  { icon: CalendarDays, title: '3. Study the Yearly Table', desc: 'Watch the interest share shrink each year as the balance falls — the earliest years are always the most interest-heavy.' },
];

export default function PersonalLoanCalculatorClient({ faqs }: Props) {
  const [amount, setAmount] = useState<number>(15000);
  const [ratePct, setRatePct] = useState<number>(11.0);
  const [termYears, setTermYears] = useState<number>(3);
  const [feePct, setFeePct] = useState<number>(1.0);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const P = Math.max(0, amount);
    const rate = Math.max(0, ratePct);
    const fee = Math.min(100, Math.max(0, feePct));
    const months = Math.max(0, Math.round((termYears || 0) * 12));
    const payment = amortizationPayment(P, rate, months);
    const valid = P > 0 && months > 0 && payment > 0;
    if (!valid) {
      return { valid, payment: 0, months, feeDollars: P * (fee / 100), proceeds: P * (1 - fee / 100), totalInterest: NaN, totalPaid: NaN, apr: NaN, years: [] as YearRow[] };
    }
    const feeDollars = P * (fee / 100);
    const proceeds = P * (1 - fee / 100);
    const totalInterest = payment * months - P;
    const totalPaid = payment * months;
    const apr = solveApr(proceeds, payment, months);
    const years = yearlyRows(amortizationSchedule(P, rate, months, 0));
    return { valid, payment, months, feeDollars, proceeds, totalInterest, totalPaid, apr, years };
  }, [amount, ratePct, termYears, feePct]);

  const principal = Math.max(0, amount);
  const interest = isFinite(calc.totalInterest) && calc.totalInterest > 0 ? calc.totalInterest : 0;
  const interestShare = principal + interest > 0 ? Math.round((interest / (principal + interest)) * 100) : 0;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Personal Loan Calculator"
      seoTitle="Personal Loan Calculator"
      seoDescription="Free personal loan calculator. Enter amount, rate, term and origination fee to get the monthly payment, total interest, fee-inclusive APR and a year-by-year balance table."
      icon={Banknote}
      statusNote="100% on-device"
      tagline="Payment, interest and the fee-inclusive APR for any personal loan."
      features={[
        { icon: Banknote, title: 'Fee-Inclusive APR', desc: 'A 1% origination fee on a 3-year loan quietly raises an 11% rate to a higher effective APR — this calculator solves the real APR from your reduced proceeds, not just the headline rate.' },
        { icon: Receipt, title: 'Full Payment Math', desc: 'Standard amortizing payment on up to any amount and term, with total interest and total of payments shown alongside — e.g. $15,000 at 11% for 3 years ≈ $491.08/mo.' },
        { icon: Percent, title: 'Origination Fee Model', desc: 'The fee is deducted from proceeds (the way lenders actually fund it), so you can see how much of your approved amount never reaches your account.' },
        { icon: CalendarDays, title: 'Year-by-Year Table', desc: 'Scrollable yearly breakdown of principal retired, interest paid and remaining balance — the shape of the loan at a glance.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Loan Amount ($)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="500" min={0}
                    value={amount || ''}
                    onChange={(e) => setAmount(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="15000"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Interest Rate (%)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="0.25" min={0}
                      value={ratePct || ''}
                      onChange={(e) => setRatePct(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="11.0"
                    />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Term (Years)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="1" min={0}
                      value={termYears || ''}
                      onChange={(e) => setTermYears(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="3"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Origination Fee (%)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="0.25" min={0}
                    value={feePct || ''}
                    onChange={(e) => setFeePct(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="1.0"
                  />
                </div>

                {/* Invalid state */}
                {!calc.valid && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                    <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                      Enter a loan amount above zero and a term of at least one month to compute a payment.
                    </p>
                  </div>
                )}

                {/* Live stat cards */}
                {calc.valid && (
                  <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Monthly Payment</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.payment)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{calc.months} payments</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Est. APR (with fee)</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtPct(calc.apr)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{ratePct}% rate + {feePct}% fee</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Interest</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalInterest)}</div>
                      <div className="text-[9px] text-muted-foreground/70">over full term</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">You Receive</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.proceeds)}</div>
                      <div className="text-[9px] text-muted-foreground/70">after {fmtUSD(calc.feeDollars)} fee</div>
                    </div>
                  </div>
                )}

                {/* Summary note */}
                {calc.valid && (
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    You borrow <span className="font-bold text-foreground">{fmtUSD(principal)}</span> but receive <span className="font-bold text-foreground">{fmtUSD(calc.proceeds)}</span> after the {fmtUSD(calc.feeDollars)} fee — and repay <span className="font-bold text-foreground">{fmtUSD(calc.totalPaid)}</span>, which is why the true APR is <span className="font-bold text-signal">{fmtPct(calc.apr)}</span>, not the quoted {ratePct}%.
                  </p>
                )}
              </div>
            </div>

            {/* RIGHT — live donut graph */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <DonutChart
                  ariaLabel={`Donut chart: interest is ${interestShare}% of the total repaid`}
                  segments={[
                    { label: 'Principal', value: principal, formatted: fmtUSD(principal), color: CHART_INK },
                    { label: 'Interest', value: interest, formatted: fmtUSD(interest), color: CHART_SIGNAL },
                  ]}
                  centerLabel="Total repaid"
                  centerValue={fmtUSD(principal + interest)}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — the ring splits your repayment into the principal you borrowed and the interest the lender earns.
              </p>
            </div>
          </div>

          {/* FULL WIDTH — yearly schedule */}
          {calc.valid && calc.years.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Year-by-Year Schedule</ChartLabel>
              <div className="max-h-96 overflow-y-auto rounded-lg border border-border/40">
                <Table>
                  <TableHeader className="sticky top-0 bg-muted/80 backdrop-blur">
                    <TableRow>
                      <TableHead className="text-xs uppercase tracking-wider">Year</TableHead>
                      <TableHead className="text-right text-xs uppercase tracking-wider">Principal Paid</TableHead>
                      <TableHead className="text-right text-xs uppercase tracking-wider">Interest Paid</TableHead>
                      <TableHead className="text-right text-xs uppercase tracking-wider">Balance End</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {calc.years.map((y) => (
                      <TableRow key={y.year}>
                        <TableCell className="text-xs font-semibold tabular-nums">{y.year}</TableCell>
                        <TableCell className="text-right text-xs tabular-nums text-foreground">{fmtUSD(y.principal)}</TableCell>
                        <TableCell className="text-right text-xs tabular-nums text-muted-foreground">{fmtUSD(y.interest)}</TableCell>
                        <TableCell className="text-right text-xs font-semibold tabular-nums">{fmtUSD(y.balance)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <p className="mt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Early years are interest-heavy because interest accrues on the largest balance — the split flips toward principal as the loan matures.
              </p>
            </div>
          )}
        </div>
      }
    />
  );
}
