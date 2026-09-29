'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  TrendingUp, DollarSign, Calendar, Table as TableIcon,
} from 'lucide-react';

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

export default function CompoundInterestClient() {
  const [principal, setPrincipal] = useState<number>(10000);
  const [annualRate, setAnnualRate] = useState<number>(7);
  const [freq, setFreq] = useState<Freq>('monthly');
  const [years, setYears] = useState<number>(20);
  const [monthlyContribution, setMonthlyContribution] = useState<number>(250);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const result = useMemo(() => {
    const P = Math.max(0, principal);
    const rate = Math.max(0, annualRate);
    const t = Math.max(0, years);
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
    <GeneratorToolShell toolFirst={true}
      title="Compound Interest Calculator"
      seoTitle="Compound Interest Calculator"
      seoDescription="Free compound interest calculator. Enter principal, annual rate, compounding frequency (daily/weekly/monthly/quarterly/annually), years, and optional monthly contributions. See final amount, total interest, total contributions, and year-by-year growth. 100% browser-based."
      features={[
        { icon: TrendingUp, title: 'Compound Growth', desc: 'Standard formula A = P(1+r/n)^(nt) + PMT × [((1+r/n)^(nt) − 1) / (r/n)] computes exact future value with regular contributions.' },
        { icon: Calendar, title: '5 Frequencies', desc: 'Choose compounding frequency: daily (365), weekly (52), monthly (12), quarterly (4), or annually (1). More frequent = slightly higher yield.' },
        { icon: DollarSign, title: 'Regular Contributions', desc: 'Add an optional monthly contribution — perfect for modeling recurring investments like $250/month into a retirement or savings account.' },
        { icon: TableIcon, title: 'Year-by-Year Growth', desc: 'See your balance and interest earned in each year of the investment horizon. Spot the snowball effect as compound growth accelerates over time.' },
      ]}
      faqs={[
        { q: 'What is compound interest?', a: 'Compound interest is interest earned on both the principal and previously-accumulated interest. The formula A = P(1+r/n)^(nt) captures the snowball effect, where n is compounding frequency and t is years.' },
        { q: 'How are monthly contributions handled with daily compounding?', a: 'Your monthly contribution is converted to a per-compounding-period amount (annual contribution ÷ periods per year). It then earns compound interest at the chosen frequency until the end of the term.' },
        { q: 'What compounding frequency should I use?', a: "Most bank savings accounts compound daily or monthly. Investment accounts (stocks, ETFs) effectively compound at the asset's growth rate, often modeled annually. Use monthly as a reasonable default." },
        { q: 'Does this calculator account for inflation or taxes?', a: 'No. This shows nominal growth. For real (inflation-adjusted) growth, subtract expected inflation from the rate. For after-tax growth, subtract your marginal tax rate from the interest earned.' },
        { q: 'Is my financial data private?', a: 'Yes. All calculations run entirely in your browser using JavaScript. Nothing is uploaded or logged.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Principal ($)</label>
              <div className="relative">
                <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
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
              <Input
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
              <Input
                type="number" inputMode="numeric" min={1}
                value={years || ''}
                onChange={(e) => setYears(Math.max(1, parseNum(e.target.value)))}
                placeholder="20"
              />
            </div>
          </div>

          {/* Monthly contribution */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Monthly Contribution ($, optional)</label>
            <div className="relative">
              <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                type="number" inputMode="decimal" min={0}
                value={monthlyContribution || ''}
                onChange={(e) => setMonthlyContribution(parseNum(e.target.value))}
                className="pl-8"
                placeholder="250"
              />
            </div>
          </div>

          {/* Big result */}
          <div className="rounded-xl border border-border/60 bg-primary/5 p-4 sm:p-5">
            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Final Amount</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-foreground tabular-nums">{fmtUSD(result.finalAmount)}</div>
            <div className="mt-2 text-[10px] text-muted-foreground">After {years} yrs · {annualRate}% APR · {freq} compounding</div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Contributions</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(result.totalContributions)}</div>
            </div>
            <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Interest Earned</div>
              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(result.totalInterest)}</div>
            </div>
          </div>

          {/* Year-by-year table */}
          {result.rows.length > 0 && (
            <div>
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
      }
    />
  );
}
