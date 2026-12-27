'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Building, Receipt, Percent, TrendingUp } from '@/components/shared/sprite-icons';
import { amortizationPayment, amortizationSchedule, solveApr } from '@/lib/finance-math';

/**
 * Business Loan Calculator.
 *
 * payment       = amortizationPayment(P, rate, months)
 * totalInterest = payment×months − P
 * totalCost     = payment×months + fees      (fees are up-front, not financed)
 * netProceeds   = P − fees
 * APR           = solveApr(netProceeds, payment, months) — fee-inclusive bisection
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
  { icon: Receipt, title: '1. Enter the Offer', desc: 'Type the loan amount, the stated interest rate and the term in years — 5, 7 and 10 years are common SBA and term-loan lengths.' },
  { icon: Percent, title: '2. Add Up-Front Fees', desc: 'Include origination, underwriting and closing fees in dollars. They lower your net proceeds, and the APR is re-solved from that smaller amount.' },
  { icon: TrendingUp, title: '3. Compare True Cost', desc: 'Judge offers by the APR and the total cost bar (payments + fees), not the monthly payment — a longer term hides extra interest behind a smaller number.' },
];

export default function BusinessLoanCalculatorClient({ faqs }: Props) {
  const [amount, setAmount] = useState<number>(250000);
  const [ratePct, setRatePct] = useState<number>(9.0);
  const [termYears, setTermYears] = useState<number>(10);
  const [feesDollars, setFeesDollars] = useState<number>(2000);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const P = Math.max(0, amount);
    const rate = Math.max(0, ratePct);
    const fees = Math.max(0, feesDollars);
    const months = Math.max(0, Math.round((termYears || 0) * 12));
    const payment = amortizationPayment(P, rate, months);
    const valid = P > 0 && months > 0 && payment > 0;
    if (!valid) {
      return { valid, payment: 0, months, totalInterest: NaN, totalPaid: NaN, totalCost: NaN, netProceeds: P - fees, apr: NaN, years: [] as YearRow[] };
    }
    const totalPaid = payment * months;
    const totalInterest = totalPaid - P;
    const netProceeds = Math.max(0, P - fees);
    const totalCost = totalPaid + fees;
    const apr = solveApr(netProceeds, payment, months);
    const years = yearlyRows(amortizationSchedule(P, rate, months, 0));
    return { valid, payment, months, totalInterest, totalPaid, totalCost, netProceeds, apr, years };
  }, [amount, ratePct, termYears, feesDollars]);

  const principal = Math.max(0, amount);
  const interest = isFinite(calc.totalInterest) && calc.totalInterest > 0 ? calc.totalInterest : 0;
  const fees = Math.max(0, feesDollars);

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Business Loan Calculator"
      seoTitle="Business Loan Calculator"
      seoDescription="Free business loan calculator. Enter amount, rate, term and up-front fees to see the monthly payment, total interest, fee-inclusive APR, total cost of financing and a yearly schedule."
      icon={Building}
      statusNote="100% on-device"
      tagline="Payment, APR and total cost of financing for any business term loan."
      features={[
        { icon: Building, title: 'Built for Term Loans', desc: 'Sized for real business financing — the default models a $250,000 loan at 9% over 10 years (≈ $3,166.89/mo), typical of SBA 7(a) and bank term deals.' },
        { icon: Receipt, title: 'Fees Priced Into the APR', desc: 'Origination, underwriting and closing fees reduce net proceeds, so the APR column reflects the true cost — a $2,000 fee stack moves the needle most on short terms.' },
        { icon: Percent, title: 'Total Cost of Financing', desc: 'See all three cost buckets side by side: principal repaid, interest paid, and up-front fees — plus the all-in total you will hand over for the capital.' },
        { icon: TrendingUp, title: 'Year-by-Year Schedule', desc: 'A scrollable yearly table of principal, interest and balance helps you match debt service against projected cash flow before you sign.' },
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
                    type="number" inputMode="decimal" step="5000" min={0}
                    value={amount || ''}
                    onChange={(e) => setAmount(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="250000"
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
                      placeholder="9.0"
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
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Up-Front Fees ($)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="100" min={0}
                    value={feesDollars || ''}
                    onChange={(e) => setFeesDollars(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="2000"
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
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Est. APR (with fees)</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtPct(calc.apr)}</div>
                      <div className="text-[9px] text-muted-foreground/70">net proceeds {fmtUSD(calc.netProceeds)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Interest</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalInterest)}</div>
                      <div className="text-[9px] text-muted-foreground/70">over {termYears} years</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Cost</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalCost)}</div>
                      <div className="text-[9px] text-muted-foreground/70">payments + {fmtUSD(fees)} fees</div>
                    </div>
                  </div>
                )}

                {/* Summary note */}
                {calc.valid && (
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    The business receives <span className="font-bold text-foreground">{fmtUSD(calc.netProceeds)}</span> after fees and repays <span className="font-bold text-foreground">{fmtUSD(calc.totalCost)}</span> all-in — the fees push the effective APR to <span className="font-bold text-signal">{fmtPct(calc.apr)}</span> versus the {ratePct}% note rate.
                  </p>
                )}
              </div>
            </div>

            {/* RIGHT — live comparison bars */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <CompareBars
                  ariaLabel="Bar chart comparing principal, interest and up-front fees"
                  rows={[
                    { label: 'Principal', value: principal, formatted: fmtUSD(principal), color: CHART_INK },
                    { label: 'Interest', value: interest, formatted: fmtUSD(interest), color: CHART_SIGNAL },
                    { label: 'Fees', value: fees, formatted: fmtUSD(fees), color: CHART_PRIMARY },
                  ]}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — every dollar this financing costs splits into principal, interest and the fee stack charged at closing.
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
                Match each year of debt service against your cash-flow forecast — interest dominates the early years on any amortizing term loan.
              </p>
            </div>
          )}
        </div>
      }
    />
  );
}
