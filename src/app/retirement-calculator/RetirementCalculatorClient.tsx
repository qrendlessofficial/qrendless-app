'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import RelatedCalculatorTools from '@/components/shared/RelatedCalculatorTools';
import { Input } from '@/components/ui/input';
import {
  PiggyBank, TrendingUp, Calendar, Wallet,
} from 'lucide-react';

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

export default function RetirementCalculatorClient() {
  const [currentAge, setCurrentAge] = useState<number>(35);
  const [retirementAge, setRetirementAge] = useState<number>(65);
  const [currentSavings, setCurrentSavings] = useState<number>(50000);
  const [annualContribution, setAnnualContribution] = useState<number>(10000);
  const [annualReturn, setAnnualReturn] = useState<number>(7);
  const [retirementYears, setRetirementYears] = useState<number>(25);
  const [inflationRate, setInflationRate] = useState<number>(3);

  const calc = useMemo(() => {
    const t = Math.max(0, retirementAge - currentAge);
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

  // Max bar value for chart scaling
  const maxBalance = calc.rows.length > 0
    ? Math.max(...calc.rows.map(r => r.endBalance), 1)
    : 1;

  return (
    <GeneratorToolShell toolFirst={true}
      title="Retirement Calculator"
      seoTitle="Retirement Calculator"
      seoDescription="Plan your retirement savings. Enter current age, retirement age, current savings, annual contribution, expected return, and years in retirement. See total at retirement, monthly withdrawal, inflation-adjusted income, and year-by-year growth chart."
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
              <Input
                type="number" inputMode="numeric" min={0} max={100}
                value={currentAge || ''}
                onChange={(e) => setCurrentAge(parseNum(e.target.value))}
                placeholder="35"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Retirement Age</label>
              <Input
                type="number" inputMode="numeric" min={0} max={100}
                value={retirementAge || ''}
                onChange={(e) => setRetirementAge(parseNum(e.target.value))}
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
                <Input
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
                <Input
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
              <Input
                type="number" inputMode="decimal" step="0.1" min={0}
                value={annualReturn || ''}
                onChange={(e) => setAnnualReturn(parseNum(e.target.value))}
                placeholder="7"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Years in Retirement</label>
              <Input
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
            <Input
              type="number" inputMode="decimal" step="0.1" min={0}
              value={inflationRate || ''}
              onChange={(e) => setInflationRate(parseNum(e.target.value))}
              placeholder="3"
            />
          </div>

          {/* Big result — total at retirement */}
          <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total at Retirement (age {retirementAge})</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-foreground tabular-nums">{fmtUSD0(calc.fv)}</div>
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
    relatedTools={<RelatedCalculatorTools currentHref="/retirement-calculator/" />}
    />
  );
}
