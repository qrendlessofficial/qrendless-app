'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DonutChart, ChartLabel, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Table2, Receipt, TrendingDown, CalendarDays } from '@/components/shared/sprite-icons';
import { amortizationSchedule } from '@/lib/finance-math';

/**
 * Amortization Calculator — full schedule for a fixed-rate loan.
 *
 * payment = P·i / (1 − (1+i)^−n)  (via amortizationSchedule)
 * interest(n) = balance(n) × i ; principal(n) = payment − interest(n) + extra
 * Yearly rows group monthly rows: principal, interest, and ending balance per year.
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
  if (y === 0) return `${mo} mo`;
  return mo === 0 ? `${y} yr` : `${y} yr ${mo} mo`;
}

function parseNum(s: string): number {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

interface Props { faqs: { q: string; a: string }[] }

export default function AmortizationCalculatorClient({ faqs }: Props) {
  const [amount, setAmount] = useState<number>(300000);
  const [ratePct, setRatePct] = useState<number>(6.5);
  const [years, setYears] = useState<number>(30);
  const [extra, setExtra] = useState<number>(0);

  const calc = useMemo(() => {
    const P = Math.max(0, amount);
    const months = Math.max(1, Math.round(Math.max(0, years) * 12));
    const valid = P > 0 && years > 0 && ratePct >= 0;
    const sched = valid ? amortizationSchedule(P, ratePct, months, Math.max(0, extra)) : null;
    const ok = !!sched && sched.rows.length > 0;

    // Year-by-year grouping of the monthly schedule.
    const yearRows: { year: number; principal: number; interest: number; balance: number }[] = [];
    if (ok && sched) {
      const byYear = new Map<number, { principal: number; interest: number; balance: number }>();
      for (const r of sched.rows) {
        const y = Math.ceil(r.n / 12);
        const cur = byYear.get(y) ?? { principal: 0, interest: 0, balance: r.balance };
        cur.principal += r.principal;
        cur.interest += r.interest;
        cur.balance = r.balance;
        byYear.set(y, cur);
      }
      for (const [year, v] of byYear) yearRows.push({ year, ...v });
    }

    const first = ok && sched ? sched.rows[0] : null;
    const principalShare = ok && sched && sched.totalPaid > 0
      ? Math.round((P / sched.totalPaid) * 100)
      : 0;

    return {
      valid, ok, sched, yearRows, first, principalShare,
      payment: ok && sched ? sched.payment : NaN,
      totalInterest: ok && sched ? sched.totalInterest : NaN,
      totalPaid: ok && sched ? sched.totalPaid : NaN,
      months: ok && sched ? sched.months : 0,
    };
  }, [amount, ratePct, years, extra]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Amortization Calculator"
      seoTitle="Amortization Calculator"
      seoDescription="Enter loan amount, annual rate, and term to get the monthly payment, total interest, and a year-by-year amortization table with optional extra principal."
      icon={Table2}
      statusNote="100% on-device"
      tagline="Month-by-month principal and interest for any fixed-rate loan."
      features={[
        { icon: Table2, title: 'Year-by-Year Table', desc: 'The full schedule grouped by calendar year — principal paid, interest paid, and ending balance for every year of the term, scrollable even on a 30-year loan.' },
        { icon: Receipt, title: 'Payment & Cost Totals', desc: 'Monthly principal-and-interest payment, total interest over the life of the loan, and total paid — the three numbers that decide whether a loan is affordable.' },
        { icon: TrendingDown, title: 'Extra-Principal Modeling', desc: 'Add any extra monthly principal (default $0) and the schedule re-simulates payment by payment, exactly like a lender applies it, shortening payoff automatically.' },
        { icon: CalendarDays, title: 'Sees the Interest Flip', desc: 'Watch the principal-vs-interest donut move as you edit the rate or term — early payments are interest-heavy, and the table shows the exact year the split flips.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Receipt, title: '1. Enter Loan Basics', desc: 'Type the loan amount, annual interest rate, and term in years — defaults are a $300,000 loan at 6.5% for 30 years.' },
        { icon: TrendingDown, title: '2. Add Extra Principal (Optional)', desc: 'Enter any additional monthly principal — $50, $100, whatever you plan to pay — and every year of the table recomputes instantly.' },
        { icon: CalendarDays, title: '3. Read the Schedule', desc: 'Check the payment and totals up top, then scroll the year-by-year table to see when principal overtakes interest and when the balance hits zero.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="amort-amount">Loan Amount ($)</label>
                    <NumberInput id="amort-amount" type="number" inputMode="decimal" step="1000" min={0}
                      value={amount || ''}
                      onChange={(e) => setAmount(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="300000" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="amort-rate">Rate (% / yr)</label>
                    <NumberInput id="amort-rate" type="number" inputMode="decimal" step="0.05" min={0}
                      value={ratePct || ''}
                      onChange={(e) => setRatePct(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="6.5" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="amort-years">Term (Years)</label>
                    <NumberInput id="amort-years" type="number" inputMode="numeric" step="1" min={1}
                      value={years || ''}
                      onChange={(e) => setYears(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="30" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="amort-extra">Extra Monthly Principal ($)</label>
                    <NumberInput id="amort-extra" type="number" inputMode="decimal" step="25" min={0}
                      value={extra || ''}
                      onChange={(e) => setExtra(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="0" />
                  </div>
                </div>

                {/* Live stat cards */}
                <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Monthly Payment</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.payment)}</div>
                    <div className="text-[9px] text-muted-foreground/70">principal + interest</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Interest</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalInterest)}</div>
                    <div className="text-[9px] text-muted-foreground/70">cost of borrowing</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Paid</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalPaid)}</div>
                    <div className="text-[9px] text-muted-foreground/70">principal + interest</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Payoff Time</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.ok ? fmtMonths(calc.months) : '—'}</div>
                    <div className="text-[9px] text-muted-foreground/70">{calc.sched && extra > 0 ? 'shortened by extra payments' : 'at scheduled payments'}</div>
                  </div>
                </div>

                {/* Summary note */}
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  {calc.ok && calc.first ? (
                    <>
                      Amortization front-loads interest — your first payment is{' '}
                      <span className="font-bold text-signal">{fmtUSD(calc.first.interest)}</span> interest vs only{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.first.principal)}</span> principal.{' '}
                      <span className="font-bold text-signal">{calc.principalShare}%</span> of everything you pay is principal.
                    </>
                  ) : (
                    <>Enter a positive loan amount and term to generate the amortization schedule.</>
                  )}
                </p>

                {!calc.valid && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] text-red-500">
                    Invalid loan: the amount must be greater than 0 and the term at least 1 year.
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT — live donut */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <DonutChart
                  ariaLabel={`Donut chart: principal is ${calc.principalShare}% of total paid on this loan`}
                  segments={[
                    { label: 'Principal', value: calc.ok ? Math.max(0, amount) : 0, formatted: fmtUSD(Math.max(0, amount)), color: CHART_INK },
                    { label: 'Interest', value: calc.ok ? calc.totalInterest : 0, formatted: fmtUSD(calc.totalInterest), color: CHART_SIGNAL },
                  ]}
                  centerLabel="Principal share"
                  centerValue={`${calc.principalShare}%`}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — the ring splits every dollar this loan will cost you between the amount borrowed and the interest charged.
              </p>
            </div>
          </div>

          {/* Year-by-year schedule table */}
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Year-by-Year Amortization Schedule</ChartLabel>
            {calc.yearRows.length > 0 ? (
              <div className="max-h-96 overflow-y-auto rounded-lg border border-border/40">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-mono text-[10px] uppercase tracking-wider">Year</TableHead>
                      <TableHead className="text-right font-mono text-[10px] uppercase tracking-wider">Principal Paid</TableHead>
                      <TableHead className="text-right font-mono text-[10px] uppercase tracking-wider">Interest Paid</TableHead>
                      <TableHead className="text-right font-mono text-[10px] uppercase tracking-wider">Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {calc.yearRows.map((row) => (
                      <TableRow key={row.year}>
                        <TableCell className="font-mono text-[12px] font-bold tabular-nums">{row.year}</TableCell>
                        <TableCell className="text-right font-mono text-[12px] tabular-nums text-foreground">{fmtUSD(row.principal)}</TableCell>
                        <TableCell className="text-right font-mono text-[12px] tabular-nums text-muted-foreground">{fmtUSD(row.interest)}</TableCell>
                        <TableCell className="text-right font-mono text-[12px] tabular-nums text-foreground">{fmtUSD(row.balance)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                <Table2 className="mx-auto mb-2 h-6 w-6 text-muted-foreground/50" />
                <p className="text-[12px] text-muted-foreground">Enter a loan amount, rate, and term above to generate the year-by-year schedule.</p>
              </div>
            )}
            <p className="mt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Each row sums 12 monthly payments — the balance column shows what you still owe at the end of that year.
            </p>
          </div>
        </div>
      }
    />
  );
}
