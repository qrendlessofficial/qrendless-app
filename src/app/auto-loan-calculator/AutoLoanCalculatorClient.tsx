'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import {
  Car, DollarSign, TrendingUp, Table as TableIcon,
} from 'lucide-react';

/**
 * Auto Loan Calculator — fixed-rate car loan with tax + trade-in.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Loan amount = vehiclePrice − downPayment − tradeInValue
 * (sales tax paid upfront, separate from the loan)
 *
 * Monthly payment (standard amortization):
 *   M = P × r(1 + r)^n / ((1 + r)^n − 1)
 *   P = loan amount
 *   r = monthly interest = annualRate / 100 / 12
 *   n = loan term in months
 *
 * Total interest = M × n − P
 * Total cost     = vehiclePrice + totalInterest − downPayment
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

const parseNum = (s: string): number => {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
};

type Row = {
  month: number;
  payment: number;
  interest: number;
  principal: number;
  balance: number;
};

const TERM_OPTIONS = [24, 36, 48, 60, 72, 84];

export default function AutoLoanCalculatorClient() {
  const [vehiclePrice, setVehiclePrice] = useState<number>(30000);
  const [downPayment, setDownPayment] = useState<number>(5000);
  const [tradeIn, setTradeIn] = useState<number>(2000);
  const [loanTerm, setLoanTerm] = useState<number>(60);
  const [annualRate, setAnnualRate] = useState<number>(6.5);
  const [salesTaxRate, setSalesTaxRate] = useState<number>(7);

  const calc = useMemo(() => {
    const price = Math.max(0, vehiclePrice);
    const down = Math.max(0, Math.min(downPayment, price));
    const trade = Math.max(0, Math.min(tradeIn, price - down));
    const P = Math.max(0, price - down - trade);
    const r = (Math.max(0, annualRate) / 100) / 12;
    const n = Math.max(1, loanTerm);
    const taxRate = Math.max(0, salesTaxRate) / 100;
    // Most US states tax on (price − trade-in)
    const salesTax = Math.max(0, (price - trade) * taxRate);

    let monthlyPayment = 0;
    if (n > 0) {
      if (r === 0) monthlyPayment = P / n;
      else {
        const factor = Math.pow(1 + r, n);
        monthlyPayment = (P * (r * factor)) / (factor - 1);
      }
    }

    const totalPaid = monthlyPayment * n;
    const totalInterest = Math.max(0, totalPaid - P);
    // Total cost (per spec): vehicle price + total interest − down payment
    const totalCost = price + totalInterest - down;

    // Amortization summary — first 3 months + key milestones
    const rows: Row[] = [];
    let balance = P;
    const sampleMonths = Math.min(3, n);
    for (let i = 1; i <= sampleMonths; i++) {
      const interest = balance * r;
      const principal = monthlyPayment - interest;
      balance = Math.max(0, balance - principal);
      rows.push({
        month: i,
        payment: monthlyPayment,
        interest,
        principal,
        balance,
      });
    }

    return {
      loanAmount: P,
      salesTax,
      monthlyPayment,
      totalPaid,
      totalInterest,
      totalCost,
      rows,
    };
  }, [vehiclePrice, downPayment, tradeIn, loanTerm, annualRate, salesTaxRate]);

  return (
    <GeneratorToolShell toolFirst={true}
      title="Auto Loan Calculator"
      seoTitle="Auto Loan Calculator"
      seoDescription="Calculate your car loan payment. Enter vehicle price, down payment, trade-in value, loan term (24-84 months), interest rate, and sales tax. See loan amount, monthly payment, total interest, and total cost. 100% browser-based, no signup."
      features={[
        { icon: Car, title: 'Trade-In & Tax', desc: 'Account for trade-in value and state sales tax. Most states tax on (price − trade-in), so reducing your taxable basis with a trade-in can lower your up-front cash needed.' },
        { icon: DollarSign, title: 'Monthly Payment', desc: 'Standard amortization formula M = P × r(1+r)^n / ((1+r)^n − 1) computes the exact monthly payment for any auto-loan term from 24 to 84 months.' },
        { icon: TrendingUp, title: 'Total Interest', desc: 'See exactly how much interest you will pay over the life of the loan — useful for comparing 36 vs 60 vs 72 month terms or different APR offers.' },
        { icon: TableIcon, title: 'Amortization Sample', desc: 'A 3-month preview shows how each payment splits between interest and principal, plus your declining loan balance in the first months.' },
      ]}
      faqs={[
        { q: 'How is the loan amount calculated?', a: 'Loan amount = vehicle price − down payment − trade-in value. Sales tax is computed separately and assumed to be paid up-front (not financed in the loan). Most US states tax on (price − trade-in), which the calculator follows.' },
        { q: 'How is the monthly payment calculated?', a: 'Using the standard fixed-rate amortization formula: M = P × r(1+r)^n / ((1+r)^n − 1), where P is the loan amount, r is the monthly interest rate (annual rate ÷ 12), and n is the loan term in months.' },
        { q: 'What does "Total Cost" include?', a: 'Total Cost = vehicle price + total interest − down payment. It represents the all-in cost of the car over the life of the loan, excluding sales tax (which you pay up-front). Use it to compare the true cost of longer vs shorter terms.' },
        { q: 'Should I take a 60 or 72 month loan?', a: 'Shorter terms have higher monthly payments but much lower total interest. Use the calculator to compare: a 60-month vs 72-month loan at the same rate shows you exactly how much extra interest the longer term costs.' },
        { q: 'Is my financial information private?', a: 'Yes. All calculations run entirely in your browser using JavaScript. Your vehicle price, down payment, and trade-in value never leave your device — no signup, no server, no tracking.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Vehicle price */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Vehicle Price ($)</label>
            <div className="relative">
              <Car className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                type="number" inputMode="decimal" min={0}
                value={vehiclePrice || ''}
                onChange={(e) => setVehiclePrice(parseNum(e.target.value))}
                className="pl-8"
                placeholder="30000"
              />
            </div>
          </div>

          {/* Down payment + trade-in */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Down Payment ($)</label>
              <div className="relative">
                <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="number" inputMode="decimal" min={0}
                  value={downPayment || ''}
                  onChange={(e) => setDownPayment(parseNum(e.target.value))}
                  className="pl-8"
                  placeholder="5000"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Trade-In Value ($)</label>
              <Input
                type="number" inputMode="decimal" min={0}
                value={tradeIn || ''}
                onChange={(e) => setTradeIn(parseNum(e.target.value))}
                placeholder="2000"
              />
            </div>
          </div>

          {/* Term + rate + tax */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Interest Rate (%)</label>
              <Input
                type="number" inputMode="decimal" step="0.01" min={0}
                value={annualRate || ''}
                onChange={(e) => setAnnualRate(parseNum(e.target.value))}
                placeholder="6.5"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Sales Tax (%)</label>
              <Input
                type="number" inputMode="decimal" step="0.01" min={0}
                value={salesTaxRate || ''}
                onChange={(e) => setSalesTaxRate(parseNum(e.target.value))}
                placeholder="7"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Loan Term</label>
              <select
                value={loanTerm}
                onChange={(e) => setLoanTerm(parseInt(e.target.value, 10))}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
              >
                {TERM_OPTIONS.map(t => (
                  <option key={t} value={t}>{t} months ({t / 12} yr)</option>
                ))}
              </select>
            </div>
          </div>

          {/* Big result — monthly payment */}
          <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Monthly Payment</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-foreground tabular-nums">{fmtUSD(calc.monthlyPayment)}</div>
            <div className="mt-2 text-[10px] text-muted-foreground">
              For a {fmtUSD(vehiclePrice)} car · {fmtUSD(downPayment)} down · {fmtUSD(tradeIn)} trade · {loanTerm} mo at {annualRate}% APR
            </div>
          </div>

          {/* 4-grid summary */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Loan Amount</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.loanAmount)}</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Sales Tax</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.salesTax)}</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Interest</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalInterest)}</div>
            </div>
            <div className="rounded-lg border border-primary/40 bg-primary/5 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Cost</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalCost)}</div>
            </div>
          </div>

          {/* Cash due at signing helper */}
          <div className="rounded-lg border border-border/40 bg-muted/20 p-3 text-[11px] text-muted-foreground leading-relaxed">
            <span className="font-semibold text-foreground">Cash due at signing:</span>{' '}
            {fmtUSD(downPayment + calc.salesTax)} (down payment {fmtUSD(downPayment)} + sales tax {fmtUSD(calc.salesTax)}).
            {' '}Loan of {fmtUSD(calc.loanAmount)} financed over {loanTerm} months.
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
              <p className="text-[10px] text-muted-foreground/70 mt-1.5">
                Early payments are mostly interest; later payments are mostly principal. Over the {loanTerm}-month term, total of payments = {fmtUSD(calc.totalPaid)}.
              </p>
            </div>
          )}
        </div>
      }
    />
  );
}
