'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { NumberInput } from '@/components/ui/number-input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DonutChart, ChartLabel, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { DollarSign, TrendingUp, Table as TableIcon, Calendar, Landmark, Calculator } from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Loan Calculator — fixed-rate, fully-amortizing loan.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Formula:  M = P × [r(1+r)^n] / [(1+r)^n - 1]
 *   P = loan amount (principal)
 *   r = monthly interest rate = annualRate / 100 / 12
 *   n = total number of monthly payments
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

type Row = { month: number; payment: number; interest: number; principal: number; balance: number };

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: DollarSign,
    title: '1. Enter Loan Amount',
    desc: 'Type the principal you want to borrow — the amount the bank hands you before any interest is added. For a car loan, this is the vehicle price minus your down payment.',
  },
  {
    icon: Calendar,
    title: '2. Set Rate + Term',
    desc: 'Enter the annual interest rate (APR) as a percent and the loan term — pick years or months. 5 years = 60 monthly payments; the tool converts automatically.',
  },
  {
    icon: Calculator,
    title: '3. See Monthly Payment + Interest',
    desc: 'Get the monthly payment, total paid over the loan life, total interest cost, and a 3-month amortization sample showing how each payment splits between interest and principal.',
  },
];

export default function LoanCalculatorClient() {
  const [loanAmount, setLoanAmount] = useState<number>(25000);
  const [annualRate, setAnnualRate] = useState<number>(7.5);
  const [termValue, setTermValue] = useState<number>(5);
  const [termUnit, setTermUnit] = useState<'years' | 'months'>('years');

  const numPayments = Math.round(termUnit === 'years' ? termValue * 12 : termValue);

  const calc = useMemo(() => {
    const P = Math.max(0, loanAmount);
    const r = (Math.max(0, annualRate) / 100) / 12;
    let monthlyPayment = 0;
    if (numPayments > 0) {
      if (r === 0) monthlyPayment = P / numPayments;
      else {
        const factor = Math.pow(1 + r, numPayments);
        monthlyPayment = P * (r * factor) / (factor - 1);
      }
    }
    const totalPaid = monthlyPayment * numPayments;
    const totalInterest = Math.max(0, totalPaid - P);

    // First 3 months amortization sample
    const rows: Row[] = [];
    let balance = P;
    const maxRows = Math.min(3, numPayments);
    for (let i = 1; i <= maxRows; i++) {
      const interest = balance * r;
      const principal = monthlyPayment - interest;
      balance = Math.max(0, balance - principal);
      rows.push({ month: i, payment: monthlyPayment, interest, principal, balance });
    }
    return { monthlyPayment, totalPaid, totalInterest, rows };
  }, [loanAmount, annualRate, numPayments]);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  // Presentation-only: percent of every repaid dollar that is interest (for the live donut).
  const interestSharePct = calc.totalPaid > 0 ? Math.round((calc.totalInterest / calc.totalPaid) * 100) : 0;

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/loan-calculator.webp"
          alt="Free online loan calculator showing monthly payment, total interest, and payoff schedule for any loan amount"
        />
      }
      title="Loan Calculator"
      seoTitle="Loan Calculator"
      seoDescription="Free loan calculator. Enter loan amount, annual interest rate, and term in years or months. See monthly payment, total paid, total interest, and a 3-month amortization sample."
      icon={Landmark}
      statusNote="100% on-device"
      tagline="Monthly payment, total interest and the true cost of borrowing."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/loan-calculator/" family="Calculators" />}
      features={[
        { icon: DollarSign, title: 'Monthly Payment', desc: 'Standard amortization formula M = P × [r(1+r)^n] / [(1+r)^n - 1] computes the exact monthly payment for any fixed-rate loan.' },
        { icon: TrendingUp, title: 'Total Interest', desc: 'See exactly how much you will pay in interest over the life of the loan, plus total of all payments combined.' },
        { icon: Calendar, title: 'Years or Months', desc: 'Toggle the loan term between years and months. Perfect for short-term personal loans or long mortgages on the same form.' },
        { icon: TableIcon, title: 'Amortization Sample', desc: 'A 3-month preview shows how each payment splits between interest and principal — and your declining balance over time.' },
      ]}
      faqs={[
        { q: 'How is the monthly payment calculated?', a: 'Using the standard amortization formula: M = P × [r(1+r)^n] / [(1+r)^n - 1], where P is loan amount, r is monthly interest rate (annual ÷ 12), and n is total number of monthly payments.' },
        { q: 'What does the loan term toggle do?', a: 'You can enter the term in years (e.g. 5 years = 60 payments) or directly in months. The calculator converts internally to the total number of monthly payments used in the formula.' },
        { q: 'Does this work for any type of loan?', a: 'Yes. The formula applies to any fixed-rate, fully-amortizing loan: personal loans, auto loans, student loans, mortgages without escrow. Variable-rate and interest-only loans are not supported.' },
        { q: 'Is my financial data sent to a server?', a: 'No. All calculations run entirely in your browser using JavaScript. Your loan amount and rate never leave your device.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                {/* Inputs */}
                <div className="grid grid-cols-1 xs:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="loan-amount" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Loan Amount ($)</label>
                    <div className="relative">
                      <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <NumberInput
                        type="number" inputMode="decimal" min={0}
                        value={loanAmount || ''}
                        onChange={(e) => setLoanAmount(parseNum(e.target.value))}
                        className="pl-8"
                        placeholder="25000"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="loan-rate" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Interest Rate (% / year)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="0.01" min={0}
                      value={annualRate || ''}
                      onChange={(e) => setAnnualRate(parseNum(e.target.value))}
                      placeholder="7.5"
                    />
                  </div>
                </div>

                {/* Term */}
                <div>
                  <label htmlFor="loan-term" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Term</label>
                  <div className="flex gap-2">
                    <NumberInput
                      type="number" inputMode="numeric" min={1}
                      value={termValue || ''}
                      onChange={(e) => setTermValue(Math.max(1, parseNum(e.target.value)))}
                      className="flex-1"
                      placeholder="5"
                    />
                    <Tabs value={termUnit} onValueChange={(v) => setTermUnit(v as 'years' | 'months')}>
                      <TabsList className="h-9">
                        <TabsTrigger value="years" className="text-xs px-3">Years</TabsTrigger>
                        <TabsTrigger value="months" className="text-xs px-3">Months</TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>
                  <p className="mt-1.5 font-mono text-[10px] text-muted-foreground/70">= {numPayments} monthly payments</p>
                </div>

                {/* Live stat cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 border-t border-border pt-4">
                  <div className="flex items-baseline justify-between gap-2 rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Monthly</div>
                    <div className="whitespace-nowrap text-base sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.monthlyPayment)}</div>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Interest</div>
                    <div className="whitespace-nowrap text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalInterest)}</div>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Paid</div>
                    <div className="whitespace-nowrap text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalPaid)}</div>
                  </div>
                </div>

                {/* Note */}
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  Pay <span className="font-bold text-signal">{fmtUSD(calc.monthlyPayment)}</span>/mo for{' '}
                  <span className="font-bold text-foreground">{termValue} {termUnit}</span> at{' '}
                  <span className="font-bold text-foreground">{annualRate}%</span> —{' '}
                  <span className="font-bold text-signal">{interestSharePct}%</span> of everything you pay is interest.
                </p>
              </div>
            </div>

            {/* RIGHT — live donut graph */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <DonutChart
                  ariaLabel={`Donut chart: ${interestSharePct}% of total paid is interest`}
                  segments={[
                    { label: 'Principal', value: Math.max(0, loanAmount), formatted: fmtUSD(Math.max(0, loanAmount)), color: CHART_INK },
                    { label: 'Interest', value: calc.totalInterest, formatted: fmtUSD(calc.totalInterest), color: CHART_SIGNAL },
                  ]}
                  centerLabel="Interest share"
                  centerValue={`${interestSharePct}%`}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — the ring splits every dollar you repay between principal and interest.
              </p>
            </div>
          </div>

          {/* Amortization sample — full width */}
          {calc.rows.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Amortization Sample (first 3 months)</div>
                <div className="font-mono text-[10px] text-muted-foreground/70">payment = interest + principal</div>
              </div>
              <div className="overflow-x-auto rounded-lg border border-border/40">
                <table className="w-full text-xs">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="px-2 sm:px-2.5 py-2 text-left font-semibold text-muted-foreground">Month</th>
                      <th className="px-2 sm:px-2.5 py-2 text-right font-semibold text-muted-foreground">Payment</th>
                      <th className="px-2 sm:px-2.5 py-2 text-right font-semibold text-muted-foreground">Interest</th>
                      <th className="px-2 sm:px-2.5 py-2 text-right font-semibold text-muted-foreground">Principal</th>
                      <th className="px-2 sm:px-2.5 py-2 text-right font-semibold text-muted-foreground">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calc.rows.map((r) => (
                      <tr key={r.month} className="border-t border-border/30">
                        <td className="px-2 sm:px-2.5 py-2 text-foreground">{r.month}</td>
                        <td className="px-2 sm:px-2.5 py-2 text-right whitespace-nowrap tabular-nums text-foreground">{fmtUSD(r.payment)}</td>
                        <td className="px-2 sm:px-2.5 py-2 text-right whitespace-nowrap tabular-nums text-muted-foreground">{fmtUSD(r.interest)}</td>
                        <td className="px-2 sm:px-2.5 py-2 text-right whitespace-nowrap tabular-nums text-foreground">{fmtUSD(r.principal)}</td>
                        <td className="px-2 sm:px-2.5 py-2 text-right whitespace-nowrap tabular-nums font-semibold text-foreground">{fmtUSD(r.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground/70">Each payment is split between interest (cost of borrowing) and principal (reducing your loan balance). Over time, more of each payment goes to principal.</p>
            </div>
          )}
        </div>
      }
    howItWorks={HOW_IT_WORKS}
        />
  );
}
