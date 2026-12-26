'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { depreciation } from '@/lib/finance-math';
import { Factory, TrendingDown, Receipt, CalendarDays } from '@/components/shared/sprite-icons';

/**
 * Depreciation Calculator — year-by-year schedule via finance-math.depreciation().
 *   Straight line      : dep = (cost − salvage) / life
 *   Declining balance  : dep = book × (factor / life), clamped to salvage
 *   Sum-of-years-digits: dep = (cost − salvage) × (life − y + 1) / [life(life+1)/2]
 */

type Method = 'straight-line' | 'declining-balance' | 'sum-of-years-digits';

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

interface Props { faqs: { q: string; a: string }[] }

export default function DepreciationCalculatorClient({ faqs }: Props) {
  const [cost, setCost] = useState<number>(50000);
  const [salvage, setSalvage] = useState<number>(5000);
  const [life, setLife] = useState<number>(5);
  const [method, setMethod] = useState<Method>('straight-line');
  const [factor, setFactor] = useState<number>(2);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const c = Math.max(0, cost);
    const s = Math.max(0, salvage);
    const n = Math.floor(Math.max(1, Math.min(40, life || 1)));
    if (!isFinite(c) || !isFinite(s) || c <= 0 || s >= c) {
      return { rows: [], valid: false, life: n };
    }
    const rows = depreciation(c, s, n, method, factor);
    return { rows, valid: true, life: n };
  }, [cost, salvage, life, method, factor]);

  const last = calc.rows.length ? calc.rows[calc.rows.length - 1] : null;
  const year1 = calc.rows.length ? calc.rows[0].depreciation : NaN;
  const totalDep = last ? last.accumulated : 0;
  const finalBook = last ? last.bookValue : (calc.valid ? Math.max(0, cost) : NaN);
  const landsOnSalvage = calc.valid && Math.abs(finalBook - salvage) < 0.005;

  const methodLabel: Record<Method, string> = {
    'straight-line': 'Straight line',
    'declining-balance': 'Declining balance',
    'sum-of-years-digits': 'Sum-of-years-digits',
  };

  const note = !calc.valid ? null : (() => {
    const depreciable = Math.max(0, cost - salvage);
    if (method === 'straight-line') {
      return `Straight line spreads ${fmtUSD(depreciable)} of depreciable cost evenly over ${calc.life} year${calc.life > 1 ? 's' : ''} — ${fmtUSD(depreciable / calc.life)} per year, landing exactly on the ${fmtUSD(salvage)} salvage value.`;
    }
    if (method === 'declining-balance') {
      return `Declining balance takes ${factor} ÷ ${calc.life} = ${parseFloat(((factor / calc.life) * 100).toFixed(1))}% of the remaining book value each year — ${fmtUSD(cost * (factor / calc.life))} in year 1, shrinking toward the ${fmtUSD(salvage)} salvage floor. If a year's charge would push the book value below the floor it is clamped to land exactly on it; schedules whose curve stays above the floor end just above it.`;
    }
    return `Sum-of-years-digits weights early years heaviest: year 1 takes ${calc.life}/${(calc.life * (calc.life + 1)) / 2} of the ${fmtUSD(depreciable)} depreciable cost (${fmtUSD((depreciable * calc.life) / ((calc.life * (calc.life + 1)) / 2))}), stepping down each year.`;
  })();

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Depreciation Calculator"
      seoTitle="Depreciation Calculator"
      seoDescription="Year-by-year depreciation schedules with straight line, declining balance, and sum-of-years-digits methods."
      icon={Factory}
      statusNote="100% on-device"
      tagline="Straight line, declining balance, and SYD schedules — year by year."
      features={[
        { icon: Factory, title: 'Three Accounting Methods', desc: 'Straight line, declining balance (1.5× or double), and sum-of-years-digits — switch methods and the whole schedule rebuilds instantly from the same asset basics.' },
        { icon: TrendingDown, title: 'Front-Loaded Expense', desc: 'Declining balance takes 40% of a $50,000 asset in year 1 versus $9,000 under straight line — see exactly how each method shifts expense between years.' },
        { icon: Receipt, title: 'Full Year-by-Year Table', desc: "Every year's charge, accumulated depreciation, and remaining book value in one scrollable table you can read straight into your ledger." },
        { icon: CalendarDays, title: 'Salvage-Aware Clamping', desc: 'Charges are clamped so the book value never drops below your salvage value — when a schedule’s curve would cross the floor, the final charge is trimmed to land exactly on it. No negative depreciation, no overshoot.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Factory, title: '1. Enter Asset Basics', desc: 'Type the asset cost, what it will be worth at the end (salvage), and how many years you will use it.' },
        { icon: CalendarDays, title: '2. Choose a Method', desc: 'Pick straight line, declining balance (with a 1.5× or 2× factor), or sum-of-years-digits.' },
        { icon: TrendingDown, title: '3. Read the Schedule', desc: 'The table and chart update instantly — use the yearly charges for budgets, board packs, or bookkeeping entries.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + schedule */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Cost */}
              <div>
                <label htmlFor="dep-cost" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Asset Cost ($)</label>
                <NumberInput
                  id="dep-cost" type="number" inputMode="decimal" step="100" min={0}
                  value={cost || ''}
                  onChange={(e) => setCost(parseNum(e.target.value))}
                  className="h-11 text-sm"
                  placeholder="50000"
                />
              </div>

              {/* Salvage + Life */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dep-salvage" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Salvage Value ($)</label>
                  <NumberInput
                    id="dep-salvage" type="number" inputMode="decimal" step="100" min={0}
                    value={salvage || ''}
                    onChange={(e) => setSalvage(parseNum(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="5000"
                  />
                </div>
                <div>
                  <label htmlFor="dep-life" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Useful Life (years)</label>
                  <NumberInput
                    id="dep-life" type="number" inputMode="numeric" step="1" min={1} max={40}
                    value={life || ''}
                    onChange={(e) => setLife(Math.max(1, Math.min(40, Math.floor(parseNum(e.target.value) || 1))))}
                    className="h-11 text-sm"
                    placeholder="5"
                  />
                </div>
              </div>

              {/* Method */}
              <div>
                <label htmlFor="dep-method" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Method</label>
                <Select value={method} onValueChange={(v) => setMethod(v as Method)}>
                  <SelectTrigger id="dep-method" className="h-11 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="straight-line">Straight Line</SelectItem>
                    <SelectItem value="declining-balance">Declining Balance</SelectItem>
                    <SelectItem value="sum-of-years-digits">Sum-of-Years-Digits</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Declining factor (only when declining balance) */}
              {method === 'declining-balance' && (
                <div>
                  <label htmlFor="dep-factor" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Declining Factor</label>
                  <Select value={String(factor)} onValueChange={(v) => setFactor(parseFloat(v))}>
                    <SelectTrigger id="dep-factor" className="h-11 w-full text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1.5">1.5× — 150% declining</SelectItem>
                      <SelectItem value="2">2× — double declining</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {!calc.valid ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[13px] font-semibold text-red-500">Salvage value must be lower than asset cost for depreciation to occur.</p>
                  <p className="mt-1 text-[12px] text-red-500/80">Enter a positive cost and a salvage value below it, then the schedule rebuilds automatically.</p>
                </div>
              ) : (
                <>
                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Year 1 Depreciation</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(year1)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{methodLabel[method]}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Depreciation</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(totalDep)}</div>
                      <div className="text-[9px] text-muted-foreground/70">over {calc.life} yr{calc.life > 1 ? 's' : ''}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Final Book Value</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(finalBook)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{landsOnSalvage ? 'ends at salvage' : 'salvage floor: ' + fmtUSD(Math.max(0, salvage))}</div>
                    </div>
                  </div>

                  {/* Schedule table */}
                  <div className="max-h-72 overflow-y-auto rounded-lg border border-border/60">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-[10px] uppercase tracking-wider">Year</TableHead>
                          <TableHead className="text-right text-[10px] uppercase tracking-wider">Depreciation</TableHead>
                          <TableHead className="text-right text-[10px] uppercase tracking-wider">Accumulated</TableHead>
                          <TableHead className="text-right text-[10px] uppercase tracking-wider">Book Value</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {calc.rows.map((r, i) => (
                          <TableRow key={r.year}>
                            <TableCell className="font-mono text-xs font-bold">{r.year}</TableCell>
                            <TableCell className="text-right font-mono text-xs tabular-nums">{fmtUSD(r.depreciation)}</TableCell>
                            <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">{fmtUSD(r.accumulated)}</TableCell>
                            <TableCell className={`text-right font-mono text-xs tabular-nums font-bold ${i === calc.rows.length - 1 ? 'text-signal' : ''}`}>{fmtUSD(r.bookValue)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}

              {/* Summary note */}
              {note && (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  <span className="font-bold text-foreground">{methodLabel[method]}</span> — {note}
                </p>
              )}
            </div>
          </div>

          {/* RIGHT — book value per year */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Book Value per Year</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc.rows.length ? (
                <CompareBars
                  ariaLabel={`Bar chart comparing end-of-year book value under ${methodLabel[method]} depreciation`}
                  rows={calc.rows.map((r, i) => ({
                    label: `Year ${r.year}`,
                    value: r.bookValue,
                    formatted: fmtUSD(r.bookValue),
                    color: i === calc.rows.length - 1 ? CHART_SIGNAL : CHART_INK,
                  }))}
                />
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Factory className="mx-auto h-8 w-8 text-muted-foreground/50" />
                  <p className="mt-2 text-[12px] text-muted-foreground">Enter a valid cost and salvage value to see the book value fall year by year.</p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — each bar is the asset&apos;s remaining book value at the end of that year, falling to salvage.
            </p>
          </div>
        </div>
      }
    />
  );
}
