'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Table2, CalendarDays, Receipt, Percent } from '@/components/shared/sprite-icons';
import { rmd, RMD_UNIFORM_LIFETIME_TABLE } from '@/lib/finance-math';

/**
 * RMD Calculator — IRS Uniform Lifetime Table (Pub 590-B).
 *
 *   RMD = balance (as of Dec 31 prior year) ÷ divisor(age on Dec 31)
 *   e.g. $500,000 at 75 → 500,000 / 24.6 = $20,325.20 annual.
 *
 * Age input clamped to 72-95; table lists divisors + RMD for ages 72-90.
 * 100% browser-based, no network.
 */

function fmtUSD(n: number, decimals = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  }).format(n);
}

function fmtPct(n: number, decimals = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(decimals)}%`;
}

interface Props { faqs: { q: string; a: string }[] }

export default function RmdCalculatorClient({ faqs }: Props) {
  const [balance, setBalance] = useState(500000);
  const [age, setAge] = useState(75);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const ageClamped = Math.min(95, Math.max(72, Math.floor(age)));

  const calc = useMemo(() => {
    if (!(balance > 0)) return null;
    const res = rmd(balance, ageClamped);
    if (!res) return null;
    return { divisor: res.divisor, annual: res.rmd, monthly: res.rmd / 12, pct: (res.rmd / balance) * 100, remaining: balance - res.rmd };
  }, [balance, ageClamped]);

  // Uniform Lifetime Table rows for ages 72-90 at the entered balance.
  const tableRows = useMemo(() => {
    const bal = Math.max(0, balance);
    const rows: { age: number; divisor: number; rmdVal: number | null }[] = [];
    for (let a = 72; a <= 90; a++) {
      const d = RMD_UNIFORM_LIFETIME_TABLE[a];
      rows.push({ age: a, divisor: d, rmdVal: d && bal > 0 ? bal / d : null });
    }
    return rows;
  }, [balance]);

  const chartRows = useMemo(() => {
    const bal = Math.max(0, balance);
    return [72, 75, 80, 85, 90].map((a) => {
      const d = RMD_UNIFORM_LIFETIME_TABLE[a];
      const val = d && bal > 0 ? bal / d : 0;
      return { age: a, divisor: d, value: val, formatted: fmtUSD(val) };
    });
  }, [balance]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="RMD Calculator"
      seoTitle="RMD Calculator"
      seoDescription="Compute required minimum distributions from the IRS Uniform Lifetime Table — divisor, annual and monthly RMD by age."
      icon={Table2}
      statusNote="100% on-device"
      tagline="Divisor, annual, and monthly required minimum distributions from the IRS Uniform Lifetime Table, ages 72-95."
      features={[
        { icon: Table2, title: 'Full Uniform Lifetime Table', desc: 'Every IRS divisor from age 72 to 90 applied to your balance, with your current age highlighted — see the required percentage climb each year.' },
        { icon: Receipt, title: 'Annual + Monthly Split', desc: 'A $500,000 IRA at 75 requires $20,325.20 for the year — or $1,693.77 per month if you spread it evenly across 12 payments.' },
        { icon: Percent, title: 'Percent-of-Balance View', desc: 'The RMD is always balance ÷ divisor, so the withdrawal rate rises mechanically: 3.65% at 72, 4.07% at 75, 8.20% at 90.' },
        { icon: CalendarDays, title: 'December 31 Deadline Math', desc: 'Built around the rule that matters: your Dec 31 balance, your Dec 31 age, and a withdrawal due before year-end (first RMD may slip to April 1).' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Table2, title: '1. Enter Balance + Age', desc: 'Use your December 31 statement balance and your age on December 31 of the distribution year — the tool accepts ages 72-95.' },
        { icon: Receipt, title: '2. Read Your RMD', desc: 'The divisor, annual RMD, monthly equivalent, and percent-of-balance appear instantly for your highlighted age.' },
        { icon: CalendarDays, title: '3. Schedule the Withdrawal', desc: 'Scan the 72-90 table to plan ahead, then take the amount before December 31 — or April 1 for a first RMD, knowing two fall due that year.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="rc-balance" className={labelCls}>Account Balance (Dec 31, Prior Year, $)</label>
                    <NumberInput id="rc-balance" type="number" inputMode="numeric" min={0} className="h-11 text-sm" value={balance || ''} onChange={(e) => setBalance(parseNum(e.target.value))} placeholder="500000" />
                  </div>
                  <div>
                    <label htmlFor="rc-age" className={labelCls}>Age on Dec 31 This Year (72-95)</label>
                    <NumberInput id="rc-age" type="number" inputMode="numeric" min={72} max={95} className="h-11 text-sm" value={age || ''} onChange={(e) => setAge(parseNum(e.target.value))} placeholder="75" />
                  </div>
                </div>

                {calc ? (
                  <>
                    {/* Primary result */}
                    <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Annual RMD at Age {ageClamped}</div>
                      <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none tabular-nums">{fmtUSD(calc.annual)}</div>
                      <div className="text-[11px] text-muted-foreground mt-2">
                        balance ÷ {calc.divisor} · {fmtPct(calc.pct)} of the account
                      </div>
                    </div>

                    {/* Stat cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">IRS Divisor</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.divisor}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Monthly Equivalent</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.monthly)}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">% of Balance</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtPct(calc.pct)}</div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Remaining After RMD</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.remaining)}</div>
                      </div>
                    </div>

                    {/* Summary note */}
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      RMD = <span className="font-bold text-foreground">{fmtUSD(balance)}</span> ÷{' '}
                      <span className="font-bold text-foreground">{calc.divisor}</span> ={' '}
                      <span className="font-bold text-signal">{fmtUSD(calc.annual)}</span> — take it by{' '}
                      <span className="font-bold text-foreground">December 31</span>, or as late as April 1 next year if this is your
                      very first RMD (which means two in one year).
                    </p>
                  </>
                ) : (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                    <p className="text-sm font-semibold text-red-500">Enter a positive account balance to compute a distribution.</p>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT — RMD by age bars */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                {balance > 0 ? (
                  <CompareBars
                    ariaLabel={`Required minimum distribution at ages 72, 75, 80, 85, and 90: ${chartRows.map((r) => `age ${r.age} ${r.formatted}`).join(', ')}`}
                    rows={chartRows.map((r) => ({
                      label: `Age ${r.age}`,
                      value: r.value,
                      formatted: r.formatted,
                      color: r.age === ageClamped ? CHART_SIGNAL : CHART_PRIMARY,
                    }))}
                  />
                ) : (
                  <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter a balance to plot how the RMD climbs with age.</p>
                )}
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — bars show the required withdrawal at ages 72, 75, 80, 85, and 90; your age is highlighted.
              </p>
            </div>
          </div>

          {/* Uniform Lifetime Table — ages 72-90 */}
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Uniform Lifetime Table — Ages 72-90</ChartLabel>
            {balance > 0 ? (
              <div className="max-h-96 overflow-y-auto [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-1.5">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-card">
                    <TableRow>
                      <TableHead className="text-left">Age</TableHead>
                      <TableHead className="text-right">Divisor</TableHead>
                      <TableHead className="text-right">Annual RMD</TableHead>
                      <TableHead className="text-right">% of Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tableRows.map((r) => (
                      <TableRow key={r.age} className={r.age === ageClamped ? 'bg-primary/10' : undefined}>
                        <TableCell className={`font-mono text-xs font-semibold ${r.age === ageClamped ? 'text-signal' : ''}`}>{r.age}</TableCell>
                        <TableCell className="text-right tabular-nums">{r.divisor}</TableCell>
                        <TableCell className="text-right tabular-nums">{r.rmdVal === null ? '—' : fmtUSD(r.rmdVal)}</TableCell>
                        <TableCell className="text-right tabular-nums">{r.rmdVal === null ? '—' : fmtPct((r.rmdVal / Math.max(0, balance)) * 100)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Enter a positive balance to populate the table with your amounts.</p>
            )}
          </div>
        </div>
      }
    />
  );
}
