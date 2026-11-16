'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { StarButton } from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Card, CardContent } from '@/components/ui/card';
import { NumberInput } from '@/components/ui/number-input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GrowthLineChart, CompareBars, ChartLabel, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import {
  TrendingUp,
  DollarSign,
  Calendar,
  Table as TableIcon,
  ArrowRight,
  Calculator,
  PiggyBank,
  Plus,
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

function fmtUSD0(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    maximumFractionDigits: 0,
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

  // Presentation-only: evenly sampled balance curve for the live chart —
  // the exact futureValue() formula the useMemo above applies, sampled at
  // evenly spaced year marks — plus the interest share of the final balance.
  const sampledYears = Math.min(MAX_YEARS, Math.max(0, years));
  const growthSteps = Math.min(35, Math.max(8, sampledYears));
  const growthPoints: number[] = [];
  for (let i = 0; i <= growthSteps; i++) {
    growthPoints.push(
      futureValue(Math.max(0, principal), Math.max(0, annualRate), freq, (sampledYears * i) / growthSteps, Math.max(0, monthlyContribution)),
    );
  }
  const interestSharePct = result.finalAmount > 0 ? Math.round((result.totalInterest / result.finalAmount) * 100) : 0;

  return (
  <ContentPageShell>
    <div className="flex min-h-dvh flex-col">

        <section className="qre-grid">
          <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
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
                {/* Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Principal ($)</label>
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
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Annual Rate (%)</label>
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
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Compounding Frequency</label>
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
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Years</label>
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
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Monthly Contribution ($, optional)</label>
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

                {/* Live stat mini-cards */}
                <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Final Amount</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(result.finalAmount)}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Contributions</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(result.totalContributions)}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Interest Earned</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(result.totalInterest)}</div>
                  </div>
                </div>

                {/* Note */}
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  <span className="font-bold text-foreground">{fmtUSD(principal)}</span> at <span className="font-bold text-foreground">{annualRate}%</span> compounded{' '}
                  <span className="font-bold text-foreground">{freq}</span> for <span className="font-bold text-foreground">{years} years</span> with{' '}
                  <span className="font-bold text-foreground">{fmtUSD(monthlyContribution)}/mo</span> added grows to{' '}
                  <span className="font-bold text-signal">{fmtUSD(result.finalAmount)}</span> — <span className="font-bold text-signal">{interestSharePct}%</span> of that balance is interest earned.
                </p>
                      </div>
                    </div>

                    {/* RIGHT — live growth curve + deposit split */}
                    <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                      <ChartLabel>Live Growth Curve</ChartLabel>
                      <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                        <GrowthLineChart
                          points={growthPoints}
                          color={CHART_SIGNAL}
                          formatY={fmtUSD0}
                          xLabels={['Year 0', `Year ${years}`]}
                          ariaLabel={`Line chart: savings balance grows from ${fmtUSD0(Math.max(0, principal))} to ${fmtUSD0(result.finalAmount)} over ${years} years`}
                          baselineZero={true}
                        />
                        <div className="mt-5">
                          <CompareBars
                            ariaLabel="Bar comparison: total deposits versus interest earned"
                            rows={[
                              { label: 'Total Deposits', value: result.totalContributions, formatted: fmtUSD(result.totalContributions), color: CHART_INK },
                              { label: 'Interest Earned', value: result.totalInterest, formatted: fmtUSD(result.totalInterest), color: CHART_SIGNAL },
                            ]}
                          />
                        </div>
                      </div>
                      <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                        Updates live as you edit — the curve samples the same compound formula as the results, and the bars split your final balance between deposits and interest.
                      </p>
                    </div>
                  </div>

                  {/* Year-by-year table — full width */}
                  {result.rows.length > 0 && (
                    <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
                      <div className="mb-2 flex items-baseline justify-between gap-2">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Year-by-Year Growth</div>
                        <div className="font-mono text-[10px] text-muted-foreground/70">balance = principal + contributions + interest</div>
                      </div>
                      <div className="max-h-96 overflow-y-auto rounded-lg border border-border/40 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                        <table className="w-full text-xs">
                          <thead className="bg-muted/40 sticky top-0">
                            <tr>
                              <th className="px-2 sm:px-2.5 py-2 text-left font-semibold text-muted-foreground">Year</th>
                              <th className="px-2 sm:px-2.5 py-2 text-right font-semibold text-muted-foreground">Balance</th>
                              <th className="px-2 sm:px-2.5 py-2 text-right font-semibold text-muted-foreground">Interest This Year</th>
                            </tr>
                          </thead>
                          <tbody>
                            {result.rows.map((r) => (
                              <tr key={r.year} className="border-t border-border/30">
                                <td className="px-2 sm:px-2.5 py-2 text-foreground">{r.year}</td>
                                <td className="px-2 sm:px-2.5 py-2 text-right break-all tabular-nums font-semibold text-foreground">{fmtUSD(r.balance)}</td>
                                <td className="px-2 sm:px-2.5 py-2 text-right break-all tabular-nums text-emerald-600 dark:text-emerald-400">+{fmtUSD(r.interest)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground/70">
                        Interest earned per year accelerates as the balance grows — the snowball effect of compounding.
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
