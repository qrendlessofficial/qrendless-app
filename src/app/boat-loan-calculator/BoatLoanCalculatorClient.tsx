'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { ChartLabel, DonutChart, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Car, Receipt, Percent, CalendarDays } from '@/components/shared/sprite-icons';
import { amortizationPayment, amortizationSchedule } from '@/lib/finance-math';

/**
 * Boat Loan Calculator.
 *
 * loan    = price × (1 − down%) × (1 + tax%)     (tax financed with the hull)
 * payment = amortizationPayment(loan, rate, months)
 * totalInterest = payment×months − loan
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
  { icon: Receipt, title: '1. Price the Boat', desc: 'Enter the negotiated purchase price and your down payment percentage — 10–20% down is typical for marine lenders.' },
  { icon: Percent, title: '2. Add Rate, Tax and Term', desc: 'Enter the quoted APR, your state\u2019s sales tax (leave 0% if you\u2019ll pay it at closing) and the term — often 10–20 years on boats.' },
  { icon: CalendarDays, title: '3. Review the Schedule', desc: 'Check the monthly payment, total interest and the yearly balance table to see how long the vessel stays underwater — literally and financially.' },
];

export default function BoatLoanCalculatorClient({ faqs }: Props) {
  const [price, setPrice] = useState<number>(45000);
  const [downPct, setDownPct] = useState<number>(10);
  const [ratePct, setRatePct] = useState<number>(8.5);
  const [termYears, setTermYears] = useState<number>(12);
  const [taxPct, setTaxPct] = useState<number>(0);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const p = Math.max(0, price);
    const down = Math.min(100, Math.max(0, downPct));
    const rate = Math.max(0, ratePct);
    const tax = Math.max(0, taxPct);
    const months = Math.max(0, Math.round((termYears || 0) * 12));
    const downDollars = p * (down / 100);
    const taxDollars = p * (1 - down / 100) * (tax / 100);
    const loan = p * (1 - down / 100) * (1 + tax / 100);
    const payment = amortizationPayment(loan, rate, months);
    const valid = loan > 0 && months > 0 && payment > 0;
    const totalInterest = valid ? payment * months - loan : NaN;
    const totalPaid = valid ? payment * months : NaN;
    const years = valid ? yearlyRows(amortizationSchedule(loan, rate, months, 0)) : [];
    return { valid, loan, payment, months, downDollars, taxDollars, totalInterest, totalPaid, years };
  }, [price, downPct, ratePct, termYears, taxPct]);

  const interest = isFinite(calc.totalInterest) && calc.totalInterest > 0 ? calc.totalInterest : 0;
  const interestShare = calc.loan + interest > 0 ? Math.round((interest / (calc.loan + interest)) * 100) : 0;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Boat Loan Calculator"
      seoTitle="Boat Loan Calculator"
      seoDescription="Free boat loan calculator. Enter price, down payment %, APR, term and sales tax to get the amount financed, monthly payment, total interest and a year-by-year payoff table."
      icon={Car}
      statusNote="100% on-device"
      tagline="Monthly payment and true cost for a boat purchase with down payment and tax."
      features={[
        { icon: Car, title: 'Marine Deal Structure', desc: 'Models the loan the way marine lenders do: price × (1 − down%) × (1 + tax%) — so a $45,000 boat with 10% down finances $40,500, tax included when you roll it in.' },
        { icon: Receipt, title: 'Down + Tax Visibility', desc: 'See exactly how much your down payment saves you and how much sales tax is being financed — both shown in dollars, not just percentages.' },
        { icon: Percent, title: 'Long-Term Interest Reality', desc: 'Boat terms stretch 10–20 years. The total-interest card and donut make the cost of stretching from 10 to 15 years impossible to miss.' },
        { icon: CalendarDays, title: '12-Year Yearly Table', desc: 'A scrollable year-by-year schedule of principal, interest and remaining balance across the full term — default models 12 years at 8.5%.' },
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
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Boat Price ($)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="500" min={0}
                    value={price || ''}
                    onChange={(e) => setPrice(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="45000"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Down Payment (%)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="1" min={0}
                      value={downPct || ''}
                      onChange={(e) => setDownPct(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="10"
                    />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Interest Rate (%)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="0.25" min={0}
                      value={ratePct || ''}
                      onChange={(e) => setRatePct(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="8.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Term (Years)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="1" min={0}
                      value={termYears || ''}
                      onChange={(e) => setTermYears(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="12"
                    />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Sales Tax (%)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="0.5" min={0}
                      value={taxPct || ''}
                      onChange={(e) => setTaxPct(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="0"
                    />
                  </div>
                </div>

                {/* Invalid state */}
                {!calc.valid && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                    <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                      Enter a price above zero and a term of at least one month to compute a payment.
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
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Amount Financed</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.loan)}</div>
                      <div className="text-[9px] text-muted-foreground/70">incl. {fmtUSD(calc.taxDollars)} tax</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Interest</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalInterest)}</div>
                      <div className="text-[9px] text-muted-foreground/70">over full term</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Down Payment</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.downDollars)}</div>
                      <div className="text-[9px] text-muted-foreground/70">paid at closing</div>
                    </div>
                  </div>
                )}

                {/* Summary note */}
                {calc.valid && (
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    A <span className="font-bold text-foreground">{fmtUSD(price)}</span> boat with {downPct}% down and {taxPct}% tax finances <span className="font-bold text-foreground">{fmtUSD(calc.loan)}</span> — at {ratePct}% for {termYears} years that\u2019s <span className="font-bold text-signal">{fmtUSD(calc.payment)}</span>/month and {fmtUSD(calc.totalInterest)} in interest.
                  </p>
                )}
              </div>
            </div>

            {/* RIGHT — live donut graph */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <DonutChart
                  ariaLabel={`Donut chart: interest is ${interestShare}% of the total paid for the boat`}
                  segments={[
                    { label: 'Down Payment', value: calc.downDollars, formatted: fmtUSD(calc.downDollars), color: CHART_PRIMARY },
                    { label: 'Principal', value: calc.loan, formatted: fmtUSD(calc.loan), color: CHART_INK },
                    { label: 'Interest', value: interest, formatted: fmtUSD(interest), color: CHART_SIGNAL },
                  ]}
                  centerLabel="Total outlay"
                  centerValue={fmtUSD(calc.downDollars + calc.loan + interest)}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — the ring shows the closing down payment plus everything the note itself will cost you.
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
                Compare each year\u2019s balance against the boat\u2019s depreciating value — long marine terms can leave you upside-down for years.
              </p>
            </div>
          )}
        </div>
      }
    />
  );
}
