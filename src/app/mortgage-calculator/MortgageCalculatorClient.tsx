'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { NumberInput } from '@/components/ui/number-input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Landmark, DollarSign, Home, TrendingUp, Percent,
  Building2, Banknote, Users, PiggyBank, KeyRound, Briefcase,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Mortgage Calculator — full PITI breakdown.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Loan amount = home price − down payment (entered as $ or %).
 * P&I uses the standard amortization formula:
 *   M = L × [r(1+r)^n] / [(1+r)^n - 1]
 * Property tax + insurance are entered annually; HOA is monthly.
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Home,
    title: '1. Enter Home Price + Down Payment',
    desc: 'Type the home price and your down payment — toggle between percent (20%) or dollars ($90,000). Loan amount = price minus down payment, computed automatically.',
  },
  {
    icon: Percent,
    title: '2. Set Rate + Term + Escrow',
    desc: 'Enter the interest rate, loan term in years, annual property tax, annual home insurance, and monthly HOA. These four items make up your full PITI payment.',
  },
  {
    icon: DollarSign,
    title: '3. See Monthly PITI + Total Interest',
    desc: 'Get the total monthly payment (P&I + tax + insurance + HOA), a per-component breakdown, and the total interest you’ll pay the bank over the full loan term.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: KeyRound, name: 'Home Buyers', desc: 'Estimate the true all-in monthly payment on a home before making an offer. Know what you can afford beyond just the listing price.' },
  { icon: Banknote, name: 'Refinancers', desc: 'Compare your current mortgage payment against a refinance at a lower rate or shorter term to see monthly savings and lifetime interest savings.' },
  { icon: Building2, name: 'Real Estate Agents', desc: 'Quickly qualify buyers on the spot — show them the monthly PITI on a listing price so they know what they can comfortably shop in.' },
  { icon: Users, name: 'First-Time Buyers', desc: 'Understand the real cost of homeownership — principal and interest are just the start; property tax, insurance, and HOA add hundreds per month.' },
  { icon: Briefcase, name: 'Mortgage Brokers', desc: 'Pre-qualify clients by computing PITI for any loan scenario. Toggle down payment $ vs % and switch loan terms in seconds.' },
  { icon: PiggyBank, name: 'Real Estate Investors', desc: 'Estimate cash-flow on a rental property: PITI is the carrying cost. Compare against projected rent to see if a property pencils out.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to mortgage calculator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Mortgage Calculator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">Everything you need to know about PITI, down payments, amortization, and how to estimate the true monthly cost of owning a home.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a Mortgage Calculator?</h3>
          <p>A <strong>mortgage calculator</strong> is a free online tool that estimates your monthly house payment before you sign a loan. The simplest calculators show only principal and interest (P&I). A better one — like this — computes the full <strong>PITI</strong>: Principal + Interest + property Tax + home Insurance, plus HOA if applicable. PITI is what you actually write a check for every month, including the escrow payment the lender collects for taxes and insurance.</p>
          <p>Beyond the monthly payment, this calculator shows the <strong>total interest</strong> you’ll pay over the life of the loan — the often-staggering cost of borrowing. A $400,000 loan at 6.5% for 30 years has a $2,528 monthly P&I payment, but the total interest over 30 years is $510,000 — more than the loan itself.</p>

          <h3>Why Use Our Free Mortgage Calculator?</h3>
          <ul>
            <li><strong>Full PITI breakdown</strong> — Principal + Interest + monthly Property Tax + Home Insurance + HOA. Sees the true all-in monthly payment, not just P&I.</li>
            <li><strong>Down payment $ or %</strong> — toggle between percent (20%) and dollars ($90,000). Loan amount auto-computes as home price minus down payment.</li>
            <li><strong>Any loan term</strong> — standard 15 and 30-year terms, plus any custom term in years. Some lenders offer 10, 20, 25, or 40-year mortgages.</li>
            <li><strong>Total interest</strong> — see the lifetime interest cost. A 15-year mortgage cuts lifetime interest by more than 60% compared to a 30-year at the same rate.</li>
            <li><strong>Per-component breakdown</strong> — P&I, property tax, insurance, and HOA shown as separate cards so you can see which part of your payment is what.</li>
            <li><strong>100% private</strong> — runs in your browser. No data is sent to a lender or any server. No signup, no tracking, no credit pull.</li>
          </ul>

          <h3>What Is PITI? Principal, Interest, Taxes, Insurance</h3>
          <p><strong>PITI</strong> stands for Principal + Interest + Taxes + Insurance. It is the true total monthly housing payment — what you actually pay the bank each month, including the escrow portion that covers property tax and home insurance.</p>
          <ul>
            <li><strong>Principal</strong> — the portion of your payment that reduces the loan balance.</li>
            <li><strong>Interest</strong> — the cost of borrowing the outstanding balance for one month.</li>
            <li><strong>Property tax</strong> — annual county/city tax, divided by 12, collected in escrow and paid on your behalf.</li>
            <li><strong>Home insurance</strong> — annual hazard insurance premium, divided by 12, also escrowed.</li>
            <li><strong>HOA</strong> — homeowner association dues, entered as a monthly amount. Not strictly PITI but part of your true housing cost.</li>
          </ul>
          <p>Lenders use PITI to qualify you — your front-end ratio is PITI ÷ gross monthly income, and most lenders cap it at 28% for a conventional mortgage.</p>

          <h3>How the Monthly Payment Is Calculated</h3>
          <p>Principal and interest (P&I) use the standard amortization formula:</p>
          <p><strong>M = L × [r(1+r)^n] / [(1+r)^n − 1]</strong></p>
          <ul>
            <li><strong>L</strong> = loan amount = home price − down payment</li>
            <li><strong>r</strong> = monthly interest rate = annual rate ÷ 12 ÷ 100</li>
            <li><strong>n</strong> = total months = loan term in years × 12</li>
          </ul>
          <p>Property tax and insurance are entered annually and divided by 12. HOA is entered as a monthly amount. Sum all four for the total monthly PITI.</p>
          <p>Example: $450,000 home, $90,000 down (20%), $360,000 loan at 6.5% for 30 years. r = 0.065 ÷ 12 = 0.005417. n = 360. (1+r)^n ≈ 7.038. M = $360,000 × (0.005417 × 7.038) ÷ (7.038 − 1) = $2,275/mo P&I. Add $450/mo tax ($5,400 ÷ 12) + $125/mo insurance + $0 HOA = $2,850 total monthly PITI.</p>

          <h3>Down Payment: How Much Do You Really Need?</h3>
          <p>The 20%-down rule of thumb is mostly dead. Conventional loans require as little as 3% down (3.5% for FHA, 0% for VA and USDA). The right down payment depends on three things:</p>
          <ul>
            <li><strong>PMI</strong> — putting less than 20% down on a conventional loan triggers Private Mortgage Insurance, typically 0.3% to 1.5% of the loan per year. On a $360k loan at 0.5%, that’s $150/mo extra until you hit 20% equity.</li>
            <li><strong>Interest rate</strong> — some lenders offer slightly lower rates for 20%+ down. The improvement is usually 0.125% to 0.25%.</li>
            <li><strong>Cash flow</strong> — a bigger down payment reduces the loan amount, lowering P&I for the life of the loan. But it also ties up cash you might need for closing costs, moving, repairs, or emergencies.</li>
          </ul>
          <p>Run the calculator at 5%, 10%, and 20% down to compare. If the PMI on a 5%-down loan is less than the investment return you’d earn on the extra 15% of cash, putting less down is the better financial move.</p>

          <h3>15-Year vs 30-Year Mortgage: The Trade-Off</h3>
          <p>The 30-year fixed mortgage is the US default, but 15-year mortgages are popular for borrowers who can afford the higher payment. Here’s a $360,000 loan at the typical rate spread (15-year rates are usually 0.5% lower):</p>
          <ul>
            <li><strong>30-year at 6.5%</strong> — $2,275/mo P&I, $459,000 total interest over 30 years.</li>
            <li><strong>15-year at 6.0%</strong> — $3,044/mo P&I, $188,000 total interest over 15 years.</li>
          </ul>
          <p>The 15-year payment is $769/mo higher, but you save $271,000 of interest and finish 15 years sooner. Many borrowers take a 30-year and pay extra principal — capturing the flexibility of the lower payment while still saving on interest. This calculator shows the lifetime interest of any term so you can decide.</p>

          <h3>Step-by-Step: Using the Mortgage Calculator</h3>
          <ol>
            <li><strong>Enter the home price.</strong> The list price of the house you’re considering.</li>
            <li><strong>Enter your down payment.</strong> Toggle % or $ — 20% is the traditional target, but conventional loans allow 3–5% down.</li>
            <li><strong>Set the loan term.</strong> 30 years is the US default; 15-year is common for refinancers; 20 and 25 also exist.</li>
            <li><strong>Enter the interest rate.</strong> Use today’s rate from a lender quote or a mortgage rate website. The rate depends on your credit, down payment, and the market.</li>
            <li><strong>Enter annual property tax.</strong> Use the county assessor’s estimate — typically 0.5% to 2.5% of home value per year, depending on state.</li>
            <li><strong>Enter annual home insurance.</strong> Typically $1,000–$3,000 per year for a $400k home, more in hurricane or wildfire zones.</li>
            <li><strong>Enter monthly HOA.</strong> Zero for non-HOA homes; $200–$500/mo for condos and townhomes.</li>
            <li><strong>Read the result.</strong> Big number is total monthly PITI. Below: per-component breakdown and lifetime interest cost.</li>
          </ol>

          <h3>What’s Not in This Calculator</h3>
          <ul>
            <li><strong>PMI (Private Mortgage Insurance)</strong> — required on conventional loans with less than 20% down. Typically 0.3% to 1.5% of the loan per year; add it to your P&I mentally until you reach 20% equity.</li>
            <li><strong>Closing costs</strong> — 2% to 5% of the loan amount, paid at signing. Includes origination fees, title, appraisal, recording, and prepaid escrow.</li>
            <li><strong>Utilities and maintenance</strong> — budget 1% of home value per year for repairs on top of PITI. A $400k home = $4,000/yr or $333/mo.</li>
            <li><strong>Mortgage insurance on FHA</strong> — FHA loans require both upfront MIP (1.75% of loan) and annual MIP (0.15% to 0.75%), often for the life of the loan.</li>
            <li><strong>Property tax reassessment</strong> — many states reassess on sale, so the previous owner’s tax bill may not be yours. Use the assessor’s estimate, not the listing.</li>
            <li><strong>Adjustable-rate mortgages (ARMs)</strong> — this calculator assumes a fixed rate. ARMs have an introductory fixed period, then adjust annually based on an index; the payment after the intro period is unpredictable.</li>
          </ul>

          <h3>How Lenders Qualify You: Front-End and Back-End Ratios</h3>
          <p>Lenders use two debt-to-income (DTI) ratios to decide whether to approve you:</p>
          <ul>
            <li><strong>Front-end ratio</strong> = PITI ÷ gross monthly income. Conventional lenders cap this at 28%; FHA allows up to 31%.</li>
            <li><strong>Back-end ratio</strong> = (PITI + all other monthly debt: car payment, student loans, credit cards, child support) ÷ gross monthly income. Conventional caps at 36%; FHA allows up to 43%.</li>
          </ul>
          <p>If your gross household income is $10,000/mo, the front-end cap of 28% means PITI can be up to $2,800/mo. Use this calculator to see what home price + down payment produces that PITI — that’s your affordable ceiling.</p>

          <h3>Tips for Lowering Your Monthly Payment</h3>
          <ul>
            <li><strong>Put more down</strong> — every $10,000 of extra down payment reduces P&I by ~$60/mo on a 30-year at 6.5%.</li>
            <li><strong>Improve your credit score</strong> — going from 680 to 760 can lower your rate by 0.5% or more, saving ~$120/mo on a $360k loan.</li>
            <li><strong>Shop multiple lenders</strong> — rates vary by 0.25% to 0.5% between lenders on the same day for the same borrower. Get at least 3 Loan Estimates.</li>
            <li><strong>Buy down the rate</strong> — paying 1 point (1% of loan) typically lowers the rate by 0.25%. Break-even is usually 4–6 years.</li>
            <li><strong>Consider a 7/1 or 5/1 ARM</strong> — if you’ll move within 5–7 years, the lower intro rate can save $200/mo vs a 30-year fixed.</li>
            <li><strong>Look at property tax appeals</strong> — many homeowners successfully appeal their assessment within the first 2 years of ownership and lower their tax bill 10–20%.</li>
            <li><strong>Better insurance shopping</strong> — bundle home + auto, raise your deductible, or switch insurers annually. Insurance is the most-shoppable part of PITI.</li>
          </ul>

          <h3>Ready to Calculate Your Mortgage Payment?</h3>
          <p>Now you know what PITI means, how the amortization formula works, the trade-off between 15 and 30-year mortgages, what down payment you really need, and what lenders look for in your debt ratios. Scroll back to the calculator above, enter your home price, down payment, rate, and tax/insurance/HOA, and see your full monthly PITI in under a second.</p>
          <p><a href="#tool">Jump back to the mortgage calculator ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

export default function MortgageCalculatorClient() {
  const [homePrice, setHomePrice] = useState<number>(450000);
  const [dpMode, setDpMode] = useState<'percent' | 'dollars'>('percent');
  const [dpValue, setDpValue] = useState<number>(20);  // 20% by default
  const [loanTerm, setLoanTerm] = useState<number>(30);
  const [interestRate, setInterestRate] = useState<number>(6.5);
  const [propertyTax, setPropertyTax] = useState<number>(5400);
  const [homeInsurance, setHomeInsurance] = useState<number>(1500);
  const [hoa, setHoa] = useState<number>(0);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const price = Math.max(0, homePrice);
    const downPayment = dpMode === 'percent'
      ? (Math.max(0, dpValue) / 100) * price
      : Math.max(0, dpValue);
    const loanAmount = Math.max(0, price - downPayment);
    const n = Math.max(1, loanTerm) * 12;
    const r = (Math.max(0, interestRate) / 100) / 12;
    let monthlyPI = 0;
    if (r === 0) monthlyPI = loanAmount / n;
    else {
      const factor = Math.pow(1 + r, n);
      monthlyPI = loanAmount * (r * factor) / (factor - 1);
    }
    const monthlyTax = Math.max(0, propertyTax) / 12;
    const monthlyInsurance = Math.max(0, homeInsurance) / 12;
    const monthlyHOA = Math.max(0, hoa);
    const totalMonthly = monthlyPI + monthlyTax + monthlyInsurance + monthlyHOA;
    const totalInterest = Math.max(0, monthlyPI * n - loanAmount);
    return {
      downPayment, loanAmount, n,
      monthlyPI, monthlyTax, monthlyInsurance, monthlyHOA,
      totalMonthly, totalInterest,
    };
  }, [homePrice, dpMode, dpValue, loanTerm, interestRate, propertyTax, homeInsurance, hoa]);

  return (
    <GeneratorToolShell toolFirst={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/mortgage-calculator.webp"
          alt="Free online mortgage calculator showing monthly home loan payment with principal, interest, taxes, and insurance breakdown"
        />
      }
      title="Mortgage Calculator"
      seoTitle="Mortgage Calculator"
      seoDescription="Free mortgage calculator with PITI. Enter home price, down payment, loan term, interest rate, property tax, insurance, and HOA. See monthly P&I, tax, insurance, HOA, total monthly payment, and total interest."
      icon={Home}
      statusNote="100% on-device"
      tagline="Monthly payment with down payment, term, taxes and insurance."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/mortgage-calculator/" family="Calculators" />}
      features={[
        { icon: Landmark, title: 'Full PITI', desc: 'Calculates principal + interest plus monthly property tax, home insurance, and HOA — the true all-in monthly housing payment.' },
        { icon: Percent, title: 'Down Payment $ or %', desc: 'Toggle down payment between dollars (e.g. $50,000) and percent (e.g. 20%). Loan amount auto-computed as price minus down.' },
        { icon: TrendingUp, title: 'Total Interest', desc: 'See the lifetime interest cost of your loan — what you pay the bank on top of principal over the full amortization period.' },
        { icon: Home, title: 'Any Loan Term', desc: 'Standard 15/30-year terms supported, plus any custom term in years. Default 30-year fixed mortgage at standard market rate.' },
      ]}
      faqs={[
        { q: 'What is PITI?', a: 'PITI = Principal + Interest + Taxes + Insurance. It is the true total monthly housing payment — what you actually write a check for, including escrow for property tax and home insurance, plus HOA if applicable.' },
        { q: 'How is the down payment applied?', a: 'If you enter a percentage (e.g. 20%), the calculator multiplies it by the home price. If you enter dollars (e.g. $90,000), it subtracts that directly. Loan amount = home price − down payment.' },
        { q: 'Does this include PMI (private mortgage insurance)?', a: 'No. PMI is typically required when down payment is below 20%. This calculator shows P&I, property tax, insurance, and HOA only — add PMI separately if it applies to your loan.' },
        { q: 'Are property tax and insurance entered annually?', a: 'Yes. Enter your annual property tax (in dollars) and annual home insurance premium (in dollars). The calculator divides by 12 to add them to your monthly payment. HOA is entered as a monthly amount.' },
        { q: 'Is my data private?', a: 'Yes. Every calculation runs entirely in your browser. No data is uploaded to any server.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Home price */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Home Price ($)</label>
            <div className="relative">
              <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <NumberInput
                type="number" inputMode="decimal" min={0}
                value={homePrice || ''}
                onChange={(e) => setHomePrice(parseNum(e.target.value))}
                className="pl-8"
                placeholder="450000"
              />
            </div>
          </div>

          {/* Down payment with $/% toggle */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Down Payment</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                {dpMode === 'dollars' && <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />}
                {dpMode === 'percent' && <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>}
                <NumberInput
                  type="number" inputMode="decimal" min={0}
                  value={dpValue || ''}
                  onChange={(e) => setDpValue(parseNum(e.target.value))}
                  className={dpMode === 'dollars' ? 'pl-8' : 'pr-8'}
                  placeholder={dpMode === 'percent' ? '20' : '90000'}
                />
              </div>
              <Tabs value={dpMode} onValueChange={(v) => setDpMode(v as 'percent' | 'dollars')}>
                <TabsList className="h-9">
                  <TabsTrigger value="percent" className="text-xs px-3">%</TabsTrigger>
                  <TabsTrigger value="dollars" className="text-xs px-3">$</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            <p className="text-[10px] text-muted-foreground/70 mt-1.5">Down payment: {fmtUSD(calc.downPayment)} · Loan amount: {fmtUSD(calc.loanAmount)}</p>
          </div>

          {/* Loan term + interest rate */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Loan Term (years)</label>
              <NumberInput
                type="number" inputMode="numeric" min={1}
                value={loanTerm || ''}
                onChange={(e) => setLoanTerm(Math.max(1, parseNum(e.target.value)))}
                placeholder="30"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Interest Rate (%)</label>
              <NumberInput
                type="number" inputMode="decimal" step="0.01" min={0}
                value={interestRate || ''}
                onChange={(e) => setInterestRate(parseNum(e.target.value))}
                placeholder="6.5"
              />
            </div>
          </div>

          {/* Tax / Insurance / HOA */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Property Tax / yr ($)</label>
              <NumberInput
                type="number" inputMode="decimal" min={0}
                value={propertyTax || ''}
                onChange={(e) => setPropertyTax(parseNum(e.target.value))}
                placeholder="5400"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Home Insurance / yr ($)</label>
              <NumberInput
                type="number" inputMode="decimal" min={0}
                value={homeInsurance || ''}
                onChange={(e) => setHomeInsurance(parseNum(e.target.value))}
                placeholder="1500"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">HOA / month ($)</label>
              <NumberInput
                type="number" inputMode="decimal" min={0}
                value={hoa || ''}
                onChange={(e) => setHoa(parseNum(e.target.value))}
                placeholder="0"
              />
            </div>
          </div>

          {/* Big total result */}
          <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Monthly Payment (PITI)</div>
            <div className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums">{fmtUSD(calc.totalMonthly)}</div>
            <div className="mt-2 text-[10px] text-muted-foreground">Loan: {fmtUSD(calc.loanAmount)} · {loanTerm} yrs · {interestRate}% APR</div>
          </div>

          {/* Breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { label: 'P&I', val: calc.monthlyPI },
              { label: 'Property Tax', val: calc.monthlyTax },
              { label: 'Insurance', val: calc.monthlyInsurance },
              { label: 'HOA', val: calc.monthlyHOA },
            ].map((r) => (
              <div key={r.label} className="rounded-lg border border-border/40 bg-muted/30 p-2.5 text-center">
                <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">{r.label}</div>
                <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{fmtUSD(r.val)}</div>
              </div>
            ))}
          </div>

          {/* Total interest */}
          <div className="rounded-lg border border-border/40 bg-muted/30 p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Total Interest (loan life)</div>
              <div className="text-[10px] text-muted-foreground/70">What you pay the bank over {loanTerm} years</div>
            </div>
            <div className="text-base sm:text-lg font-bold text-foreground tabular-nums shrink-0">{fmtUSD(calc.totalInterest)}</div>
          </div>
        </div>
      }
    howItWorks={HOW_IT_WORKS}
    useCases={USE_CASES}
    guide={guideContent}
        />
  );
}
