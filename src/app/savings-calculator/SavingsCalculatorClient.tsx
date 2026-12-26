'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { fmtMoney, futureValueAnnuity } from '@/lib/finance-math';
import { PiggyBank, TrendingUp, CalendarDays, Coins } from '@/components/shared/sprite-icons';

/**
 * Savings Calculator — balance with recurring monthly deposits.
 *
 * FV = initial·(1+i)^n + contribution·((1+i)^n − 1)/i      (end of month)
 *     beginning-of-month deposits multiply the annuity part by (1+i)
 * i = (1+APY)^(1/12) − 1 per month (exact conversion of the advertised APY;
 *     APY/12 would be the APR convention and overstates growth), n = years × 12 months.
 *
 * Yearly rows come from a month-by-month walk so contributions, interest,
 * and balance always tie out to the closed-form FV. 100% browser-based.
 */

interface Props { faqs: { q: string; a: string }[] }

const MILESTONES = [2, 5, 8, 10];

export default function SavingsCalculatorClient({ faqs }: Props) {
  const [startBalance, setStartBalance] = useState<number>(5000);
  const [monthly, setMonthly] = useState<number>(250);
  const [timing, setTiming] = useState<string>('end');
  const [apy, setApy] = useState<number>(4.0);
  const [years, setYears] = useState<number>(10);

  const parse = (s: string): number => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const result = useMemo(() => {
    const initial = startBalance;
    const c = monthly;
    const yrs = Math.floor(years);
    const rate = apy;
    if (initial < 0 || c < 0 || rate < 0 || yrs <= 0 || yrs > 80 || !isFinite(initial + c + rate + yrs)) return null;

    // Exact monthly rate for the advertised APY. APY already includes
    // compounding, so dividing it by 12 (the APR convention) would deliver
    // (1+APY/12)^12−1 — more than the advertised yield (audit 2-c fix).
    const i = Math.pow(1 + rate / 100, 1 / 12) - 1;

    // Closed-form FV via shared finance-math (annuity part + grown initial).
    // finance-math expects a nominal APR, so pass the equivalent nominal rate.
    const equivAprPct = i * 12 * 100;
    const annuityPart = futureValueAnnuity(c, equivAprPct, yrs, 12, 0);
    const grownInitial = futureValueAnnuity(0, equivAprPct, yrs, 12, initial);
    const fv = timing === 'beginning' ? grownInitial + annuityPart * (1 + i) : grownInitial + annuityPart;

    const totalContributions = initial + c * 12 * yrs;
    const interestEarned = fv - totalContributions;

    // Month-by-month walk — must tie out to the closed form above.
    let bal = initial;
    const yearly: { year: number; contribs: number; interest: number; balance: number }[] = [];
    for (let y = 1; y <= yrs; y++) {
      for (let m = 0; m < 12; m++) {
        bal = timing === 'beginning' ? (bal + c) * (1 + i) : bal * (1 + i) + c;
      }
      const contribs = initial + c * 12 * y;
      yearly.push({ year: y, contribs, interest: bal - contribs, balance: bal });
    }

    // Chart milestones — years 2/5/8/10 that exist within the term.
    const marks = MILESTONES.filter((m) => m <= yrs);
    const chartRows = (marks.length ? marks : [yrs]).map((m, idx) => ({
      label: `Year ${m}`,
      value: yearly[m - 1].balance,
      formatted: fmtMoney(yearly[m - 1].balance),
      color: idx % 2 === 0 ? CHART_SIGNAL : CHART_PRIMARY,
    }));

    return { initial, c, yrs, fv, totalContributions, interestEarned, yearly, chartRows, timing, lastYearInterest: yearly[yearly.length - 1].interest };
  }, [startBalance, monthly, timing, apy, years]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Savings Calculator"
      seoTitle="Savings Calculator"
      seoDescription="Project a savings balance from a starting amount plus monthly contributions — future value, total deposited, interest earned, and a year-by-year table."
      icon={PiggyBank}
      statusNote="100% on-device"
      tagline="What your balance becomes with a starting deposit and monthly contributions at a given APY."
      features={[
        { icon: PiggyBank, title: 'Deposits Plus Growth', desc: 'Combines a starting balance with recurring monthly contributions — $5,000 plus $250/month at 4% APY reaches $44,075.20 in 10 years, and every figure on screen ties to that math.' },
        { icon: TrendingUp, title: 'APY, Not Guesswork', desc: 'Converts the advertised APY to the exact monthly rate (1+APY)^(1/12) − 1, so a bank-advertised 4.0% APY is modeled exactly — no APR-to-APY conversion errors.' },
        { icon: CalendarDays, title: 'Timing Switch', desc: 'Flip between end-of-month and beginning-of-month deposits. Contributing at the start of each month compounds one extra month on every payment — worth real dollars over a decade.' },
        { icon: Coins, title: 'Year-by-Year Ledger', desc: 'A scrolling table shows cumulative contributions, interest, and balance for every year, so you can see exactly when compounding starts outpacing your deposits.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: PiggyBank, title: '1. Set Your Starting Point', desc: 'Enter the balance you have today and the amount you can add each month — both can be zero to model a pure deposit plan.' },
        { icon: Coins, title: '2. Choose Timing and APY', desc: 'Pick whether deposits land at the start or end of each month, then enter the APY your bank or fund advertises.' },
        { icon: TrendingUp, title: '3. Scan the Projection', desc: 'Future value, interest earned, and the yearly ledger update instantly; the bar chart snapshots your balance at years 2, 5, 8, and 10.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="sc-start" className={labelCls}>Starting Balance ($)</label>
                  <NumberInput id="sc-start" type="number" inputMode="decimal" min={0} step="500" value={startBalance || ''} onChange={(e) => setStartBalance(parse(e.target.value))} className={inputCls} placeholder="5000" />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="sc-monthly" className={labelCls}>Monthly Contribution ($)</label>
                  <NumberInput id="sc-monthly" type="number" inputMode="decimal" min={0} step="25" value={monthly || ''} onChange={(e) => setMonthly(parse(e.target.value))} className={inputCls} placeholder="250" />
                </div>
                <div>
                  <label htmlFor="sc-apy" className={labelCls}>APY (%/yr)</label>
                  <NumberInput id="sc-apy" type="number" inputMode="decimal" min={0} step="0.1" value={apy || ''} onChange={(e) => setApy(parse(e.target.value))} className={inputCls} placeholder="4.0" />
                </div>
                <div>
                  <label htmlFor="sc-years" className={labelCls}>Years</label>
                  <NumberInput id="sc-years" type="number" inputMode="numeric" min={1} step="1" value={years || ''} onChange={(e) => setYears(parse(e.target.value))} className={inputCls} placeholder="10" />
                </div>
              </div>

              <div>
                <label htmlFor="sc-timing" className={labelCls}>Contribution Timing</label>
                <Select value={timing} onValueChange={setTiming}>
                  <SelectTrigger id="sc-timing" aria-label="Contribution timing" className="w-full h-11 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="end">End of month (ordinary annuity)</SelectItem>
                    <SelectItem value="beginning">Beginning of month (annuity due)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Invalid state */}
              {!result && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Enter a term of 1 to 80 years; balances and APY cannot be negative.</p>
                </div>
              )}

              {/* Results */}
              {result && (
                <>
                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Future Value</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtMoney(result.fv)}</div>
                      <div className="text-[9px] text-muted-foreground/70">after {result.yrs} yr</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Interest Earned</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.interestEarned)}</div>
                      <div className="text-[9px] text-muted-foreground/70">free money from APY</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Contributions</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.totalContributions)}</div>
                      <div className="text-[9px] text-muted-foreground/70">start + {result.yrs * 12} deposits</div>
                    </div>
                  </div>

                  {/* Yearly table */}
                  <div className="max-h-96 overflow-y-auto custom-scrollbar rounded-lg border border-border/60">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Year</TableHead>
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground text-right">Contributions</TableHead>
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground text-right">Interest</TableHead>
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground text-right">Balance</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {result.yearly.map((row) => (
                          <TableRow key={row.year}>
                            <TableCell className="py-2 text-xs font-semibold text-foreground">{row.year}</TableCell>
                            <TableCell className="py-2 text-xs tabular-nums text-right text-muted-foreground">{fmtMoney(row.contribs)}</TableCell>
                            <TableCell className="py-2 text-xs tabular-nums text-right text-muted-foreground">{fmtMoney(row.interest)}</TableCell>
                            <TableCell className="py-2 text-xs font-bold tabular-nums text-right text-foreground">{fmtMoney(row.balance)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Depositing <span className="font-bold text-foreground">{fmtMoney(result.totalContributions)}</span> of your own money grows to{' '}
                    <span className="font-bold text-signal">{fmtMoney(result.fv)}</span> — the final year alone earns{' '}
                    <span className="font-bold text-foreground">{fmtMoney(result.lastYearInterest)}</span> in interest because the whole balance is compounding.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {result ? (
                <CompareBars
                  ariaLabel={`Balance at milestone years: ${result.chartRows.map((r) => `${r.label} ${r.formatted}`).join(', ')}`}
                  rows={result.chartRows}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter a savings plan to see the balance at years 2, 5, 8, and 10.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars snapshot the projected balance at milestone years so the curve of compounding is visible.
            </p>
          </div>
        </div>
      }
    />
  );
}
