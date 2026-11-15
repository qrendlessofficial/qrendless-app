'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { NumberInput } from '@/components/ui/number-input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DollarSign, TrendingUp, Table as TableIcon, Calendar,
  Car, CreditCard, GraduationCap, RefreshCw, Landmark, Briefcase, Calculator,
} from '@/components/shared/sprite-icons';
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

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: Car, name: 'Auto Loans', desc: 'Estimate a car loan monthly payment before walking into the dealership. Compare 36, 48, 60, and 72-month terms at the dealer APR vs a credit union rate.' },
  { icon: CreditCard, name: 'Personal Loans', desc: 'Plan an unsecured personal loan for debt consolidation, home repairs, or a major purchase — see total interest before signing.' },
  { icon: GraduationCap, name: 'Student Loans', desc: 'Project monthly payments on a private student loan or refinance. Federal loans use different rules; use this for private-loan estimates only.' },
  { icon: RefreshCw, name: 'Refinance Shoppers', desc: 'Compare your current monthly payment against a refinance offer at a lower rate or shorter term to see interest savings.' },
  { icon: Landmark, name: 'Mortgage Estimates', desc: 'Quick mortgage estimate without escrow (tax/insurance). For a full PITI breakdown, use the dedicated mortgage calculator on this site.' },
  { icon: Briefcase, name: 'Business Loans', desc: 'Estimate an SBA loan, equipment financing, or working-capital loan payment before meeting a lender — useful for cash-flow planning.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to loan calculator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Loan Calculator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">Everything you need to know about loan amortization, monthly payments, total interest, and how to choose the right loan term.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a Loan Calculator?</h3>
          <p>A <strong>loan calculator</strong> is a free online tool that tells you the monthly payment on a fixed-rate, fully-amortizing loan before you sign the paperwork. Enter three numbers — the loan amount, the annual interest rate, and the loan term — and the calculator returns the monthly payment, the total of all payments, the total interest you'll pay the lender, and a sample amortization schedule showing how each payment is split between principal and interest.</p>
          <p>Loans come in many shapes: car loans, personal loans, student loans, mortgages, business loans, equipment financing, credit-card balance transfers. But every fixed-rate installment loan uses the same amortization math. A good loan calculator works for all of them — the only thing that changes is the rate, the term, and the principal.</p>

          <h3>Why Use Our Free Loan Calculator?</h3>
          <ul>
            <li><strong>Real amortization formula</strong> — uses the standard M = P × [r(1+r)^n] / [(1+r)^n − 1] equation used by every bank, credit union, and SBA lender.</li>
            <li><strong>Years or months</strong> — enter the term as 5 years, 60 months, or any custom value. The tool converts internally to the total number of monthly payments.</li>
            <li><strong>Total interest</strong> — see the lifetime cost of borrowing, not just the monthly payment. A 6-year car loan at 8% can cost more in interest than a 4-year loan at 10%.</li>
            <li><strong>Amortization sample</strong> — the first 3 months are broken out to show how interest is front-loaded: early payments are mostly interest, later payments are mostly principal.</li>
            <li><strong>Works for any loan type</strong> — auto, personal, student, mortgage (without escrow), business, equipment, balance-transfer. No special configuration required.</li>
            <li><strong>100% private</strong> — runs in your browser. Your loan amount and rate never leave your device. No signup, no API call, no tracking.</li>
          </ul>

          <h3>How Loan Amortization Works</h3>
          <p>Amortization is the process of paying off a loan in equal, scheduled payments over a fixed term. Each payment has two pieces: <strong>interest</strong> (the cost of borrowing the outstanding balance for one month) and <strong>principal</strong> (the amount that actually reduces what you owe). Every month the balance shrinks, so the interest portion shrinks too — and more of each payment goes to principal.</p>
          <p>Here is a concrete example: a $25,000 car loan at 7.5% APR for 60 months. The monthly payment is $501.92. The first payment breaks down as:</p>
          <ul>
            <li><strong>Interest</strong> = $25,000 × (7.5% ÷ 12) = $156.25</li>
            <li><strong>Principal</strong> = $501.92 − $156.25 = $345.67</li>
            <li><strong>New balance</strong> = $25,000 − $345.67 = $24,654.33</li>
          </ul>
          <p>By month 60 the interest portion has fallen to about $3.12, and the principal portion is $498.80. That shift — from interest-heavy to principal-heavy — is the shape of every amortization schedule.</p>

          <h3>The Amortization Formula Explained</h3>
          <p>The monthly payment on a fixed-rate loan is calculated with one formula:</p>
          <p><strong>M = P × [r(1+r)^n] / [(1+r)^n − 1]</strong></p>
          <ul>
            <li><strong>M</strong> = monthly payment</li>
            <li><strong>P</strong> = principal (loan amount)</li>
            <li><strong>r</strong> = monthly interest rate = annual rate ÷ 12 ÷ 100</li>
            <li><strong>n</strong> = total number of monthly payments</li>
          </ul>
          <p>For our $25,000 loan at 7.5% APR for 60 months: r = 0.075 ÷ 12 = 0.00625, n = 60. (1 + r)^n ≈ 1.4556. So M = $25,000 × (0.00625 × 1.4556) ÷ (1.4556 − 1) = $25,000 × 0.009098 ÷ 0.4556 = $501.92. Total paid = $501.92 × 60 = $30,115. Total interest = $30,115 − $25,000 = $5,115.</p>

          <h3>Principal vs Interest: What Each Payment Does</h3>
          <p>Many borrowers are surprised that early in the loan, most of the payment is interest, not principal. That is because interest is charged on the outstanding balance, and at the start the outstanding balance is at its maximum.</p>
          <p>This matters when you're deciding whether to pay extra principal. Every dollar of extra principal reduces the balance for the rest of the loan term — and so reduces every future interest charge. A $100 extra principal payment in month 1 of a 30-year mortgage can save $200+ of interest over the loan's life. The same $100 paid in month 355 saves almost nothing.</p>
          <p>The amortization sample in this calculator shows the first 3 months so you can see the interest-heavy start. As the loan progresses, the same monthly payment shifts more and more to principal — by the end, almost all of it goes to principal.</p>

          <h3>Short vs Long Loan Terms: Trade-offs</h3>
          <p>Loan term is the biggest lever after interest rate. A shorter term means higher monthly payments but lower total interest. A longer term means lower monthly payments but much higher total interest. Here is a $25,000 loan at 7.5% APR across different terms:</p>
          <ul>
            <li><strong>3 years (36 months)</strong> — $777.50/mo, $2,990 total interest</li>
            <li><strong>5 years (60 months)</strong> — $501.92/mo, $5,115 total interest</li>
            <li><strong>7 years (84 months)</strong> — $382.91/mo, $7,364 total interest</li>
          </ul>
          <p>Going from 5 to 7 years drops the monthly payment by $119 but adds $2,249 of interest. Going from 5 to 3 years raises the monthly payment by $276 but saves $2,125 of interest. Pick the term that fits your cash flow — but know the trade-off.</p>

          <h3>Step-by-Step: Using the Loan Calculator</h3>
          <ol>
            <li><strong>Enter the loan amount.</strong> This is the principal — the cash the bank hands you, before any interest. For a car, it's vehicle price minus down payment minus trade-in.</li>
            <li><strong>Enter the annual interest rate.</strong> This is the APR the lender quoted. For variable-rate loans, use the introductory rate as an estimate only.</li>
            <li><strong>Enter the loan term.</strong> Pick Years or Months from the toggle, then type the number. 5 years = 60 months = 60 monthly payments.</li>
            <li><strong>Read the headline result.</strong> The big number is the monthly payment. Below it shows the loan amount and term you entered.</li>
            <li><strong>Review total paid and total interest.</strong> These tell you the lifetime cost of the loan — what you'll pay back over the full term.</li>
            <li><strong>Scan the amortization sample.</strong> See how each of the first 3 payments splits between interest and principal, and watch your balance decline.</li>
          </ol>

          <h3>APR vs Interest Rate: What's the Difference?</h3>
          <p>The <strong>interest rate</strong> is what the lender charges you for borrowing money. The <strong>APR (Annual Percentage Rate)</strong> is the interest rate plus certain fees expressed as an annual percentage. In the US, lenders are required to disclose the APR for consumer loans — it includes origination fees, points, and some closing costs.</p>
          <p>For this calculator, enter the APR if you know it. If you only know the interest rate, that's still a good estimate. The difference matters most on mortgages (where APR includes origination fees, title insurance, and points) and on personal loans (where APR includes origination fees of 1–8% of the loan amount). For car loans, APR and interest rate are usually within 0.5% of each other.</p>

          <h3>Common Loan Types and How They Differ</h3>
          <ul>
            <li><strong>Auto loans</strong> — 36 to 84 months, 4–10% APR for new cars, 5–15% for used. Secured by the vehicle; the bank repossesses if you stop paying.</li>
            <li><strong>Personal loans</strong> — 12 to 60 months, 6–36% APR. Usually unsecured, so no collateral. Lower rates require good credit (700+).</li>
            <li><strong>Student loans</strong> — 5 to 20 years, 3–12% APR. Federal loans have income-driven repayment and forgiveness; private loans do not.</li>
            <li><strong>Mortgages</strong> — 15 or 30 years, 3–8% APR. Secured by the home; includes escrow for property tax and insurance (not in this calculator).</li>
            <li><strong>Credit card balance transfers</strong> — 12 to 24 months at 0%, then 15–25%. Pay off before the intro period ends or the deferred interest kicks in.</li>
            <li><strong>Business loans</strong> — 1 to 10 years, 5–30% APR. SBA 7(a) loans capped at 11.75% APR for most borrowers.</li>
          </ul>

          <h3>Tips for Paying Off Your Loan Faster</h3>
          <ul>
            <li><strong>Round up your payment</strong> — pay $550 instead of $501.92 on a $25k car loan. The extra $48/mo applied to principal can save a year of payments.</li>
            <li><strong>Make biweekly payments</strong> — half your monthly payment every two weeks = 26 half-payments = 13 full payments per year. Adds one extra payment per year painlessly.</li>
            <li><strong>Apply windfalls to principal</strong> — tax refund, work bonus, birthday gift. Always specify "apply to principal" so the bank doesn't push your next due date back.</li>
            <li><strong>Refinance when rates drop</strong> — if your credit has improved or market rates have fallen, refinancing to a lower rate can save thousands.</li>
            <li><strong>Refinance to a shorter term</strong> — going from a 6-year loan at 8% to a 4-year loan at 6% cuts interest dramatically. The monthly payment rises, but total cost falls.</li>
            <li><strong>Avoid prepayment penalties</strong> — some personal and auto loans charge a fee for paying off early. Read the contract; if there's a penalty, calculate whether early payoff still saves money.</li>
          </ul>

          <h3>Ready to Calculate Your Loan Payment?</h3>
          <p>Now you know how amortization works, how the monthly payment formula is derived, what APR means, and how to compare loan terms. Scroll back to the calculator above, enter your loan amount, annual rate, and term, and see your monthly payment, total interest, and amortization breakdown in under a second.</p>
          <p><a href="#tool">Jump back to the loan calculator ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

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
        <div className="space-y-5">
          {/* Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Loan Amount ($)</label>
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
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Annual Interest Rate (%)</label>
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
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Loan Term</label>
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
            <p className="text-[10px] text-muted-foreground/70 mt-1.5">= {numPayments} monthly payments</p>
          </div>

          {/* Big result */}
          <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Monthly Payment</div>
            <div className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums">{fmtUSD(calc.monthlyPayment)}</div>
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
    howItWorks={HOW_IT_WORKS}
    useCases={USE_CASES}
    guide={guideContent}
        />
  );
}
