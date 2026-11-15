'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { NumberInput } from '@/components/ui/number-input';
import {
  PiggyBank, TrendingUp, Calendar, Wallet,
  GraduationCap, Briefcase, Landmark, Banknote, Users, Calculator, Rocket,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

/**
 * Retirement Calculator — future value of retirement savings + withdrawal.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Future value of a present sum + recurring contribution (annuity):
 *   FV = PV × (1 + r)^t  +  PMT × [((1 + r)^t − 1) / r]
 *   PV = current savings
 *   PMT = annual contribution (made at end of each year — ordinary annuity)
 *   r = expected annual real/nominal return (decimal, e.g. 0.07)
 *   t = years to retirement = retirementAge − currentAge
 *
 * Monthly withdrawal (nominal)  = FV / (retirementYears × 12)
 * Inflation-adjusted (today's $) = nominal / (1 + inflation)^t
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtUSD0(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}

const parseNum = (s: string): number => {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
};

type YearRow = {
  age: number;
  year: number;
  startBalance: number;
  contribution: number;
  interest: number;
  endBalance: number;
};

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Calendar,
    title: '1. Enter Ages + Savings + Contributions',
    desc: 'Type your current age, target retirement age, current retirement savings, and how much you contribute annually. All four are the inputs to the future-value formula.',
  },
  {
    icon: TrendingUp,
    title: '2. Set Return + Inflation',
    desc: 'Pick an expected annual return (7% is a stock-heavy portfolio) and an inflation rate (3% is the long-run US average). The calculator handles both nominal and real growth.',
  },
  {
    icon: Calculator,
    title: '3. See Nest Egg + Monthly Income',
    desc: 'Get the total at retirement (FV), nominal monthly withdrawal, inflation-adjusted monthly income in today’s dollars, and a year-by-year growth chart.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: GraduationCap, name: 'Young Savers (20s–30s)', desc: 'See the magic of compounding over 30–40 years. A $10k annual contribution from age 25 to 65 at 7% return grows to ~$2M, with ~$1.7M coming from investment growth alone.' },
  { icon: Briefcase, name: 'Mid-Career Professionals', desc: 'Estimate if you’re on track. Age 45 with $250k saved, adding $15k/yr at 7%: you’ll hit ~$1.2M by 65. Compare against your target number.' },
  { icon: Rocket, name: 'Early Retirees (FIRE)', desc: 'Plan for an early retirement at 50 or 55. With a longer retirement horizon (35+ years) and lower Social Security income, the nest egg needs to be bigger and last longer.' },
  { icon: Users, name: 'Couples Planning Together', desc: 'Combine two incomes, two 401(k) balances, and shared retirement age targets. See combined nest egg and joint monthly withdrawal capacity.' },
  { icon: Landmark, name: 'Pre-Retirees (50s+)', desc: 'Catch-up contribution mode: ages 50+ can add $7,500 extra to a 401(k) and $1,000 to an IRA. Run the math with and without catch-up to see the difference.' },
  { icon: Banknote, name: 'Withdrawal Planners', desc: 'Test the 4% rule: $1M × 4% = $40k/yr for 30 years (historically safe). Adjust the years-in-retirement input to test 3.5%, 4%, and 5% withdrawal rates.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to retirement calculator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Retirement Calculator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">Everything you need to know about retirement savings, the future-value formula, the 4% rule, and how to plan for a comfortable retirement.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>What Is a Retirement Calculator?</h3>
          <p>A <strong>retirement calculator</strong> is a free online tool that projects how much money you’ll have saved by the time you retire and how much monthly income that nest egg can support. You enter your current age, retirement age, current savings, annual contributions, expected investment return, years in retirement, and inflation rate — and the tool computes your <strong>future value (FV)</strong> at retirement, your <strong>nominal monthly withdrawal</strong>, and the <strong>inflation-adjusted monthly income</strong> in today’s dollars.</p>
          <p>Retirement is the largest financial goal most people will ever plan for. Unlike a mortgage or car loan with a fixed term, retirement planning has compounding growth, withdrawals, inflation, and decades of uncertainty. A good calculator makes the math transparent so you can adjust inputs until you find a plan that works.</p>

          <h3>Why Use Our Free Retirement Calculator?</h3>
          <ul>
            <li><strong>Real future-value formula</strong> — uses FV = PV × (1+r)^t + PMT × [((1+r)^t − 1) ÷ r], the standard annuity formula that combines a starting sum with recurring contributions.</li>
            <li><strong>Nominal + inflation-adjusted income</strong> — see both the raw monthly withdrawal and what it’s actually worth in today’s purchasing power. $5,000/mo in 2050 dollars is not $5,000/mo today.</li>
            <li><strong>Year-by-year growth chart</strong> — bar chart shows your balance growing from age 35 to retirement age. See how compounding accelerates in later years as the balance grows.</li>
            <li><strong>Accumulation table</strong> — first 5 years broken out with starting balance, interest earned, contribution, and ending balance, so you can see the math working step by step.</li>
            <li><strong>Customizable inputs</strong> — any current age, retirement age, savings, contribution, return rate, retirement duration, and inflation rate. Plan for early retirement, traditional retirement, or late retirement.</li>
            <li><strong>100% private</strong> — runs entirely in your browser. Your age, savings, and contribution figures never leave your device. No signup, no server, no tracking.</li>
          </ul>

          <h3>The Future-Value Formula Explained</h3>
          <p>Retirement savings grow in two ways: the money you already have grows by investment returns, AND you keep adding new contributions each year which also grow. The formula that captures both is:</p>
          <p><strong>FV = PV × (1 + r)^t + PMT × [((1 + r)^t − 1) ÷ r]</strong></p>
          <ul>
            <li><strong>PV</strong> = present value (your current retirement savings)</li>
            <li><strong>PMT</strong> = annual contribution (made at end of each year — an ordinary annuity)</li>
            <li><strong>r</strong> = expected annual return (decimal, e.g. 0.07 for 7%)</li>
            <li><strong>t</strong> = years to retirement = retirementAge − currentAge</li>
          </ul>
          <p>The first term (PV × (1+r)^t) is the growth of your existing savings. The second term (the annuity formula) is the growth of your contributions. Sum them for total nest egg.</p>

          <h3>How Inflation Eats Your Retirement</h3>
          <p>Inflation is the silent killer of retirement plans. A dollar in 2050 will buy much less than a dollar today. The calculator’s inflation-adjusted income shows the real purchasing power of your future monthly withdrawal.</p>
          <p>The formula: <strong>monthlyReal = monthlyNominal ÷ (1 + inflation)^t</strong>. At 3% inflation over 30 years, the deflator is (1.03)^30 ≈ 2.43. So $5,000/mo nominal in 30 years is worth only $5,000 ÷ 2.43 = $2,058/mo in today’s dollars.</p>
          <p>This is why a $1M nest egg isn’t “enough” for a 30-year retirement that starts in 2050 — $40k/yr in 2050 dollars might only buy $18k/yr of today’s goods. Always look at the inflation-adjusted number, not the nominal one.</p>

          <h3>The 4% Rule: How Much Can You Withdraw?</h3>
          <p>The <strong>4% rule</strong> is a guideline from the Trinity Study (1998): if you withdraw 4% of your starting retirement balance in year 1, then adjust that dollar amount for inflation each year, your money has historically lasted 30+ years in ~95% of historical scenarios.</p>
          <ul>
            <li><strong>$1M nest egg</strong> → $40,000/yr or $3,333/mo (4% rule)</li>
            <li><strong>$2M nest egg</strong> → $80,000/yr or $6,667/mo (4% rule)</li>
            <li><strong>$500k nest egg</strong> → $20,000/yr or $1,667/mo (4% rule)</li>
          </ul>
          <p>This calculator uses a simpler model: divide the nest egg evenly across all withdrawal months. For a 25-year retirement (300 months), $1M ÷ 300 = $3,333/mo. The 4% rule is a real-world refinement that accounts for investment growth during retirement; for planning purposes both approaches give a similar monthly figure.</p>

          <h3>How Much Should You Save for Retirement?</h3>
          <p>Common rules of thumb:</p>
          <ul>
            <li><strong>Save 15% of gross income</strong> — including employer match. A $75k earner saving 15% = $11,250/yr (split between employee and employer).</li>
            <li><strong>1× salary by age 30</strong>, 2× by 35, 3× by 40, 4× by 45, 6× by 50, 7× by 55, 8× by 60, 10× by 67. So a 40-year-old earning $75k should have ~$225k saved.</li>
            <li><strong>Replace 70–80% of pre-retirement income</strong> — most retirees spend less than when working (no commute, no payroll tax, lower housing if paid off), so 70–80% replacement is usually enough.</li>
            <li><strong>Nest egg = 25× annual expenses</strong> — the inverse of the 4% rule. If you need $60k/yr, target $1.5M.</li>
          </ul>
          <p>Use the calculator to test scenarios at your savings rate and see if you hit your target number by your target age.</p>

          <h3>Step-by-Step: Using the Retirement Calculator</h3>
          <ol>
            <li><strong>Enter your current age and retirement age.</strong> The difference is t, the number of years your money has to grow. 35 → 65 = 30 years.</li>
            <li><strong>Enter your current savings.</strong> This is the total across all retirement accounts (401(k), IRA, Roth, brokerage). Use today’s balance.</li>
            <li><strong>Enter your annual contribution.</strong> Include your contribution + employer match + IRA contributions. 401(k) max is $23,000 in 2024; IRA max is $7,000.</li>
            <li><strong>Enter expected annual return.</strong> 7% is a stock-heavy portfolio (S&P 500 historical average, adjusted for inflation). 5% is a 60/40 stock-bond mix. 3% is conservative/cash-heavy.</li>
            <li><strong>Enter years in retirement.</strong> 25 is common; 30 is safer if you retire at 60; 35+ for early retirees. Plan to age 95 or 100 for safety.</li>
            <li><strong>Enter inflation rate.</strong> 3% is the long-run US average. Use 2.5% for the post-2000 average, or 0% to see nominal numbers only.</li>
            <li><strong>Read the result.</strong> Big number is total at retirement. The two cards below show nominal monthly withdrawal and inflation-adjusted (today’s dollars) monthly withdrawal.</li>
            <li><strong>Scan the growth chart.</strong> See how your balance grows year by year. Note how compounding accelerates in the later years as the balance gets larger.</li>
          </ol>

          <h3>Nominal vs Real Return: Which to Use?</h3>
          <p>The calculator can work with either nominal or real (inflation-adjusted) returns:</p>
          <ul>
            <li><strong>Nominal return</strong> — the headline rate stocks have returned (~10% nominal for S&P 500). Enter 10% as the return and 3% as inflation; the nominal income will be much higher than the inflation-adjusted income.</li>
            <li><strong>Real return</strong> — the nominal rate minus inflation (~7% real for S&P 500). Enter 7% as the return and 0% as inflation; the two numbers will match, giving you the answer directly in today’s dollars.</li>
          </ul>
          <p>Most planners use the second approach: enter the real return (7%) and set inflation to 0%. The result is immediately interpretable as today’s purchasing power.</p>

          <h3>Catch-Up Contributions After Age 50</h3>
          <p>The IRS allows workers 50 and older to make additional “catch-up” contributions to retirement accounts:</p>
          <ul>
            <li><strong>401(k) catch-up</strong> — extra $7,500 in 2024 (on top of the $23,000 base, so $30,500 total).</li>
            <li><strong>IRA catch-up</strong> — extra $1,000 in 2024 (on top of the $7,000 base, so $8,000 total).</li>
            <li><strong>HSA catch-up</strong> — extra $1,000 for those 55 and older (on top of the $4,150 individual / $8,300 family base).</li>
          </ul>
          <p>Run the calculator twice — once with the regular contribution and once with the catch-up amount — to see how much the extra $8,500/yr from age 50 to 65 adds to your nest egg. At 7% return over 15 years, an extra $8,500/yr adds about $214k to your retirement savings.</p>

          <h3>What’s Not in This Calculator</h3>
          <ul>
            <li><strong>Social Security</strong> — most retirees also receive Social Security. Average benefit is ~$1,800/mo ($21,600/yr). Add this on top of your withdrawal income.</li>
            <li><strong>Pensions</strong> — some workers (teachers, public employees, military) have traditional defined-benefit pensions. Add the monthly pension to your withdrawal income.</li>
            <li><strong>Taxes in retirement</strong> — Traditional 401(k)/IRA withdrawals are taxed as ordinary income. Roth withdrawals are tax-free. The calculator shows pre-tax income; reduce by 10–22% for taxes.</li>
            <li><strong>Required Minimum Distributions (RMDs)</strong> — Traditional 401(k)/IRA require withdrawals starting at age 73 (2024 rule). This may force larger withdrawals than you want.</li>
            <li><strong>Market volatility</strong> — the calculator assumes a constant return. Real markets have down years, especially the “sequence-of-returns risk” if a crash hits early in retirement.</li>
            <li><strong>Healthcare costs</strong> — Medicare doesn’t start until 65, so early retirees need to budget for private insurance. Long-term care is also excluded.</li>
          </ul>

          <h3>Ready to Plan Your Retirement?</h3>
          <p>Now you know how the future-value formula works, why inflation is the silent retirement killer, what the 4% rule means, and how much you should be saving by age. Scroll back to the calculator above, enter your ages, savings, contributions, return, and inflation, and see your projected nest egg, monthly income, and growth chart in under a second.</p>
          <p><a href="#tool">Jump back to the retirement calculator ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

export default function RetirementCalculatorClient() {
  const [currentAge, setCurrentAge] = useState<number>(35);
  const [retirementAge, setRetirementAge] = useState<number>(65);
  const [currentSavings, setCurrentSavings] = useState<number>(50000);
  const [annualContribution, setAnnualContribution] = useState<number>(10000);
  const [annualReturn, setAnnualReturn] = useState<number>(7);
  const [retirementYears, setRetirementYears] = useState<number>(25);
  const [inflationRate, setInflationRate] = useState<number>(3);

  const calc = useMemo(() => {
    // Ages are clamped at the input (current 10–100, retirement 40–100);
    // these bounds are re-applied here defensively so t can never blow up
    // the year-by-year loop (RangeError on absurd ages).
    const t = Math.max(0, Math.min(100, retirementAge) - Math.max(10, currentAge));
    const r = Math.max(0, annualReturn) / 100;
    const infl = Math.max(0, inflationRate) / 100;
    const PV = Math.max(0, currentSavings);
    const PMT = Math.max(0, annualContribution);

    // FV at retirement
    let fv = 0;
    if (t > 0) {
      const growth = Math.pow(1 + r, t);
      const fvPV = PV * growth;
      const fvPMT = r > 0 ? PMT * ((growth - 1) / r) : PMT * t;
      fv = fvPV + fvPMT;
    } else {
      fv = PV + PMT * t;
    }

    // Withdrawal
    const months = Math.max(1, retirementYears * 12);
    const monthlyNominal = fv / months;
    // Inflation-adjusted (today's purchasing power): deflation factor (1+infl)^t
    const deflator = Math.pow(1 + infl, t);
    const monthlyReal = monthlyNominal / deflator;
    const annualNominal = monthlyNominal * 12;
    const annualReal = monthlyReal * 12;

    // Year-by-year growth chart (accumulation phase)
    const rows: YearRow[] = [];
    let balance = PV;
    for (let y = 1; y <= t; y++) {
      const start = balance;
      const interest = balance * r;
      balance = balance + interest + PMT;
      rows.push({
        age: currentAge + y,
        year: y,
        startBalance: start,
        contribution: PMT,
        interest,
        endBalance: balance,
      });
    }

    return {
      t, fv, months, monthlyNominal, monthlyReal,
      annualNominal, annualReal, rows,
    };
  }, [currentAge, retirementAge, currentSavings, annualContribution,
      annualReturn, retirementYears, inflationRate]);

  // Max bar value for chart scaling — reduce-based max: Math.max(...spread)
  // on a large rows array throws RangeError and crashes the render.
  const maxBalance = calc.rows.length > 0
    ? calc.rows.reduce((m, r) => (r.endBalance > m ? r.endBalance : m), 1)
    : 1;

  return (
    <GeneratorToolShell toolFirst={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/retirement-calculator.webp"
          alt="Free online retirement calculator projecting retirement savings growth with monthly contributions and compound interest"
        />
      }
      title="Retirement Calculator"
      seoTitle="Retirement Calculator"
      seoDescription="Plan your retirement savings. Enter current age, retirement age, current savings, annual contribution, expected return, and years in retirement. See total at retirement, monthly withdrawal, inflation-adjusted income, and year-by-year growth chart."
      icon={PiggyBank}
      statusNote="100% on-device"
      tagline="Projected nest egg from savings, contributions and returns."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/retirement-calculator/" family="Calculators" />}
      features={[
        { icon: PiggyBank, title: 'Future Value', desc: 'Standard FV formula combining a present sum and recurring annual contributions: FV = PV(1+r)^t + PMT × [((1+r)^t − 1) / r].' },
        { icon: Wallet, title: 'Monthly Withdrawal', desc: 'See the sustainable monthly income your nest egg can support throughout retirement, divided evenly across all withdrawal months.' },
        { icon: TrendingUp, title: 'Inflation-Adjusted', desc: 'Set an inflation rate (default 3%) and instantly see today\'s purchasing-power equivalent of your future monthly income.' },
        { icon: Calendar, title: 'Growth Chart', desc: 'Year-by-year accumulation table shows starting balance, interest earned, contribution, and ending balance from now until retirement.' },
      ]}
      faqs={[
        { q: 'How is the total at retirement calculated?', a: 'Using the future-value formula for a present sum plus an ordinary annuity: FV = PV × (1 + r)^t + PMT × [((1 + r)^t − 1) / r], where PV is current savings, PMT is annual contribution, r is the annual return as a decimal (e.g. 0.07 for 7%), and t is years until retirement (retirementAge − currentAge).' },
        { q: 'What is the inflation-adjusted monthly income?', a: 'It is the nominal monthly withdrawal discounted back to today\'s dollars using the inflation rate you set: monthlyReal = monthlyNominal / (1 + inflation)^t. This tells you what your future income is actually worth in current purchasing power.' },
        { q: 'Should I use nominal or real (inflation-adjusted) return?', a: 'Either works. If you enter a nominal expected return (e.g. 7%) and a 3% inflation rate, the inflation-adjusted income will reflect today\'s purchasing power. If you enter a real return (e.g. 4%) and set inflation to 0%, the nominal and inflation-adjusted figures will match.' },
        { q: 'How does the growth chart work?', a: 'Each year the calculator applies your expected return to the starting balance (investment growth) then adds your annual contribution. The chart shows how compounding accelerates in later years as the balance grows.' },
        { q: 'Is my financial information private?', a: 'Yes. All calculations run entirely in your browser using JavaScript. Your age, savings, and contribution figures never leave your device — no signup, no server, no tracking.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Inputs — ages */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Current Age</label>
              <NumberInput
                type="number" inputMode="numeric" min={10} max={100}
                value={currentAge || ''}
                onChange={(e) => setCurrentAge(Math.min(100, parseNum(e.target.value)))}
                onBlur={() => setCurrentAge((v) => Math.max(10, v))}
                placeholder="35"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Retirement Age</label>
              <NumberInput
                type="number" inputMode="numeric" min={40} max={100}
                value={retirementAge || ''}
                onChange={(e) => setRetirementAge(Math.min(100, parseNum(e.target.value)))}
                onBlur={() => setRetirementAge((v) => Math.max(40, v))}
                placeholder="65"
              />
            </div>
          </div>

          {/* Savings + contribution */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Current Savings ($)</label>
              <div className="relative">
                <PiggyBank className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <NumberInput
                  type="number" inputMode="decimal" min={0}
                  value={currentSavings || ''}
                  onChange={(e) => setCurrentSavings(parseNum(e.target.value))}
                  className="pl-8"
                  placeholder="50000"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Annual Contribution ($)</label>
              <div className="relative">
                <Wallet className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <NumberInput
                  type="number" inputMode="decimal" min={0}
                  value={annualContribution || ''}
                  onChange={(e) => setAnnualContribution(parseNum(e.target.value))}
                  className="pl-8"
                  placeholder="10000"
                />
              </div>
            </div>
          </div>

          {/* Return + retirement years */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Expected Annual Return (%)</label>
              <NumberInput
                type="number" inputMode="decimal" step="0.1" min={0}
                value={annualReturn || ''}
                onChange={(e) => setAnnualReturn(parseNum(e.target.value))}
                placeholder="7"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Years in Retirement</label>
              <NumberInput
                type="number" inputMode="numeric" min={1}
                value={retirementYears || ''}
                onChange={(e) => setRetirementYears(Math.max(1, parseNum(e.target.value)))}
                placeholder="25"
              />
            </div>
          </div>

          {/* Inflation */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Inflation Rate (%) — used to compute today&apos;s-dollars income</label>
            <NumberInput
              type="number" inputMode="decimal" step="0.1" min={0}
              value={inflationRate || ''}
              onChange={(e) => setInflationRate(parseNum(e.target.value))}
              placeholder="3"
            />
          </div>

          {/* Big result — total at retirement */}
          <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total at Retirement (age {retirementAge})</div>
            <div className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums">{fmtUSD0(calc.fv)}</div>
            <div className="mt-2 text-[10px] text-muted-foreground">
              Over {calc.t} years • starting from {fmtUSD0(currentSavings)} + {fmtUSD0(annualContribution)}/yr at {annualReturn}% return
            </div>
          </div>

          {/* Withdrawal cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Monthly Withdrawal (nominal)</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.monthlyNominal)}</div>
              <div className="text-[10px] text-muted-foreground mt-0.5">≈ {fmtUSD0(calc.annualNominal)} / year</div>
            </div>
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
              <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-1">Inflation-Adjusted (today&apos;s $)</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.monthlyReal)}</div>
              <div className="text-[10px] text-muted-foreground mt-0.5">≈ {fmtUSD0(calc.annualReal)} / year · at {inflationRate}% inflation</div>
            </div>
          </div>

          {/* Growth chart */}
          {calc.rows.length > 0 && (
            <div>
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Growth Chart — Balance by Year</div>
              <div className="rounded-lg border border-border/40 p-3 bg-muted/10 space-y-1 max-h-72 overflow-y-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                {calc.rows.map((row) => {
                  const pct = Math.max(0, Math.min(100, (row.endBalance / maxBalance) * 100));
                  return (
                    <div key={row.year} className="flex items-center gap-2">
                      <div className="w-16 shrink-0 text-[10px] text-muted-foreground tabular-nums">
                        Age {row.age}
                      </div>
                      <div className="flex-1 min-w-0 h-5 rounded bg-muted/40 relative overflow-hidden">
                        <div
                          className="h-full bg-primary/70 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="w-24 shrink-0 text-right text-[10px] font-semibold text-foreground tabular-nums">
                        {fmtUSD0(row.endBalance)}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-[10px] text-muted-foreground/70 mt-1.5">
                Bar length is proportional to year-end balance. Each year: beginning balance grows by {annualReturn}% (interest), then your {fmtUSD0(annualContribution)} contribution is added.
              </p>
            </div>
          )}

          {/* Year-by-year table (first 5 rows summary) */}
          {calc.rows.length > 0 && (
            <div>
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Accumulation Detail (first 5 years shown)</div>
              <div className="overflow-x-auto rounded-lg border border-border/40">
                <table className="w-full text-xs">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="px-2.5 py-2 text-left font-semibold text-muted-foreground">Age</th>
                      <th className="px-2.5 py-2 text-right font-semibold text-muted-foreground">Start</th>
                      <th className="px-2.5 py-2 text-right font-semibold text-muted-foreground">Interest</th>
                      <th className="px-2.5 py-2 text-right font-semibold text-muted-foreground">Contrib.</th>
                      <th className="px-2.5 py-2 text-right font-semibold text-muted-foreground">End</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calc.rows.slice(0, 5).map((r) => (
                      <tr key={r.year} className="border-t border-border/30">
                        <td className="px-2.5 py-2 text-foreground">{r.age}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums text-muted-foreground">{fmtUSD0(r.startBalance)}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums text-emerald-600 dark:text-emerald-400">+{fmtUSD0(r.interest)}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums text-muted-foreground">+{fmtUSD0(r.contribution)}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums font-semibold text-foreground">{fmtUSD0(r.endBalance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-muted-foreground/70 mt-1.5">
                Showing first 5 of {calc.rows.length} years. The chart above shows the full accumulation phase.
              </p>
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
