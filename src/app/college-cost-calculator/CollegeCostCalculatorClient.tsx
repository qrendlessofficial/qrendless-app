'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { BookOpen, GraduationCap, PiggyBank, TrendingUp } from '@/components/shared/sprite-icons';
import { futureValueAnnuity } from '@/lib/finance-math';

/**
 * College Cost Calculator — inflation-forward planning.
 *
 * futureAnnual = cost × (1 + infl)^yearsUntil
 * totalCost    = Σ_{k=0..collegeYears−1} futureAnnual × (1 + infl)^k
 * savings      = futureValueAnnuity(contribution, ret, yearsUntil, 12, saved)
 *                (lump sum + ordinary annuity grown at ret/12 monthly)
 * gap          = totalCost − savings
 * requiredMonthly = gap × i / ((1+i)^n − 1),  i = ret/100/12, n = yearsUntil×12
 */

interface Props { faqs: { q: string; a: string }[] }

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(n);
}

function fmtUSD2(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

const HOW_IT_WORKS = [
  { icon: BookOpen, title: '1. Price Today\u2019s Year', desc: 'Enter the current annual cost of the school you\u2019re targeting — tuition, fees, room and board from its net price page.' },
  { icon: TrendingUp, title: '2. Add Time and Inflation', desc: 'Set the years until enrollment and a cost inflation rate (5% is the historical tuition default); each college year inflates on top of the last.' },
  { icon: PiggyBank, title: '3. Grow Your Savings', desc: 'Enter what\u2019s already saved, your monthly contribution and an expected return — the calculator projects your balance at enrollment and the gap, if any.' },
];

export default function CollegeCostCalculatorClient({ faqs }: Props) {
  const [annualCost, setAnnualCost] = useState<number>(30000);
  const [yearsUntil, setYearsUntil] = useState<number>(10);
  const [inflPct, setInflPct] = useState<number>(5.0);
  const [collegeYears, setCollegeYears] = useState<number>(4);
  const [saved, setSaved] = useState<number>(20000);
  const [monthlyContribution, setMonthlyContribution] = useState<number>(400);
  const [returnPct, setReturnPct] = useState<number>(6.0);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const cost = Math.max(0, annualCost);
    const yrs = Math.max(0, Math.round(yearsUntil || 0));
    const infl = Math.max(0, inflPct) / 100;
    const college = Math.max(1, Math.round(collegeYears || 1));
    const start = Math.max(0, saved);
    const contribution = Math.max(0, monthlyContribution);
    const ret = Math.max(0, returnPct);

    const valid = cost > 0 && yrs > 0;
    const growth = Math.pow(1 + infl, yrs);
    const futureAnnual = cost * growth;

    let totalCost = 0;
    for (let k = 0; k < college; k++) totalCost += futureAnnual * Math.pow(1 + infl, k);

    const savings = futureValueAnnuity(contribution, ret, yrs, 12, start);

    const gap = totalCost - savings;
    const i = ret / 100 / 12;
    const n = yrs * 12;
    const denom = Math.pow(1 + i, n) - 1;
    // Sinking-fund solve: gap·i/((1+i)^n − 1). At 0% return the denominator is 0 —
    // the honest level contribution is then simply gap ÷ number of months.
    const requiredMonthly = gap > 0 ? (denom > 0 && i > 0 ? (gap * i) / denom : gap / Math.max(1, n)) : 0;
    const surplus = gap < 0 ? -gap : 0;

    return { valid, futureAnnual, totalCost, savings, gap, requiredMonthly, surplus, college, yrs };
  }, [annualCost, yearsUntil, inflPct, collegeYears, saved, monthlyContribution, returnPct]);

  const coveredPct = calc.totalCost > 0 ? Math.min(100, Math.round((calc.savings / calc.totalCost) * 100)) : 0;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="College Cost Calculator"
      seoTitle="College Cost Calculator"
      seoDescription="Free college cost calculator. Project 4-year tuition with inflation, grow existing savings and monthly contributions at your expected return, and see the funding gap and the monthly contribution that closes it."
      icon={BookOpen}
      statusNote="100% on-device"
      tagline="Project inflated college costs and find the monthly savings plan that covers them."
      features={[
        { icon: BookOpen, title: 'Inflation-Forward Costs', desc: 'Tuition has outpaced general inflation at roughly 4–6% a year. Each college year is inflated forward individually — a $30,000 year 10 years out at 5% becomes about $48,867 in year one.' },
        { icon: GraduationCap, title: 'Full 4-Year Projection', desc: 'Sums every year of the degree, not just year one — so the true all-in figure (about $210,000 for the default inputs) is what you plan against.' },
        { icon: PiggyBank, title: 'Savings Grown at Market', desc: 'Existing savings compound as a lump sum and monthly contributions as an annuity at your expected return — the default $400/mo at 6% grows past $100,000 in 10 years.' },
        { icon: TrendingUp, title: 'Gap Closing Figure', desc: 'A single actionable number: the level monthly contribution that closes the projected gap by enrollment, solved from the future-value annuity formula.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div>
                <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Current Annual Cost ($)</label>
                <NumberInput
                  type="number" inputMode="decimal" step="1000" min={0}
                  value={annualCost || ''}
                  onChange={(e) => setAnnualCost(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="30000"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Years Until</label>
                  <NumberInput
                    type="number" inputMode="numeric" step="1" min={0}
                    value={yearsUntil || ''}
                    onChange={(e) => setYearsUntil(Math.max(0, Math.round(parseNum(e.target.value))))}
                    className="h-11 text-sm"
                    placeholder="10"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Cost Infl. %</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="0.5" min={0}
                    value={inflPct || ''}
                    onChange={(e) => setInflPct(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="5.0"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">College Years</label>
                  <NumberInput
                    type="number" inputMode="numeric" step="1" min={1}
                    value={collegeYears || ''}
                    onChange={(e) => setCollegeYears(Math.max(1, Math.round(parseNum(e.target.value))))}
                    className="h-11 text-sm"
                    placeholder="4"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Already Saved ($)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="500" min={0}
                    value={saved || ''}
                    onChange={(e) => setSaved(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="20000"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Monthly ($)</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="25" min={0}
                    value={monthlyContribution || ''}
                    onChange={(e) => setMonthlyContribution(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="400"
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Return %</label>
                  <NumberInput
                    type="number" inputMode="decimal" step="0.5" min={0}
                    value={returnPct || ''}
                    onChange={(e) => setReturnPct(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="6.0"
                  />
                </div>
              </div>

              {/* Invalid state */}
              {!calc.valid && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                    Enter today\u2019s annual cost and at least one year until enrollment to project anything.
                  </p>
                </div>
              )}

              {/* Live stat cards */}
              {calc.valid && (
                <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Future Annual Cost</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.futureAnnual)}</div>
                    <div className="text-[9px] text-muted-foreground/70">year one at enrollment</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total {calc.college}-Year Cost</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalCost)}</div>
                    <div className="text-[9px] text-muted-foreground/70">all years, inflated</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Projected Savings</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.savings)}</div>
                    <div className="text-[9px] text-muted-foreground/70">{coveredPct}% of total cost</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{calc.gap > 0 ? 'Required Monthly' : 'Surplus'}</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">
                      {calc.gap > 0 ? fmtUSD2(calc.requiredMonthly) : fmtUSD(calc.surplus)}
                    </div>
                    <div className="text-[9px] text-muted-foreground/70">{calc.gap > 0 ? 'to close the gap' : 'over the projected cost'}</div>
                  </div>
                </div>
              )}

              {/* Summary note */}
              {calc.valid && (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  {calc.gap > 0
                    ? <>Your plan reaches <span className="font-bold text-foreground">{fmtUSD(calc.savings)}</span> against a <span className="font-bold text-foreground">{fmtUSD(calc.totalCost)}</span> bill — a <span className="font-bold text-signal">{fmtUSD(calc.gap)}</span> gap. Raising contributions to <span className="font-bold text-signal">{fmtUSD2(calc.requiredMonthly)}</span>/month closes it by enrollment.</>
                    : <>Your plan reaches <span className="font-bold text-signal">{fmtUSD(calc.savings)}</span> against a {fmtUSD(calc.totalCost)} bill — <span className="font-bold text-foreground">{fmtUSD(calc.surplus)}</span> to spare. You\u2019re on track for the full {calc.college}-year projection.</>}
                </p>
              )}
            </div>
          </div>

          {/* RIGHT — live comparison bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc.valid ? (
                <CompareBars
                  ariaLabel="Bar chart comparing projected college cost with projected savings at enrollment"
                  rows={[
                    { label: 'Projected Cost', value: calc.totalCost, formatted: fmtUSD(calc.totalCost), color: CHART_INK },
                    { label: 'Projected Savings', value: calc.savings, formatted: fmtUSD(calc.savings), color: CHART_SIGNAL },
                  ]}
                />
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <GraduationCap className="mx-auto mb-2 h-6 w-6 text-muted-foreground/50" />
                  <p className="text-[12px] text-muted-foreground">Enter today&rsquo;s annual cost and at least one year until enrollment to see the cost-versus-savings comparison.</p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — when the savings bar reaches the cost bar, the plan covers the degree with nothing left to chance.
            </p>
          </div>
        </div>
      }
    />
  );
}
