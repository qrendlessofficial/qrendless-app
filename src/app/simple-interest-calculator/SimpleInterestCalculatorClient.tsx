'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { fmtMoney } from '@/lib/finance-math';
import { DollarSign, Receipt, CalendarDays, Percent } from '@/components/shared/sprite-icons';

/**
 * Simple Interest Calculator — flat, non-reinvested interest.
 *
 * I        = P × r/100 × t        (t in years; months add t/12)
 * Total    = P + I
 * Per-year = P × r/100            (identical every year — linear growth)
 * Per-day  = P × r/100 / 365
 *
 * 100% browser-based — no server, no storage.
 */

interface Props { faqs: { q: string; a: string }[] }

const MAX_TABLE_YEARS = 60; // safety cap so a typo can't build a giant DOM

export default function SimpleInterestCalculatorClient({ faqs }: Props) {
  const [principal, setPrincipal] = useState<number>(10000);
  const [rate, setRate] = useState<number>(5);
  const [years, setYears] = useState<number>(5);
  const [months, setMonths] = useState<number>(0);

  const parse = (s: string): number => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const result = useMemo(() => {
    const P = principal;
    const r = rate / 100;
    const wholeYears = Math.max(0, Math.floor(years));
    const extraMonths = Math.max(0, Math.min(11, Math.floor(months)));
    const t = wholeYears + extraMonths / 12;
    if (!(P > 0) || r < 0 || t <= 0 || !isFinite(P) || !isFinite(t) || wholeYears > MAX_TABLE_YEARS) return null;

    const perYear = P * r;          // interest earned in each full year
    const interest = P * r * t;     // I = P·r·t
    const total = P + interest;
    const daily = (P * r) / 365;

    // Year-by-year schedule: each full year accrues exactly `perYear`.
    const table: { label: string; yearInterest: number; cumInterest: number; balance: number }[] = [];
    for (let y = 1; y <= wholeYears; y++) {
      table.push({ label: `Year ${y}`, yearInterest: perYear, cumInterest: perYear * y, balance: P + perYear * y });
    }
    if (extraMonths > 0) {
      const frac = extraMonths / 12;
      const partialI = P * r * frac;
      table.push({
        label: `+ ${extraMonths} mo`,
        yearInterest: partialI,
        cumInterest: interest,
        balance: total,
      });
    }

    // Flat bars: interest earned in each period (identical for full years).
    const chartCap = 12;
    const chartRows = table.slice(0, Math.min(table.length, chartCap)).map((row, i) => ({
      label: i === 0 ? 'Year 1' : row.label,
      value: row.yearInterest,
      formatted: fmtMoney(row.yearInterest),
    }));

    return { P, t, interest, total, perYear, daily, table, chartRows, wholeYears, extraMonths, truncated: table.length > chartCap };
  }, [principal, rate, years, months]);

  const inputCls = 'h-11 text-sm';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Simple Interest Calculator"
      seoTitle="Simple Interest Calculator"
      seoDescription="Compute I = P×r×t with a year-by-year accrual table, total to repay, and a flat daily interest rate — the linear, non-reinvested kind."
      icon={DollarSign}
      statusNote="100% on-device"
      tagline="Flat interest that never compounds — principal, rate, term, and the same payment every year."
      features={[
        { icon: DollarSign, title: 'Exact I = P×r×t', desc: 'The textbook linear formula, no shortcuts: $10,000 at 5% for 5 years earns exactly $2,500, and the tool shows the final balance of $12,500 next to it.' },
        { icon: CalendarDays, title: 'Years Plus Months', desc: 'Add optional months (0-11) for terms like a 30-month auto contract — 2 years 6 months becomes t = 2.5, so partial periods price correctly.' },
        { icon: Receipt, title: 'Year-by-Year Schedule', desc: 'A table of every year with that year\u2019s interest, cumulative interest, and running balance — identical rows by design, proving the accrual is linear.' },
        { icon: Percent, title: 'Daily Interest Rate', desc: 'See the P×r/100÷365 per-day accrual lenders quote for payoff statements and partial-month interest — $1.37/day on the default inputs.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: DollarSign, title: '1. Enter the Principal', desc: 'Type the amount borrowed or lent — for example $10,000 for a personal loan.' },
        { icon: Percent, title: '2. Set the Annual Rate', desc: 'Enter the nominal yearly percentage, e.g. 5. This is the same rate applied to every single year.' },
        { icon: CalendarDays, title: '3. Add Term and Read the Table', desc: 'Set years and optional months. The schedule, total interest, final balance, and daily rate all update instantly.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label htmlFor="sic-principal" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Principal ($)</label>
                  <NumberInput id="sic-principal" type="number" inputMode="decimal" min={0} step="100" value={principal || ''} onChange={(e) => setPrincipal(parse(e.target.value))} className={inputCls} placeholder="10000" />
                </div>
                <div>
                  <label htmlFor="sic-rate" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Annual Rate (%)</label>
                  <NumberInput id="sic-rate" type="number" inputMode="decimal" min={0} step="0.25" value={rate || ''} onChange={(e) => setRate(parse(e.target.value))} className={inputCls} placeholder="5" />
                </div>
                <div>
                  <label htmlFor="sic-years" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Years</label>
                  <NumberInput id="sic-years" type="number" inputMode="numeric" min={0} step="1" value={years || ''} onChange={(e) => setYears(parse(e.target.value))} className={inputCls} placeholder="5" />
                </div>
                <div>
                  <label htmlFor="sic-months" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Extra Months (0-11)</label>
                  <NumberInput id="sic-months" type="number" inputMode="numeric" min={0} max={11} step="1" value={months || ''} onChange={(e) => setMonths(parse(e.target.value))} className={inputCls} placeholder="0" />
                </div>
              </div>

              {/* Invalid state */}
              {!result && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Enter a positive principal and a term of at least one month.</p>
                </div>
              )}

              {/* Results */}
              {result && (
                <>
                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Interest</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtMoney(result.interest)}</div>
                      <div className="text-[9px] text-muted-foreground/70">I = P·r·t</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Final Balance</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.total)}</div>
                      <div className="text-[9px] text-muted-foreground/70">principal + interest</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Interest / Year</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.perYear)}</div>
                      <div className="text-[9px] text-muted-foreground/70">every year, identical</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Interest / Day</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtMoney(result.daily)}</div>
                      <div className="text-[9px] text-muted-foreground/70">÷365 accrual</div>
                    </div>
                  </div>

                  {/* Year-by-year table */}
                  <div className="max-h-96 overflow-y-auto custom-scrollbar rounded-lg border border-border/60">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Period</TableHead>
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground text-right">Interest This Year</TableHead>
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground text-right">Cumulative Interest</TableHead>
                          <TableHead className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground text-right">Balance</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {result.table.map((row) => (
                          <TableRow key={row.label}>
                            <TableCell className="py-2 text-xs font-semibold text-foreground">{row.label}</TableCell>
                            <TableCell className="py-2 text-xs tabular-nums text-right text-muted-foreground">{fmtMoney(row.yearInterest)}</TableCell>
                            <TableCell className="py-2 text-xs tabular-nums text-right text-muted-foreground">{fmtMoney(row.cumInterest)}</TableCell>
                            <TableCell className="py-2 text-xs font-bold tabular-nums text-right text-foreground">{fmtMoney(row.balance)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    <span className="font-bold text-foreground">{fmtMoney(result.P)}</span> at{' '}
                    <span className="font-bold text-foreground">{rate}%</span> for{' '}
                    <span className="font-bold text-foreground">{result.wholeYears} yr{result.extraMonths ? ` + ${result.extraMonths} mo` : ''}</span> earns{' '}
                    <span className="font-bold text-signal">{fmtMoney(result.interest)}</span> — repay{' '}
                    <span className="font-bold text-foreground">{fmtMoney(result.total)}</span> in total, accruing{' '}
                    <span className="font-bold text-foreground">{fmtMoney(result.daily)}</span> per day.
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
                  ariaLabel={`Interest earned per period: every year earns ${result.perYear.toFixed(2)} dollars, shown as flat equal bars`}
                  rows={result.chartRows.map((r, i) => ({ ...r, color: i % 2 === 0 ? CHART_SIGNAL : CHART_PRIMARY }))}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter a principal, rate, and term to see the flat per-year interest bars.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              {result?.truncated
                ? `Showing the first 12 periods — the bars stay perfectly flat because simple interest never grows.`
                : `Updates live as you edit — the bars are perfectly flat because simple interest pays the same amount every year.`}
            </p>
          </div>
        </div>
      }
    />
  );
}
