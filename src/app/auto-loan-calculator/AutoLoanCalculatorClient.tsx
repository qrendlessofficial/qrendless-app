'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { StarButton } from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Card, CardContent } from '@/components/ui/card';
import { NumberInput } from '@/components/ui/number-input';
import { DonutChart, ChartLabel, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import {
  Car,
  DollarSign,
  TrendingUp,
  Table as TableIcon,
  ArrowRight,
  Calculator,
  Percent,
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

  // Presentation-only: percent of every repaid dollar that is interest (live donut).
  const interestSharePct = calc.totalPaid > 0 ? Math.round((calc.totalInterest / calc.totalPaid) * 100) : 0;

  return (
  <ContentPageShell>
    <div className="flex min-h-dvh flex-col">

        <section className="qre-grid">
          <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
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
              <div className="mt-1 flex shrink-0 items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
                <StarButton />
              </div>
            </div>
          </div>
        </section>

        <section className="qre-grid scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="w-full">

              {/* Blueprint Bench tool area — controls LEFT, live breakdown RIGHT */}
              <div className="space-y-4">
                    <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
                      {/* LEFT — inputs + live results */}
                      <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                        <div className="space-y-4">
                {/* Vehicle price */}
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Vehicle Price ($)</label>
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
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Down Payment ($)</label>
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
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Trade-In Value ($)</label>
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
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Interest Rate (%)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="0.01" min={0}
                      value={annualRate || ''}
                      onChange={(e) => setAnnualRate(parseNum(e.target.value))}
                      placeholder="6.5"
                    />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Sales Tax (%)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="0.01" min={0}
                      value={salesTaxRate || ''}
                      onChange={(e) => setSalesTaxRate(parseNum(e.target.value))}
                      placeholder="7"
                    />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Loan Term</label>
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

                {/* Live stat mini-cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Monthly Payment</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.monthlyPayment)}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Loan Amount</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.loanAmount)}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Interest</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalInterest)}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Sales Tax (upfront)</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.salesTax)}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Cost</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalCost)}</div>
                  </div>
                </div>

                {/* Note */}
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  For a <span className="font-bold text-foreground">{fmtUSD(vehiclePrice)}</span> car with{' '}
                  <span className="font-bold text-foreground">{fmtUSD(downPayment)}</span> down and <span className="font-bold text-foreground">{fmtUSD(tradeIn)}</span> trade-in, pay{' '}
                  <span className="font-bold text-signal">{fmtUSD(calc.monthlyPayment)}</span>/mo for{' '}
                  <span className="font-bold text-foreground">{loanTerm} months</span> at <span className="font-bold text-foreground">{annualRate}%</span> —{' '}
                  <span className="font-bold text-signal">{interestSharePct}%</span> of everything you repay is interest. Cash due at signing:{' '}
                  <span className="font-bold text-foreground">{fmtUSD(downPayment + calc.salesTax)}</span> (down payment {fmtUSD(downPayment)} + sales tax {fmtUSD(calc.salesTax)});{' '}
                  loan of {fmtUSD(calc.loanAmount)} financed.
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
                            { label: 'Principal', value: Math.max(0, calc.loanAmount), formatted: fmtUSD(calc.loanAmount), color: CHART_INK },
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
                        <table className="w-full text-[11px] sm:text-xs">
                          <thead className="bg-muted/40">
                            <tr>
                              <th className="px-1.5 sm:px-2.5 py-2 text-left font-semibold text-muted-foreground">Month</th>
                              <th className="px-1.5 sm:px-2.5 py-2 text-right font-semibold text-muted-foreground">Payment</th>
                              <th className="px-1.5 sm:px-2.5 py-2 text-right font-semibold text-muted-foreground">Interest</th>
                              <th className="px-1.5 sm:px-2.5 py-2 text-right font-semibold text-muted-foreground">Principal</th>
                              <th className="px-1.5 sm:px-2.5 py-2 text-right font-semibold text-muted-foreground">Balance</th>
                            </tr>
                          </thead>
                          <tbody>
                            {calc.rows.map((r) => (
                              <tr key={r.month} className="border-t border-border/30">
                                <td className="px-1.5 sm:px-2.5 py-2 text-foreground">{r.month}</td>
                                <td className="px-1.5 sm:px-2.5 py-2 text-right break-all tabular-nums text-foreground">{fmtUSD(r.payment)}</td>
                                <td className="px-1.5 sm:px-2.5 py-2 text-right break-all tabular-nums text-muted-foreground">{fmtUSD(r.interest)}</td>
                                <td className="px-1.5 sm:px-2.5 py-2 text-right break-all tabular-nums text-foreground">{fmtUSD(r.principal)}</td>
                                <td className="px-1.5 sm:px-2.5 py-2 text-right break-all tabular-nums font-semibold text-foreground">{fmtUSD(r.balance)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground/70">
                        Early payments are mostly interest; later payments are mostly principal. Over the {loanTerm}-month term, total of payments = {fmtUSD(calc.totalPaid)}.
                      </p>
                    </div>
                  )}
                  </div>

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
