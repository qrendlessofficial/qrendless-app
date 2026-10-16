'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import RelatedCalculatorTools from '@/components/shared/RelatedCalculatorTools';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DollarSign, TrendingUp, Table as TableIcon, Calendar,
} from 'lucide-react';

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

export default function LoanCalculatorClient() {
  const [loanAmount, setLoanAmount] = useState<number>(25000);
  const [annualRate, setAnnualRate] = useState<number>(7.5);
  const [termValue, setTermValue] = useState<number>(5);
  const [termUnit, setTermUnit] = useState<'years' | 'months'>('years');

  const numPayments = termUnit === 'years' ? termValue * 12 : termValue;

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

  return (
    <GeneratorToolShell toolFirst={true}
      title="Loan Calculator"
      seoTitle="Loan Calculator"
      seoDescription="Free loan calculator. Enter loan amount, annual interest rate, and term in years or months. See monthly payment, total paid, total interest, and a 3-month amortization sample."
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
        <div className="space-y-5">
          {/* Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Loan Amount ($)</label>
              <div className="relative">
                <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="number" inputMode="decimal" min={0}
                  value={loanAmount || ''}
                  onChange={(e) => setLoanAmount(parseNum(e.target.value))}
                  className="pl-8"
                  placeholder="25000"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Annual Interest Rate (%)</label>
              <Input
                type="number" inputMode="decimal" step="0.01" min={0}
                value={annualRate || ''}
                onChange={(e) => setAnnualRate(parseNum(e.target.value))}
                placeholder="7.5"
              />
            </div>
          </div>

          {/* Term */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Loan Term</label>
            <div className="flex gap-2">
              <Input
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
            <p className="text-[10px] text-muted-foreground/70 mt-1.5">= {numPayments} monthly payments</p>
          </div>

          {/* Big result */}
          <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Monthly Payment</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-foreground tabular-nums">{fmtUSD(calc.monthlyPayment)}</div>
            <div className="mt-2 text-[10px] text-muted-foreground">For a {fmtUSD(loanAmount)} loan over {numPayments} months at {annualRate}% APR</div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Paid</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalPaid)}</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Interest</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalInterest)}</div>
            </div>
          </div>

          {/* Amortization sample */}
          {calc.rows.length > 0 && (
            <div>
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Amortization Sample (first 3 months)</div>
              <div className="overflow-x-auto rounded-lg border border-border/40">
                <table className="w-full text-xs">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="px-2.5 py-2 text-left font-semibold text-muted-foreground">Month</th>
                      <th className="px-2.5 py-2 text-right font-semibold text-muted-foreground">Payment</th>
                      <th className="px-2.5 py-2 text-right font-semibold text-muted-foreground">Interest</th>
                      <th className="px-2.5 py-2 text-right font-semibold text-muted-foreground">Principal</th>
                      <th className="px-2.5 py-2 text-right font-semibold text-muted-foreground">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calc.rows.map((r) => (
                      <tr key={r.month} className="border-t border-border/30">
                        <td className="px-2.5 py-2 text-foreground">{r.month}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums text-foreground">{fmtUSD(r.payment)}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums text-muted-foreground">{fmtUSD(r.interest)}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums text-foreground">{fmtUSD(r.principal)}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums font-semibold text-foreground">{fmtUSD(r.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-muted-foreground/70 mt-1.5">Each payment is split between interest (cost of borrowing) and principal (reducing your loan balance). Over time, more of each payment goes to principal.</p>
            </div>
          )}
        </div>
      }
    relatedTools={<RelatedCalculatorTools currentHref="/loan-calculator/" />}
    />
  );
}
