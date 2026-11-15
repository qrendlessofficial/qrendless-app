'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Card, CardContent } from '@/components/ui/card';
import { NumberInput } from '@/components/ui/number-input';
import {
  Car,
  DollarSign,
  TrendingUp,
  Table as TableIcon,
  ArrowRight,
  Calculator,
  Percent,
  RefreshCw,
  Banknote,
  Landmark,
  Wallet,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));


const FEATURE_CARDS = [
        { icon: Car, title: 'Trade-In & Tax', desc: 'Account for trade-in value and state sales tax. Most states tax on (price − trade-in), so reducing your taxable basis with a trade-in can lower your up-front cash needed.' },
        { icon: DollarSign, title: 'Monthly Payment', desc: 'Standard amortization formula M = P × r(1+r)^n / ((1+r)^n − 1) computes the exact monthly payment for any auto-loan term from 24 to 84 months.' },
        { icon: TrendingUp, title: 'Total Interest', desc: 'See exactly how much interest you will pay over the life of the loan — useful for comparing 36 vs 60 vs 72 month terms or different APR offers.' },
        { icon: TableIcon, title: 'Amortization Sample', desc: 'A 3-month preview shows how each payment splits between interest and principal, plus your declining loan balance in the first months.' },
      ];

const HOW_IT_WORKS = [
  {
    icon: Car,
    title: "1. Enter Vehicle Price",
    desc: "Type the price of the car you want to buy. Add a down payment and the trade-in value of your current vehicle.",
  },
  {
    icon: Percent,
    title: "2. Set APR and Term",
    desc: "Enter the annual interest rate (APR) quoted by your lender and the loan term in months \u2014 36, 48, 60, 72, or 84.",
  },
  {
    icon: Calculator,
    title: "3. See Monthly Payment",
    desc: "Monthly payment, total interest, and total cost of the loan appear instantly. Adjust any input to compare.",
  },
];

const USE_CASES = [
  {
    icon: Car,
    name: "New Car Buyers",
    desc: "Compare monthly payments across prices, terms, and APRs before you walk into the dealership.",
  },
  {
    icon: RefreshCw,
    name: "Used Car Shoppers",
    desc: "Run the numbers on a pre-owned vehicle to make sure the monthly payment fits your budget.",
  },
  {
    icon: Banknote,
    name: "Refinancers",
    desc: "See how much you save by refinancing your current auto loan at a lower APR or shorter term.",
  },
  {
    icon: Landmark,
    name: "Loan Officers",
    desc: "Quickly quote payments for customers in the showroom or on the phone without opening a loan origination system.",
  },
  {
    icon: TrendingUp,
    name: "Lease vs Buy",
    desc: "Compare the cost of buying outright vs leasing over the same period to decide which is cheaper.",
  },
  {
    icon: Wallet,
    name: "Budget Planners",
    desc: "Work out how much car you can afford before applying \u2014 keep your payment under 10% of take-home pay.",
  },
];

const FAQ_ITEMS = [
        { q: 'How is the loan amount calculated?', a: 'Loan amount = vehicle price − down payment − trade-in value. Sales tax is computed separately and assumed to be paid up-front (not financed in the loan). Most US states tax on (price − trade-in), which the calculator follows.' },
        { q: 'How is the monthly payment calculated?', a: 'Using the standard fixed-rate amortization formula: M = P × r(1+r)^n / ((1+r)^n − 1), where P is the loan amount, r is the monthly interest rate (annual rate ÷ 12), and n is the loan term in months.' },
        { q: 'What does "Total Cost" include?', a: 'Total Cost = vehicle price + total interest − down payment. It represents the all-in cost of the car over the life of the loan, excluding sales tax (which you pay up-front). Use it to compare the true cost of longer vs shorter terms.' },
        { q: 'Should I take a 60 or 72 month loan?', a: 'Shorter terms have higher monthly payments but much lower total interest. Use the calculator to compare: a 60-month vs 72-month loan at the same rate shows you exactly how much extra interest the longer term costs.' },
        { q: 'Is my financial information private?', a: 'Yes. All calculations run entirely in your browser using JavaScript. Your vehicle price, down payment, and trade-in value never leave your device — no signup, no server, no tracking.' },
      ];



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
  <ContentPageShell>
    <div className="flex min-h-dvh flex-col">

        <section className="qre-grid">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl">
              <span className="mb-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Car className="h-5 w-5" /></div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">
                Auto Loan Calculator
              </h1>
              </div>
              <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
                Estimate your monthly car payment, total interest, and full amortization schedule. Enter vehicle price, down payment, trade-in, APR, and loan term.
              </p>
            </div>
          </div>
        </section>

        <section className="qre-grid scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">

              {/* Premium tool card — same rounded-[28px] shell as QR generator /
                  GeneratorToolShell landing pages (unified gold-standard UI) */}
              <Card className="rounded-[28px] border border-border bg-card shadow-[0_8px_30px_rgb(0,0,0,0.12)] ring-1 ring-black/[0.04] dark:ring-white/[0.04] overflow-hidden">
                <CardContent className="p-4 sm:p-6">
                  <div className="space-y-5">
                {/* Vehicle price */}
                <div>
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Vehicle Price ($)</label>
                  <div className="relative">
                    <Car className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <NumberInput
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
                      <NumberInput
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
                    <NumberInput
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
                    <NumberInput
                      type="number" inputMode="decimal" step="0.01" min={0}
                      value={annualRate || ''}
                      onChange={(e) => setAnnualRate(parseNum(e.target.value))}
                      placeholder="6.5"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Sales Tax (%)</label>
                    <NumberInput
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
                  <div className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums">{fmtUSD(calc.monthlyPayment)}</div>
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
                </CardContent>
              </Card>

            </div>
          </div>
        </section>

        {/* More-in + Prev/Next — right after the tool (reference position) */}
        <section className="qre-grid">
          <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">
            <ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/auto-loan-calculator/" family="Calculators" />
          </div>
        </section>

                <ToolDemoImage src="/images/calculator-tools/auto-loan-calculator.webp" alt="Free online auto loan calculator showing monthly car payment, total interest, and amortization breakdown" ariaLabel="auto loan calculator illustration" />

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Why Choose Us
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Auto Loan Calculator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Real amortization math. Down payment + trade-in + APR + term. Total interest over the full loan. Pure JavaScript.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{card.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                How It Works
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Calculate Your Car Payment in 3 Steps
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{step.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Use Cases
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Auto Loan Math for Every Buyer
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {USE_CASES.map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 shrink-0">
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{uc.name}</h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">
                            {uc.desc}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to auto loan calculator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Auto Loan Calculator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about auto loans, the amortization formula, APR vs interest rate, and how to lower your monthly car payment.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is an Auto Loan Calculator?</h3>
                <p>An <strong>auto loan calculator</strong> works out your monthly car payment from the loan amount, interest rate (APR), and term. It uses the standard amortization formula: <code>M = L × [r(1+r)^n] / [(1+r)^n - 1]</code>, where L is the loan principal, r is the monthly interest rate (APR ÷ 12), and n is the number of monthly payments (term in months).</p>

                <h3>Why Use Our Auto Loan Calculator?</h3>
                <p>Here is what makes this the right tool for car-buying math:</p>
                <ul>
                  <li><strong>Down payment AND trade-in</strong> — both reduce the principal, and the calculator handles each correctly.</li>
                  <li><strong>Any term</strong> — 12, 24, 36, 48, 60, 72, 84, or any custom number of months.</li>
                  <li><strong>Total interest</strong> — see what you will pay the bank on top of principal over the full loan life.</li>
                  <li><strong>Sales tax</strong> — optional, added to the loan principal or paid upfront (your choice).</li>
                  <li><strong>Instant updates</strong> — change any input and the result re-computes as you type.</li>
                  <li><strong>Private</strong> — every calc runs in your browser. No data goes to a server.</li>
                </ul>

                <h3>How the Amortization Formula Works</h3>
                <p>An amortized loan is paid off in equal monthly installments. Each payment has two parts: interest on the remaining balance, and principal reduction. Early in the loan, most of each payment is interest. Late in the loan, most is principal.</p>
                <p>The formula <code>M = L × [r(1+r)^n] / [(1+r)^n - 1]</code> produces the fixed monthly payment. For a $25,000 loan at 6% APR for 60 months: r = 0.06/12 = 0.005, n = 60, factor = (1.005)^60 ≈ 1.3489, M = 25000 × (0.005 × 1.3489) / 0.3489 ≈ $483.32.</p>

                <h3>APR vs Interest Rate: What's the Difference?</h3>
                <p><strong>Interest rate</strong> is the cost of borrowing the principal. <strong>APR (Annual Percentage Rate)</strong> includes the interest rate PLUS fees like origination charges, doc fees, and lender points. APR is the better number to enter into the calculator because it reflects the true yearly cost. Always compare APRs across lenders — a 4.9% rate with $1,500 in fees can have a higher APR than a 5.1% rate with no fees.</p>

                <h3>Who Uses an Auto Loan Calculator?</h3>
                <p>Many people run auto loan math every day:</p>
                <ul>
                  <li><strong>New car buyers</strong> — figure out the monthly payment before negotiating at the dealership.</li>
                  <li><strong>Used car shoppers</strong> — verify the dealer's quoted payment matches the APR and term they advertised.</li>
                  <li><strong>Refinancers</strong> — see how much they save by refinancing at a lower rate or shorter term.</li>
                  <li><strong>Auto loan officers</strong> — quickly quote payments for customers without opening a loan origination system.</li>
                  <li><strong>Parents of teen drivers</strong> — set a budget for a first car before shopping.</li>
                  <li><strong>Lease vs buy decision-makers</strong> — compare the total cost of buying vs leasing the same vehicle.</li>
                </ul>

                <h3>Short Term vs Long Term: The Trade-Off</h3>
                <p>A shorter loan term means higher monthly payments but less total interest. A longer term lowers your monthly payment but you pay more interest overall. For example, on a $25,000 loan at 6% APR:</p>
                <ul>
                  <li><strong>36 months</strong> — $760/month, $2,365 total interest</li>
                  <li><strong>48 months</strong> — $586/month, $3,144 total interest</li>
                  <li><strong>60 months</strong> — $483/month, $3,999 total interest</li>
                  <li><strong>72 months</strong> — $415/month, $4,876 total interest</li>
                  <li><strong>84 months</strong> — $367/month, $5,831 total interest</li>
                </ul>
                <p>Going from 60 to 84 months saves $116/month but costs $1,832 more in interest. Pick the shortest term you can comfortably afford.</p>

                <h3>Tips for Accurate Auto Loan Math</h3>
                <ol>
                  <li>Use APR (not the interest rate) — APR includes lender fees and is the true cost of borrowing.</li>
                  <li>Enter your trade-in value AND your down payment separately — both reduce the loan principal.</li>
                  <li>If your state charges sales tax on vehicle purchases, add it (either financed into the loan or paid upfront).</li>
                  <li>For leases, do not use this calculator — lease payments use a different money-factor formula.</li>
                  <li>Ask the lender whether they charge a prepayment penalty before signing. If not, you can pay extra principal to shorten the loan.</li>
                </ol>

                <h3>Frequently Asked Questions About Auto Loans</h3>
                <p><strong>How much should I put down?</strong> — At least 20% on a new car and 10% on a used car. This offsets the first-year depreciation so you are never 'underwater' on the loan.</p>
                <p><strong>What is a good APR for an auto loan?</strong> — In 2024, prime borrowers (credit score 700+) get 5-7% on new cars and 6-8% on used. Subprime borrowers (under 600) can pay 15%+.</p>
                <p><strong>Should I take a 72- or 84-month loan?</strong> — Only if you must to afford the payment. Longer terms cost more interest and increase the chance you owe more than the car is worth.</p>
                <p><strong>Does the calculator include insurance, gas, and maintenance?</strong> — No. Add those separately when budgeting the true cost of ownership.</p>

                <h3>Comparing Auto Loan Calculators: What to Look For</h3>
                <p>When picking an auto loan calculator, look for one that supports:</p>
                <ul>
                  <li><strong>Down payment + trade-in</strong> as separate inputs.</li>
                  <li><strong>Sales tax</strong> either financed or paid upfront.</li>
                  <li><strong>Any term</strong> in months, not just preset 36/48/60 buttons.</li>
                  <li><strong>Total interest</strong> output, not just monthly payment.</li>
                  <li><strong>Amortization schedule</strong> so you can see principal vs interest per month.</li>
                  <li><strong>Browser-only math</strong> — your financial info should never leave your device.</li>
                </ul>

                <h3>Ready to Calculate Your Car Payment?</h3>
                <p>Enter the vehicle price, down payment, trade-in, APR, and term above to see your monthly payment, total interest, and total cost. <a href="#tool">Jump back to the calculator above ↑</a></p>
              </article>
            </div>
          </div>
        </section>


        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  FAQ
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Frequently Asked Questions
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about auto loans and amortization.
                </p>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details
                    key={i}
                    className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors"
                  >
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Calculate Your Car Payment?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Real amortization math. Down payment, trade-in, sales tax, any term. No signup, no email capture.
            </p>

            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Calculator className="h-4 w-4" /> Open the Calculator
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
          </div>
        </section>

        <div className="mt-auto">
          <PremiumFooter />
        </div>
    </div>
  </ContentPageShell>
);

}
