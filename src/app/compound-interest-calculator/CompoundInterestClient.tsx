'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Card, CardContent } from '@/components/ui/card';
import { NumberInput } from '@/components/ui/number-input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  TrendingUp,
  DollarSign,
  Calendar,
  Table as TableIcon,
  ArrowRight,
  Calculator,
  Wallet,
  PiggyBank,
  Banknote,
  Landmark,
  Briefcase,
  Building2,
  Users,
  Plus,
  Home,
  GraduationCap,
  BarChart3,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));


const FEATURE_CARDS = [
        { icon: TrendingUp, title: 'Compound Growth', desc: 'Standard formula A = P(1+r/n)^(nt) + PMT × [((1+r/n)^(nt) − 1) / (r/n)] computes exact future value with regular contributions.' },
        { icon: Calendar, title: '5 Frequencies', desc: 'Choose compounding frequency: daily (365), weekly (52), monthly (12), quarterly (4), or annually (1). More frequent = slightly higher yield.' },
        { icon: DollarSign, title: 'Regular Contributions', desc: 'Add an optional monthly contribution — perfect for modeling recurring investments like $250/month into a retirement or savings account.' },
        { icon: TableIcon, title: 'Year-by-Year Growth', desc: 'See your balance and interest earned in each year of the investment horizon. Spot the snowball effect as compound growth accelerates over time.' },
      ];

const HOW_IT_WORKS = [
  {
    icon: PiggyBank,
    title: "1. Enter Principal",
    desc: "Type your starting amount \u2014 the lump sum you are depositing today.",
  },
  {
    icon: TrendingUp,
    title: "2. Set Rate and Term",
    desc: "Enter the annual interest rate (APY), compounding frequency, and number of years you will save.",
  },
  {
    icon: Plus,
    title: "3. Add Monthly Contribution",
    desc: "Optionally add a monthly contribution. Final balance and total interest earned appear instantly.",
  },
];

const USE_CASES = [
  {
    icon: PiggyBank,
    name: "Long-Term Savings",
    desc: "See how a small lump sum grows over 10, 20, or 30 years of compounding.",
  },
  {
    icon: Landmark,
    name: "Retirement Planning",
    desc: "Project your 401(k) or IRA balance at retirement age based on monthly contributions.",
  },
  {
    icon: GraduationCap,
    name: "College Funds",
    desc: "Parents estimate how much a 529 plan will be worth when their child turns 18.",
  },
  {
    icon: Home,
    name: "Down Payment Savings",
    desc: "Work out how much to save each month to afford a house down payment in N years.",
  },
  {
    icon: BarChart3,
    name: "Investment Comparison",
    desc: "Compare bond, CD, and stock returns side by side before choosing where to put your money.",
  },
  {
    icon: Wallet,
    name: "Debt vs Save",
    desc: "Decide whether to pay off a low-interest loan early or invest the extra cash instead.",
  },
];

const FAQ_ITEMS = [
        { q: 'What is compound interest?', a: 'Compound interest is interest earned on both the principal and previously-accumulated interest. The formula A = P(1+r/n)^(nt) captures the snowball effect, where n is compounding frequency and t is years.' },
        { q: 'How are monthly contributions handled with daily compounding?', a: 'Your monthly contribution is converted to a per-compounding-period amount (annual contribution ÷ periods per year). It then earns compound interest at the chosen frequency until the end of the term.' },
        { q: 'What compounding frequency should I use?', a: "Most bank savings accounts compound daily or monthly. Investment accounts (stocks, ETFs) effectively compound at the asset's growth rate, often modeled annually. Use monthly as a reasonable default." },
        { q: 'Does this calculator account for inflation or taxes?', a: 'No. This shows nominal growth. For real (inflation-adjusted) growth, subtract expected inflation from the rate. For after-tax growth, subtract your marginal tax rate from the interest earned.' },
        { q: 'Is my financial data private?', a: 'Yes. All calculations run entirely in your browser using JavaScript. Nothing is uploaded or logged.' },
      ];



/**
 * Compound Interest Calculator.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Formula (future value with regular contributions, ordinary annuity):
 *   A = P(1 + r/n)^(nt)  +  PMT × [((1 + r/n)^(nt) − 1) / (r/n)]
 * where
 *   P   = principal
 *   r   = annual rate (decimal)
 *   n   = compounding periods per year (daily 365 / weekly 52 / monthly 12 / quarterly 4 / annually 1)
 *   t   = years
 *   PMT = per-period contribution = (monthlyContribution × 12) / n
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

type Freq = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annually';
const FREQ_N: Record<Freq, number> = {
  daily: 365, weekly: 52, monthly: 12, quarterly: 4, annually: 1,
};

function futureValue(P: number, annualRatePct: number, freq: Freq, years: number, monthlyContribution: number): number {
  const n = FREQ_N[freq];
  const r = (annualRatePct / 100) / n;
  const totalPeriods = n * years;
  const pmtPerPeriod = (monthlyContribution * 12) / n;
  const principalGrowth = P * Math.pow(1 + r, totalPeriods);
  let contribGrowth = 0;
  if (r === 0) contribGrowth = pmtPerPeriod * totalPeriods;
  else contribGrowth = pmtPerPeriod * ((Math.pow(1 + r, totalPeriods) - 1) / r);
  return principalGrowth + contribGrowth;
}

type GrowthRow = { year: number; balance: number; interest: number };

// Sanity cap: the year-by-year table renders one row per year, so uncapped
// input (e.g. 1e9 years) would freeze the tab. 1–100 years is the standard
// schedule range; larger entries are clamped at the input and defensively here.
const MAX_YEARS = 100;

export default function CompoundInterestClient() {
  const [principal, setPrincipal] = useState<number>(10000);
  const [annualRate, setAnnualRate] = useState<number>(7);
  const [freq, setFreq] = useState<Freq>('monthly');
  const [years, setYears] = useState<number>(20);
  const [yearsClamped, setYearsClamped] = useState(false);
  const [monthlyContribution, setMonthlyContribution] = useState<number>(250);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const result = useMemo(() => {
    const P = Math.max(0, principal);
    const rate = Math.max(0, annualRate);
    const t = Math.min(MAX_YEARS, Math.max(0, years));
    const mc = Math.max(0, monthlyContribution);

    const finalAmount = futureValue(P, rate, freq, t, mc);
    const totalContributions = P + mc * 12 * t;
    const totalInterest = Math.max(0, finalAmount - totalContributions);

    const rows: GrowthRow[] = [];
    let prevBalance = P;
    for (let y = 1; y <= t; y++) {
      const balance = futureValue(P, rate, freq, y, mc);
      const annualContribution = mc * 12;
      const interest = Math.max(0, balance - prevBalance - annualContribution);
      rows.push({ year: y, balance, interest });
      prevBalance = balance;
    }
    return { finalAmount, totalContributions, totalInterest, rows };
  }, [principal, annualRate, freq, years, monthlyContribution]);

  return (
  <ContentPageShell>
    <div className="flex min-h-dvh flex-col">

        <section className="qre-grid">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl">
              <span className="mb-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><TrendingUp className="h-5 w-5" /></div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">
                Compound Interest Calculator
              </h1>
              </div>
              <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
                Project how your savings grow with compound interest. Enter principal, rate, term, and monthly contribution to see the final balance and total interest earned.
              </p>
            </div>
          </div>
        </section>

        <section className="qre-grid scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">

              {/* Premium tool card — same rounded-[28px] shell as QR generator /
                  GeneratorToolShell landing pages (unified gold-standard UI) */}
              <Card className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                <CardContent className="p-4 sm:p-6">
                  <div className="space-y-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
                {/* Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:col-start-1 lg:row-start-1">
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Principal ($)</label>
                    <div className="relative">
                      <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <NumberInput
                        type="number" inputMode="decimal" min={0}
                        value={principal || ''}
                        onChange={(e) => setPrincipal(parseNum(e.target.value))}
                        className="pl-8"
                        placeholder="10000"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Annual Rate (%)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="0.01" min={0}
                      value={annualRate || ''}
                      onChange={(e) => setAnnualRate(parseNum(e.target.value))}
                      placeholder="7"
                    />
                  </div>
                </div>

                {/* Frequency + years */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Compounding Frequency</label>
                    <Tabs value={freq} onValueChange={(v) => setFreq(v as Freq)}>
                      <TabsList className="h-9 w-full grid grid-cols-5">
                        <TabsTrigger value="daily" className="text-[10px] px-1">Daily</TabsTrigger>
                        <TabsTrigger value="weekly" className="text-[10px] px-1">Weekly</TabsTrigger>
                        <TabsTrigger value="monthly" className="text-[10px] px-1">Monthly</TabsTrigger>
                        <TabsTrigger value="quarterly" className="text-[10px] px-1">Qtrly</TabsTrigger>
                        <TabsTrigger value="annually" className="text-[10px] px-1">Annual</TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Years</label>
                    <NumberInput
                      type="number" inputMode="numeric" min={1} max={MAX_YEARS}
                      value={years || ''}
                      onChange={(e) => {
                        const raw = parseNum(e.target.value);
                        setYears(Math.min(MAX_YEARS, Math.max(1, raw)));
                        setYearsClamped(raw > MAX_YEARS);
                      }}
                      placeholder="20"
                    />
                    {yearsClamped && (
                      <p className="mt-1 text-[10px] text-amber-600 dark:text-amber-400">Showing first {MAX_YEARS} years</p>
                    )}
                  </div>
                </div>

                {/* Monthly contribution */}
                <div>
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Monthly Contribution ($, optional)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <NumberInput
                      type="number" inputMode="decimal" min={0}
                      value={monthlyContribution || ''}
                      onChange={(e) => setMonthlyContribution(parseNum(e.target.value))}
                      className="pl-8"
                      placeholder="250"
                    />
                  </div>
                </div>

                {/* Big result */}
                <div className="rounded-xl border border-border bg-primary/5 p-4 sm:p-5 shadow-sm lg:col-start-2 lg:row-start-1">
                  <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Final Amount</div>
                  <div className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums">{fmtUSD(result.finalAmount)}</div>
                  <div className="mt-2 text-[10px] text-muted-foreground">After {years} yrs · {annualRate}% APR · {freq} compounding</div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:col-start-2">
                  <div className="rounded-lg border border-border bg-card p-3">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Contributions</div>
                    <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(result.totalContributions)}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-card p-3">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Interest Earned</div>
                    <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(result.totalInterest)}</div>
                  </div>
                </div>

                {/* Year-by-year table */}
                {result.rows.length > 0 && (
                  <div className="lg:col-span-2">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Year-by-Year Growth</div>
                    <div className="max-h-96 overflow-y-auto rounded-lg border border-border/40 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                      <table className="w-full text-xs">
                        <thead className="bg-muted/40 sticky top-0">
                          <tr>
                            <th className="px-2.5 py-2 text-left font-semibold text-muted-foreground">Year</th>
                            <th className="px-2.5 py-2 text-right font-semibold text-muted-foreground">Balance</th>
                            <th className="px-2.5 py-2 text-right font-semibold text-muted-foreground">Interest This Year</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.rows.map((r) => (
                            <tr key={r.year} className="border-t border-border/30">
                              <td className="px-2.5 py-2 text-foreground">{r.year}</td>
                              <td className="px-2.5 py-2 text-right tabular-nums font-semibold text-foreground">{fmtUSD(r.balance)}</td>
                              <td className="px-2.5 py-2 text-right tabular-nums text-emerald-600 dark:text-emerald-400">+{fmtUSD(r.interest)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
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
            <ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/compound-interest-calculator/" family="Calculators" />
          </div>
        </section>

                <ToolDemoImage src="/images/calculator-tools/compound-interest-calculator.webp" alt="Free online compound interest calculator projecting savings growth over time with regular contributions" ariaLabel="compound interest calculator illustration" />

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Why Choose Us
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Compound Interest Calculator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Real A = P(1 + r/n)^(nt) formula. Compounding daily, monthly, quarterly, or annually. Optional monthly contribution. Pure JavaScript.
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
                Project Your Savings in 3 Steps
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
                Compound Interest for Every Saver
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

        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to compound interest calculator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Compound Interest Calculator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about compound interest, the compounding formula, frequency, APY vs APR, and how small contributions compound over time.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is Compound Interest?</h3>
                <p><strong>Compound interest</strong> is interest earned on both the principal AND the interest already accrued. Albert Einstein is said to have called it 'the eighth wonder of the world' — your money grows exponentially instead of linearly. The formula is <code>A = P × (1 + r/n)^(n × t)</code>, where A is the final amount, P is the principal, r is the annual interest rate, n is the number of compounding periods per year, and t is the number of years.</p>

                <h3>Why Use Our Compound Interest Calculator?</h3>
                <p>Here is what makes this the right tool for savings math:</p>
                <ul>
                  <li><strong>Real compound formula</strong> — A = P × (1 + r/n)^(n × t), not the simple-interest shortcut.</li>
                  <li><strong>Compounding frequency</strong> — daily, monthly, quarterly, semiannually, or annually.</li>
                  <li><strong>Monthly contributions</strong> — add a recurring deposit and the calculator compounds it correctly.</li>
                  <li><strong>Total interest earned</strong> — see how much of your final balance came from interest, not contributions.</li>
                  <li><strong>Any term</strong> — 1 month to 50 years.</li>
                  <li><strong>Private</strong> — every calc runs in your browser. Your financial info never leaves.</li>
                </ul>

                <h3>How the Compound Interest Formula Works</h3>
                <p>For a $10,000 principal at 6% APY compounded monthly for 10 years: <code>A = 10000 × (1 + 0.06/12)^(12 × 10) = 10000 × (1.005)^120 ≈ 10000 × 1.8194 = $18,194</code>. The interest earned is $8,194 — your money nearly doubled without any extra contributions.</p>
                <p>If you add a $100 monthly contribution on top of the $10,000 principal, the future value formula gets a second term: <code>A = P × (1 + r/n)^(nt) + PMT × [((1 + r/n)^(nt) - 1) / (r/n)]</code>. With PMT = $100, the contribution term adds about $16,388 — total final balance about $34,582.</p>

                <h3>APY vs APR: What's the Difference?</h3>
                <p><strong>APR (Annual Percentage Rate)</strong> is the simple yearly rate without compounding. <strong>APY (Annual Percentage Yield)</strong> includes the effect of compounding within the year. A 6% APR compounded monthly has APY = (1 + 0.06/12)^12 - 1 = 6.168%. When comparing bank accounts or CDs, always compare APYs, not APRs. Enter the APY in this calculator.</p>

                <h3>Who Uses a Compound Interest Calculator?</h3>
                <p>Many people run savings math every day:</p>
                <ul>
                  <li><strong>Long-term savers</strong> — see how a lump sum grows over decades.</li>
                  <li><strong>Retirement planners</strong> — project 401(k) and IRA balances at retirement age.</li>
                  <li><strong>Parents</strong> — estimate 529 plan value when a child starts college.</li>
                  <li><strong>Future home buyers</strong> — work out how much to save monthly for a down payment.</li>
                  <li><strong>Investors</strong> — compare bond, CD, savings, and stock returns before allocating.</li>
                  <li><strong>Personal finance coaches</strong> — show clients the power of compounding to motivate saving.</li>
                </ul>

                <h3>Compounding Frequency: Does It Matter?</h3>
                <p>More frequent compounding produces a slightly higher return. For a $10,000 principal at 6% APR over 10 years:</p>
                <ul>
                  <li><strong>Annual</strong> — $17,908.48</li>
                  <li><strong>Semiannual</strong> — $18,061.11</li>
                  <li><strong>Quarterly</strong> — $18,140.18</li>
                  <li><strong>Monthly</strong> — $18,193.97</li>
                  <li><strong>Daily</strong> — $18,219.39</li>
                </ul>
                <p>Going from annual to daily compounding adds only $310 over 10 years on a $10,000 balance. Frequency matters most at high rates and long terms.</p>

                <h3>Tips for Accurate Savings Projections</h3>
                <ol>
                  <li>Use APY (not APR) when comparing bank products — APY already includes compounding effects.</li>
                  <li>For investment accounts, use a conservative expected return (e.g. 7% for stocks, 4% for bonds).</li>
                  <li>If you make contributions at the start of each month (annuity due), your balance is slightly higher than end-of-month contributions.</li>
                  <li>Subtract inflation from your return — a 6% nominal return at 3% inflation is only a 2.9% real return.</li>
                  <li>Re-run the calc each year as your balance and contribution change.</li>
                </ol>

                <h3>Frequently Asked Questions About Compound Interest</h3>
                <p><strong>Is compound interest better than simple interest?</strong> — Always, for the saver. Compound interest earns interest on interest; simple interest only earns on the principal. Over 30 years at 6%, $10,000 grows to $57,435 with compound interest vs $28,000 with simple.</p>
                <p><strong>What is the rule of 72?</strong> — Divide 72 by the interest rate to get the doubling time. At 6%, your money doubles in 12 years. At 8%, it doubles in 9 years.</p>
                <p><strong>Does the calculator include taxes?</strong> — No. Subtract your marginal tax rate from the interest rate to estimate after-tax growth.</p>
                <p><strong>What about inflation?</strong> — To estimate real (inflation-adjusted) growth, subtract expected inflation from the nominal rate.</p>

                <h3>Comparing Compound Interest Calculators</h3>
                <p>When picking a compound interest calculator, look for one that supports:</p>
                <ul>
                  <li><strong>Compounding frequency</strong> — daily, monthly, quarterly, annually.</li>
                  <li><strong>Monthly contributions</strong> — most calculators skip this and only handle a lump sum.</li>
                  <li><strong>Total interest earned</strong> output, not just final balance.</li>
                  <li><strong>Any term length</strong> in years or months.</li>
                  <li><strong>Browser-only math</strong> — your financial data is private.</li>
                </ul>

                <h3>Ready to Project Your Savings?</h3>
                <p>Enter your principal, rate, term, compounding frequency, and optional monthly contribution above to see your final balance and total interest earned. <a href="#tool">Jump back to the calculator above ↑</a></p>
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
                  Everything you need to know about compound interest and savings growth.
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Project Your Savings?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Real compound formula. Daily, monthly, quarterly, annual compounding. Optional monthly contribution. No signup.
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
