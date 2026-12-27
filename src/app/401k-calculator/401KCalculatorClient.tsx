'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { Briefcase, TrendingUp, PiggyBank, Percent } from '@/components/shared/sprite-icons';

/**
 * 401K Calculator — year-by-year retirement projection.
 *
 * Loop (t = 1..years):
 *   salary_t    = salary × (1 + raise)^(t−1)
 *   yourContrib = salary_t × contribution%
 *   match       = min(contribution%, matchLimit%) × salary_t × match%
 *   balance     = balance × (1 + return) + yourContrib + match
 *
 * Defaults: $50,000 balance, $85,000 salary, 10% + 50% match up to 6%,
 * 3% raises, 7% return, 25 years. 100% browser-based, no network.
 */

interface YearRow { year: number; salary: number; you: number; match: number; balance: number }

function fmtUSD(n: number, decimals = 0): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  }).format(n);
}

interface Props { faqs: { q: string; a: string }[] }

export default function K401CalculatorClient({ faqs }: Props) {
  const [balance, setBalance] = useState(50000);
  const [salary, setSalary] = useState(85000);
  const [contribPct, setContribPct] = useState(10);
  const [matchPct, setMatchPct] = useState(50);
  const [matchLimit, setMatchLimit] = useState(6);
  const [raisePct, setRaisePct] = useState(3);
  const [returnPct, setReturnPct] = useState(7);
  const [years, setYears] = useState(25);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const n = Math.floor(years);
    if (!isFinite(n) || n < 1 || n > 80) return null;
    const start = Math.max(0, balance);
    const ret = Math.max(0, returnPct) / 100;
    const raise = Math.max(0, raisePct) / 100;
    const youPct = Math.max(0, Math.min(contribPct, 100)) / 100;
    const matchedPct = Math.min(Math.max(0, Math.min(contribPct, 100)), Math.max(0, matchLimit)) / 100;
    const matchRate = Math.max(0, Math.min(matchPct, 100)) / 100;
    const rows: YearRow[] = [];
    let bal = start;
    let youTotal = 0;
    let matchTotal = 0;
    for (let t = 1; t <= n; t++) {
      const sal = Math.max(0, salary) * Math.pow(1 + raise, t - 1);
      const you = sal * youPct;
      const match = matchedPct * sal * matchRate;
      bal = bal * (1 + ret) + you + match;
      youTotal += you;
      matchTotal += match;
      rows.push({ year: t, salary: sal, you, match, balance: bal });
    }
    return { rows, finalBalance: bal, youTotal, matchTotal, growth: bal - start - youTotal - matchTotal, year1Salary: rows[0].salary, year1You: rows[0].you, year1Match: rows[0].match };
  }, [balance, salary, contribPct, matchPct, matchLimit, raisePct, returnPct, years]);

  // Yearly table: first 3 + last 2 rows with a gap divider on long horizons.
  const tableRows = useMemo(() => {
    if (!calc) return [];
    if (calc.rows.length <= 6) return calc.rows.map((r) => ({ gap: false as const, ...r }));
    return [
      ...calc.rows.slice(0, 3).map((r) => ({ gap: false as const, ...r })),
      { gap: true as const, year: 0, salary: 0, you: 0, match: 0, balance: 0 },
      ...calc.rows.slice(-2).map((r) => ({ gap: false as const, ...r })),
    ];
  }, [calc]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="401K Calculator"
      seoTitle="401K Calculator"
      seoDescription="Project your 401(k) balance at retirement from salary, contributions, employer match, raises, and compound returns."
      icon={Briefcase}
      statusNote="100% on-device"
      tagline="Retirement balance projection with employer match, salary raises, and a year-by-year growth breakdown."
      features={[
        { icon: Briefcase, title: 'Full Employer Match Math', desc: 'Match = min(your %, limit %) × salary × match %. See exactly how much free money a 50% match up to 6% compounds to over a 25-year career.' },
        { icon: TrendingUp, title: 'Raise-Aware Projections', desc: 'Annual salary raises compound your contributions automatically — each year is modeled at that year\'s salary, not flatlined at today\'s pay.' },
        { icon: PiggyBank, title: 'Contributions vs Growth Split', desc: 'The ending balance is split into what you put in, what your employer put in, and what compounding added — so you know where every dollar came from.' },
        { icon: Percent, title: 'Year-by-Year Table', desc: 'Every year\'s salary, contribution, match, and running balance listed in order, so you can sanity-check the trajectory against your real statements.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Briefcase, title: '1. Start With Your Snapshot', desc: 'Enter your current 401(k) balance and annual salary — both are on your latest statement and anchor the whole projection.' },
        { icon: Percent, title: '2. Set Contributions + Match', desc: 'Enter your contribution percent, then copy the employer rule from your plan document (e.g. 50% match on up to 6% of salary).' },
        { icon: TrendingUp, title: '3. Project to Retirement', desc: 'Set expected raises, market return, and years to retirement. The ending balance, match total, and yearly table update live as you type.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="kc-balance" className={labelCls}>Current Balance ($)</label>
                    <NumberInput id="kc-balance" type="number" inputMode="numeric" min={0} className="h-11 text-sm" value={balance || ''} onChange={(e) => setBalance(parseNum(e.target.value))} placeholder="50000" />
                  </div>
                  <div>
                    <label htmlFor="kc-salary" className={labelCls}>Annual Salary ($)</label>
                    <NumberInput id="kc-salary" type="number" inputMode="numeric" min={0} className="h-11 text-sm" value={salary || ''} onChange={(e) => setSalary(parseNum(e.target.value))} placeholder="85000" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="kc-contrib" className={labelCls}>Your Contribution (%)</label>
                    <NumberInput id="kc-contrib" type="number" inputMode="decimal" min={0} max={100} className="h-11 text-sm" value={contribPct || ''} onChange={(e) => setContribPct(parseNum(e.target.value))} placeholder="10" />
                  </div>
                  <div>
                    <label htmlFor="kc-matchpct" className={labelCls}>Employer Match (%)</label>
                    <NumberInput id="kc-matchpct" type="number" inputMode="decimal" min={0} max={100} className="h-11 text-sm" value={matchPct || ''} onChange={(e) => setMatchPct(parseNum(e.target.value))} placeholder="50" />
                  </div>
                  <div>
                    <label htmlFor="kc-matchlimit" className={labelCls}>Match Limit (%)</label>
                    <NumberInput id="kc-matchlimit" type="number" inputMode="decimal" min={0} max={100} className="h-11 text-sm" value={matchLimit || ''} onChange={(e) => setMatchLimit(parseNum(e.target.value))} placeholder="6" />
                  </div>
                </div>
                <p className="-mt-2 text-[10px] leading-relaxed text-muted-foreground/70">
                  Example: 50% match on up to 6% of salary means the employer adds 3% of salary when you contribute 6% or more.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="kc-raise" className={labelCls}>Annual Raise (%)</label>
                    <NumberInput id="kc-raise" type="number" inputMode="decimal" min={0} className="h-11 text-sm" value={raisePct || ''} onChange={(e) => setRaisePct(parseNum(e.target.value))} placeholder="3" />
                  </div>
                  <div>
                    <label htmlFor="kc-return" className={labelCls}>Annual Return (%)</label>
                    <NumberInput id="kc-return" type="number" inputMode="decimal" min={0} className="h-11 text-sm" value={returnPct || ''} onChange={(e) => setReturnPct(parseNum(e.target.value))} placeholder="7" />
                  </div>
                  <div>
                    <label htmlFor="kc-years" className={labelCls}>Years to Retirement</label>
                    <NumberInput id="kc-years" type="number" inputMode="numeric" min={1} max={80} className="h-11 text-sm" value={years || ''} onChange={(e) => setYears(parseNum(e.target.value))} placeholder="25" />
                  </div>
                </div>

                {calc ? (
                  <>
                    {/* Primary result */}
                    <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Balance at Retirement</div>
                      <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none tabular-nums">{fmtUSD(calc.finalBalance)}</div>
                      <div className="text-[11px] text-muted-foreground mt-2">after {Math.floor(years)} years of contributions + compound growth</div>
                    </div>

                    {/* Stat cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Your Contributions</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.youTotal)}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Employer Match</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.matchTotal)}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Investment Growth</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.growth)}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Contributed</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.youTotal + calc.matchTotal)}</div>
                      </div>
                    </div>

                    {/* Summary note */}
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      Year one you contribute <span className="font-bold text-foreground">{fmtUSD(calc.year1You)}</span> on a{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.year1Salary)}</span> salary and the employer adds{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.year1Match)}</span>. Over <span className="font-bold text-foreground">{Math.floor(years)} years</span> that
                      compounds to <span className="font-bold text-signal">{fmtUSD(calc.finalBalance)}</span> — including{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.matchTotal)}</span> of free match money you would lose by contributing under the limit.
                    </p>
                  </>
                ) : (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                    <p className="text-sm font-semibold text-red-500">Enter between 1 and 80 years to retirement to project a balance.</p>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT — live composition bars */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                {calc ? (
                  <CompareBars
                    ariaLabel={`401k ending balance composition: your contributions ${fmtUSD(calc.youTotal)}, employer match ${fmtUSD(calc.matchTotal)}, investment growth ${fmtUSD(calc.growth)}`}
                    rows={[
                      { label: 'Your Contributions', value: calc.youTotal, formatted: fmtUSD(calc.youTotal), color: CHART_PRIMARY },
                      { label: 'Employer Match', value: calc.matchTotal, formatted: fmtUSD(calc.matchTotal), color: CHART_MUTED },
                      { label: 'Investment Growth', value: calc.growth, formatted: fmtUSD(calc.growth), color: CHART_SIGNAL },
                    ]}
                  />
                ) : (
                  <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter valid inputs to plot where your retirement balance comes from.</p>
                )}
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — bars split the ending balance into your contributions, employer match, and investment growth.
              </p>
            </div>
          </div>

          {/* Yearly projection table — first 3 + last 2 rows */}
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Year-by-Year Projection</ChartLabel>
            {calc ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-left">Year</TableHead>
                    <TableHead className="text-right">Salary</TableHead>
                    <TableHead className="text-right">Your Contribution</TableHead>
                    <TableHead className="text-right">Employer Match</TableHead>
                    <TableHead className="text-right">Year-End Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tableRows.map((r, i) =>
                    r.gap ? (
                      <TableRow key={`gap-${i}`} className="hover:bg-transparent">
                        <TableCell colSpan={5} className="py-1 text-center font-mono text-[10px] text-muted-foreground/60">···</TableCell>
                      </TableRow>
                    ) : (
                      <TableRow key={r.year}>
                        <TableCell className="font-mono text-xs font-semibold">{r.year}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtUSD(r.salary)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtUSD(r.you)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtUSD(r.match)}</TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">{fmtUSD(r.balance)}</TableCell>
                      </TableRow>
                    ),
                  )}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-muted-foreground">Yearly rows appear once the inputs are valid.</p>
            )}
          </div>
        </div>
      }
    />
  );
}
