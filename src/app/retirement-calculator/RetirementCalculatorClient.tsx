'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { NumberInput } from '@/components/ui/number-input';
import { GrowthLineChart, CompareBars, ChartLabel, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { PiggyBank, TrendingUp, Calendar, Wallet, Calculator } from '@/components/shared/sprite-icons';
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

  // Presentation-only: sampled balance curve for the live chart — evenly
  // spaced points taken from the year-by-year rows the useMemo above already
  // computes — plus the contributions-vs-growth split for the live bars.
  const growthPoints: number[] = [Math.max(0, currentSavings)];
  if (calc.rows.length > 0 && calc.rows.length <= 36) {
    for (const row of calc.rows) growthPoints.push(row.endBalance);
  } else if (calc.rows.length > 36) {
    for (let i = 1; i <= 35; i++) {
      const idx = Math.round(((calc.rows.length - 1) * i) / 35);
      growthPoints.push(calc.rows[idx].endBalance);
    }
  }
  const totalContributed = Math.max(0, currentSavings) + Math.max(0, annualContribution) * calc.t;
  const investmentGrowth = Math.max(0, calc.fv - totalContributed);
  const growthSharePct = calc.fv > 0 ? Math.round((investmentGrowth / calc.fv) * 100) : 0;

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/retirement-calculator.webp"
          alt="Free online retirement calculator projecting retirement savings growth with annual contributions and compound interest"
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
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
          {/* Inputs — ages */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Current Age</label>
              <NumberInput
                type="number" inputMode="numeric" min={10} max={100}
                value={currentAge || ''}
                onChange={(e) => setCurrentAge(Math.min(100, parseNum(e.target.value)))}
                onBlur={() => setCurrentAge((v) => Math.max(10, v))}
                placeholder="35"
              />
            </div>
            <div>
              <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Retirement Age</label>
              <NumberInput
                type="number" inputMode="numeric" min={40} max={100}
                value={retirementAge || ''}
                onChange={(e) => setRetirementAge(Math.min(100, parseNum(e.target.value)))}
                onBlur={() => setRetirementAge((v) => Math.max(40, v))}
                placeholder="65"
              />
            </div>
          </div>

          {/* Retirement-age sanity: a projection needs years of growth */}
          {currentAge > 0 && retirementAge > 0 && retirementAge <= currentAge && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-[12px] leading-relaxed text-red-500">
              Retirement age must be above your current age — with {retirementAge} ≤ {currentAge} there are no growth years, so the figures below are just your current savings spread over the withdrawal period, not a projection.
            </p>
          )}

          {/* Savings + contribution */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Current Savings ($)</label>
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
              <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Annual Contribution ($)</label>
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
              <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Expected Annual Return (%)</label>
              <NumberInput
                type="number" inputMode="decimal" step="0.1" min={0}
                value={annualReturn || ''}
                onChange={(e) => setAnnualReturn(parseNum(e.target.value))}
                placeholder="7"
              />
            </div>
            <div>
              <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Years in Retirement</label>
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
            <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Inflation Rate (%) — used to compute today&apos;s-dollars income</label>
            <NumberInput
              type="number" inputMode="decimal" step="0.1" min={0}
              value={inflationRate || ''}
              onChange={(e) => setInflationRate(parseNum(e.target.value))}
              placeholder="3"
            />
          </div>

          {/* Live stat mini-cards */}
          <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
            <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
              <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total at Retirement (age {retirementAge})</div>
              <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD0(calc.fv)}</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
              <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Monthly Withdrawal</div>
              <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.monthlyNominal)}</div>
              <div className="text-[9px] text-muted-foreground mt-0.5">≈ {fmtUSD0(calc.annualNominal)} / year</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
              <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Inflation-Adjusted (today&apos;s $)</div>
              <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.monthlyReal)}</div>
              <div className="text-[9px] text-muted-foreground mt-0.5">≈ {fmtUSD0(calc.annualReal)} / year · at {inflationRate}% inflation</div>
            </div>
          </div>

          {/* Note */}
          <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
            Over <span className="font-bold text-foreground">{calc.t} years</span> — starting from{' '}
            <span className="font-bold text-foreground">{fmtUSD0(currentSavings)}</span> + <span className="font-bold text-foreground">{fmtUSD0(annualContribution)}/yr</span> at{' '}
            <span className="font-bold text-foreground">{annualReturn}%</span> — <span className="font-bold text-signal">{growthSharePct}%</span> of your nest egg is investment growth. At{' '}
            <span className="font-bold text-foreground">{inflationRate}%</span> inflation, {fmtUSD(calc.monthlyNominal)}/mo spends like{' '}
            <span className="font-bold text-signal">{fmtUSD(calc.monthlyReal)}</span> in today&apos;s dollars.
          </p>
              </div>
            </div>

            {/* RIGHT — live growth curve + contribution split */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Growth Curve</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <GrowthLineChart
                points={growthPoints}
                color={CHART_SIGNAL}
                formatY={fmtUSD0}
                xLabels={[`Age ${currentAge}`, `Age ${retirementAge}`]}
                ariaLabel={`Line chart: retirement balance grows from age ${currentAge} to age ${retirementAge}, reaching ${fmtUSD0(calc.fv)}`}
                baselineZero={true}
              />
              <div className="mt-5">
                <CompareBars
                  ariaLabel="Bar comparison: total contributions versus investment growth"
                  rows={[
                    { label: 'Total Contributions', value: totalContributed, formatted: fmtUSD0(totalContributed), color: CHART_INK },
                    { label: 'Investment Growth', value: investmentGrowth, formatted: fmtUSD0(investmentGrowth), color: CHART_SIGNAL },
                  ]}
                />
              </div>
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — the curve samples the same future-value formula as the results, and the bars split your nest egg between what you put in and what the market added.
              </p>
            </div>
          </div>

          {/* Accumulation table — full width */}
          {calc.rows.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Accumulation Detail (first 5 years shown)</div>
                <div className="font-mono text-[10px] text-muted-foreground/70">start + interest + contribution = end</div>
              </div>
              <div className="overflow-x-auto rounded-lg border border-border/40">
                <table className="w-full text-xs">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="px-2 sm:px-2.5 py-2 text-left font-semibold text-muted-foreground">Age</th>
                      <th className="px-2 sm:px-2.5 py-2 text-right font-semibold text-muted-foreground">Start</th>
                      <th className="px-2 sm:px-2.5 py-2 text-right font-semibold text-muted-foreground">Interest</th>
                      <th className="px-2 sm:px-2.5 py-2 text-right font-semibold text-muted-foreground">Contrib.</th>
                      <th className="px-2 sm:px-2.5 py-2 text-right font-semibold text-muted-foreground">End</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calc.rows.slice(0, 5).map((r) => (
                      <tr key={r.year} className="border-t border-border/30">
                        <td className="px-2 sm:px-2.5 py-2 text-foreground">{r.age}</td>
                        <td className="px-2 sm:px-2.5 py-2 text-right break-all tabular-nums text-muted-foreground">{fmtUSD0(r.startBalance)}</td>
                        <td className="px-2 sm:px-2.5 py-2 text-right break-all tabular-nums text-emerald-600 dark:text-emerald-400">+{fmtUSD0(r.interest)}</td>
                        <td className="px-2 sm:px-2.5 py-2 text-right break-all tabular-nums text-muted-foreground">+{fmtUSD0(r.contribution)}</td>
                        <td className="px-2 sm:px-2.5 py-2 text-right break-all tabular-nums font-semibold text-foreground">{fmtUSD0(r.endBalance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground/70">
                Showing first 5 of {calc.rows.length} years. The live curve above shows the full accumulation phase — each year the balance grows by {annualReturn}% (interest), then your {fmtUSD0(annualContribution)} contribution is added.
              </p>
            </div>
          )}
        </div>
      }
    howItWorks={HOW_IT_WORKS}
        />
  );
}
