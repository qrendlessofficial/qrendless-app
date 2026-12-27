'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, DonutChart, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Scale, DollarSign, Percent, Receipt } from '@/components/shared/sprite-icons';

/**
 * Margin Calculator — gross profit, margin, and markup from any two inputs.
 *   Cost + Revenue   : profit = revenue − cost; margin = profit/revenue; markup = profit/cost
 *   Cost + Margin    : revenue = cost / (1 − m); profit = revenue − cost
 *   Revenue + Margin : cost = revenue × (1 − m); profit = revenue × m
 * where m = margin% / 100.
 */

type Mode = 'cost-revenue' | 'cost-margin' | 'revenue-margin';

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtPct(n: number, digits = 1): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${parseFloat(n.toFixed(digits))}%`;
}

interface Props { faqs: { q: string; a: string }[] }

export default function MarginCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<Mode>('cost-revenue');
  const [cost, setCost] = useState<number>(60);
  const [revenue, setRevenue] = useState<number>(100);
  const [marginPct, setMarginPct] = useState<number>(40);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const m = marginPct / 100;
    if (!isFinite(cost) || !isFinite(revenue) || !isFinite(marginPct) || marginPct < 0) {
      return { revenue: NaN, cost: NaN, profit: NaN, margin: NaN, markup: NaN, ok: false, err: '' as string };
    }
    if (mode === 'cost-revenue') {
      if (revenue <= 0) return { revenue: NaN, cost: NaN, profit: NaN, margin: NaN, markup: NaN, ok: false, err: 'Revenue must be greater than zero.' };
      const profit = revenue - cost;
      const margin = (profit / revenue) * 100;
      const markup = cost > 0 ? (profit / cost) * 100 : NaN;
      return { revenue, cost, profit, margin, markup, ok: true, err: '' };
    }
    if (mode === 'cost-margin') {
      if (cost <= 0) return { revenue: NaN, cost: NaN, profit: NaN, margin: NaN, markup: NaN, ok: false, err: 'Cost must be greater than zero.' };
      if (m >= 1) return { revenue: NaN, cost: NaN, profit: NaN, margin: NaN, markup: NaN, ok: false, err: 'A 100% margin would mean giving the product away free — enter a margin below 100%.' };
      const rev = cost / (1 - m);
      const profit = rev - cost;
      return { revenue: rev, cost, profit, margin: marginPct, markup: m / (1 - m) * 100, ok: true, err: '' };
    }
    // revenue-margin
    if (revenue <= 0) return { revenue: NaN, cost: NaN, profit: NaN, margin: NaN, markup: NaN, ok: false, err: 'Revenue must be greater than zero.' };
    if (m >= 1) return { revenue: NaN, cost: NaN, profit: NaN, margin: NaN, markup: NaN, ok: false, err: 'A 100% margin would mean giving the product away free — enter a margin below 100%.' };
    const c = revenue * (1 - m);
    const profit = revenue * m;
    const markup = c > 0 ? (profit / c) * 100 : NaN;
    return { revenue, cost: c, profit, margin: marginPct, markup, ok: true, err: '' };
  }, [mode, cost, revenue, marginPct]);

  const showCost = mode !== 'revenue-margin';
  const showRevenue = mode !== 'cost-margin';
  const showMargin = mode !== 'cost-revenue';

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Margin Calculator"
      seoTitle="Margin Calculator"
      seoDescription="Gross profit, margin, and markup from cost + revenue, cost + margin, or revenue + margin — live."
      icon={Scale}
      statusNote="100% on-device"
      tagline="Gross profit, margin, and markup from any two of cost, revenue, or margin."
      features={[
        { icon: Scale, title: 'Three Ways In', desc: 'Start from the pair you actually know — cost and revenue, cost and target margin, or revenue and margin — and the calculator solves the remaining figures live.' },
        { icon: DollarSign, title: 'Price Solver', desc: 'Enter what an item costs and the margin you need and it hands back the exact list price — $60 cost at a 40% margin prices at $100, no guesswork.' },
        { icon: Percent, title: 'Margin AND Markup', desc: "Both figures shown side by side so a 40% margin is never misquoted as a 40% markup — it's really 66.7% — the mix-up that quietly underprices quotes." },
        { icon: Receipt, title: 'Cost vs Profit Split', desc: 'A live donut divides every revenue dollar into cost recovery and gross profit, so you can see the shape of the deal at a glance.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Scale, title: '1. Pick What You Know', desc: 'Choose the input pair that matches your situation: cost + revenue, cost + margin, or revenue + margin.' },
        { icon: DollarSign, title: '2. Enter Your Numbers', desc: 'Type the dollar figures or the target margin percentage — everything recomputes as you type.' },
        { icon: Percent, title: '3. Price or Evaluate', desc: 'Use the solved price for quoting, or read margin and markup to sanity-check an existing deal.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mode */}
              <div>
                <label htmlFor="margin-mode" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Inputs</label>
                <Select value={mode} onValueChange={(v) => setMode(v as Mode)}>
                  <SelectTrigger id="margin-mode" className="h-11 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cost-revenue">Cost + Revenue</SelectItem>
                    <SelectItem value="cost-margin">Cost + Margin</SelectItem>
                    <SelectItem value="revenue-margin">Revenue + Margin</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Cost input */}
                {showCost && (
                  <div>
                    <label htmlFor="margin-cost" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Cost ($)</label>
                    <NumberInput
                      id="margin-cost" type="number" inputMode="decimal" step="0.01" min={0}
                      value={cost || ''}
                      onChange={(e) => setCost(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="60.00"
                    />
                  </div>
                )}
                {/* Revenue input */}
                {showRevenue && (
                  <div>
                    <label htmlFor="margin-revenue" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Revenue ($)</label>
                    <NumberInput
                      id="margin-revenue" type="number" inputMode="decimal" step="0.01" min={0}
                      value={revenue || ''}
                      onChange={(e) => setRevenue(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="100.00"
                    />
                  </div>
                )}
                {/* Margin input */}
                {showMargin && (
                  <div>
                    <label htmlFor="margin-pct" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Margin (%)</label>
                    <NumberInput
                      id="margin-pct" type="number" inputMode="decimal" step="1" min={0} max={99.9}
                      value={marginPct || ''}
                      onChange={(e) => setMarginPct(Math.min(99.9, Math.max(0, parseNum(e.target.value))))}
                      className="h-11 text-sm"
                      placeholder="40"
                    />
                  </div>
                )}
              </div>

              {!calc.ok ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[13px] font-semibold text-red-500">{calc.err || 'Enter valid numbers to see the margin.'}</p>
                </div>
              ) : (
                <>
                  {/* Profit highlight + revenue/cost */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Gross Profit</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.profit)}</div>
                      <div className="text-[9px] text-muted-foreground/70">revenue − cost</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Revenue</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.revenue)}</div>
                      <div className="text-[9px] text-muted-foreground/70">list / selling price</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Cost</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.cost)}</div>
                      <div className="text-[9px] text-muted-foreground/70">what you pay</div>
                    </div>
                  </div>

                  {/* Margin + markup */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Margin</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtPct(calc.margin)}</div>
                      <div className="text-[9px] text-muted-foreground/70">profit ÷ revenue</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Markup</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.markup)}</div>
                      <div className="text-[9px] text-muted-foreground/70">profit ÷ cost</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    A <span className="font-bold text-foreground">{fmtPct(calc.margin)}</span> margin on{' '}
                    <span className="font-bold text-foreground">{fmtUSD(calc.revenue)}</span> of revenue leaves{' '}
                    <span className="font-bold text-foreground">{fmtUSD(calc.cost)}</span> of cost — and because{' '}
                    <span className="font-bold text-signal">{fmtUSD(calc.profit)}</span> of profit sits on that cost, the markup is{' '}
                    <span className="font-bold text-signal">{fmtPct(calc.markup)}</span>. Margin is profit over revenue; markup is profit over cost.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — revenue split donut */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Revenue Split</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <DonutChart
                ariaLabel={`Donut chart: gross margin is ${fmtPct(calc.margin)} of revenue`}
                segments={[
                  { label: 'Cost', value: Math.max(0, calc.cost), formatted: fmtUSD(calc.cost), color: CHART_INK },
                  { label: 'Profit', value: Math.max(0, calc.profit), formatted: fmtUSD(calc.profit), color: CHART_SIGNAL },
                ]}
                centerLabel="Margin"
                centerValue={fmtPct(calc.margin, 0)}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the ring splits every revenue dollar between recovering cost and keeping as gross profit.
            </p>
          </div>
        </div>
      }
    />
  );
}
