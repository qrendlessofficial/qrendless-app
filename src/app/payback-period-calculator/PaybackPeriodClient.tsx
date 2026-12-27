'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_MUTED } from '@/components/shared/ToolCharts';
import { Hourglass, TrendingUp, Receipt, Scale } from '@/components/shared/sprite-icons';
import { paybackPeriod } from '@/lib/finance-math';

/**
 * Payback Period Calculator — simple + discounted, with cumulative table.
 *
 * flows = [−initial, inflow₁, …, inflowₙ]
 *   simple payback     = paybackPeriod(flows)                    (fractional years)
 *   discounted flows   = cf_t / (1 + r)^t                        (t ≥ 1; t = 0 unchanged)
 *   discounted payback = paybackPeriod(discounted flows)
 * Fractional year → "X years Y months" (months = round(frac × 12)).
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

function fmtYearsMonths(y: number | null): string {
  if (y === null || !isFinite(y)) return '—';
  let years = Math.floor(y);
  let months = Math.round((y - years) * 12);
  if (months === 12) { years += 1; months = 0; }
  return `${years} year${years === 1 ? '' : 's'} ${months} month${months === 1 ? '' : 's'}`;
}

interface Props { faqs: { q: string; a: string }[] }

export default function PaybackPeriodClient({ faqs }: Props) {
  const [initial, setInitial] = useState<number>(80000);
  const [inflows, setInflows] = useState<number[]>([25000, 25000, 25000, 20000, 20000, 20000]);
  const [rate, setRate] = useState<number>(8);

  const setInflow = (idx: number, v: number) => {
    setInflows((prev) => prev.map((x, i) => (i === idx ? v : x)));
  };

  const calc = useMemo(() => {
    const validInitial = isFinite(initial) && initial > 0;
    const r = isFinite(rate) ? rate / 100 : NaN;
    const flows = [-Math.abs(initial), ...inflows.map((v) => (isFinite(v) ? v : 0))];
    const discFlows = flows.map((cf, t) => (t === 0 ? cf : cf / Math.pow(1 + r, t)));

    // Cumulative discounted balance per year (starts at the outlay).
    const rows: { year: number; inflow: number; discounted: number; cumulative: number }[] = [];
    let cum = 0;
    for (let t = 0; t < flows.length; t++) {
      cum += discFlows[t];
      rows.push({ year: t, inflow: flows[t], discounted: discFlows[t], cumulative: cum });
    }

    const simple = validInitial ? paybackPeriod(flows) : null;
    const discounted = validInitial && isFinite(r) ? paybackPeriod(discFlows) : null;
    const totalIn = inflows.reduce((a, b) => a + (isFinite(b) ? b : 0), 0);
    return { flows, discFlows, rows, simple, discounted, totalIn, valid: validInitial };
  }, [initial, inflows, rate]);

  // Banner only for a real outlay that is never recovered — with initial = 0 the
  // cumulative balance starts AT zero, so "never crosses zero" would be false.
  const neverRepays = calc.valid && calc.simple === null;
  const chartRows = calc.rows.map((row) => ({
    label: `Year ${row.year}`,
    value: row.cumulative,
    formatted: fmtUSD(row.cumulative),
    color: row.cumulative >= 0 ? CHART_SIGNAL : CHART_MUTED,
  }));

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Payback Period Calculator"
      seoTitle="Payback Period Calculator"
      seoDescription="Calculate simple and discounted payback in years and months from an upfront investment and yearly inflows, with a cumulative break-even table."
      icon={Hourglass}
      statusNote="100% on-device"
      tagline="How long until the project hands you your money back — undiscounted and in today's dollars."
      features={[
        { icon: Hourglass, title: 'Fractional Precision', desc: 'Interpolates inside the break-even year instead of rounding to whole years — 3.25 years reads as "3 years 3 months", not "about 3 years".' },
        { icon: Scale, title: 'Simple vs Discounted', desc: 'Discounts every inflow at your rate before accumulating, so you see how much the time value of money stretches the true break-even point.' },
        { icon: Receipt, title: 'Cumulative Table', desc: 'A year-by-year table of each inflow, its discounted value, and the running balance — watch the deficit shrink to exactly zero.' },
        { icon: TrendingUp, title: 'Never-Repay Detection', desc: 'If the inflows never recover the outlay, the tool says so plainly rather than showing a meaningless infinity.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Scale, title: '1. Set the Outlay', desc: 'Enter the initial investment — it becomes the negative Year-0 balance the inflows have to climb out of.' },
        { icon: Receipt, title: '2. List Yearly Inflows', desc: 'Enter the cash the project generates each year. Irregular amounts are fine; the interpolation adapts to whatever pattern you type.' },
        { icon: Hourglass, title: '3. Read Both Paybacks', desc: 'Compare simple vs discounted payback in the stat cards, then use the table to see which specific year flips the balance positive.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div>
                <label htmlFor="pb-initial" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Initial Investment ($)
                </label>
                <NumberInput
                  id="pb-initial"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={1000}
                  value={initial || ''}
                  onChange={(e) => setInitial(parseFloat(e.target.value) || 0)}
                  className="h-11 text-sm"
                  placeholder="80000"
                />
              </div>

              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Yearly Cash Inflows ($)
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {inflows.map((cf, i) => (
                    <div key={i}>
                      <label htmlFor={`pb-inflow-${i}`} className="mb-1 block font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                        Year {i + 1}
                      </label>
                      <NumberInput
                        id={`pb-inflow-${i}`}
                        type="number"
                        inputMode="decimal"
                        step={1000}
                        value={cf || ''}
                        onChange={(e) => setInflow(i, parseFloat(e.target.value) || 0)}
                        className="h-11 text-sm"
                        placeholder="0"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="pb-rate" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Discount Rate (% per year)
                </label>
                <NumberInput
                  id="pb-rate"
                  type="number"
                  inputMode="decimal"
                  step={0.5}
                  value={rate || ''}
                  onChange={(e) => setRate(parseFloat(e.target.value) || 0)}
                  className="h-11 text-sm"
                  placeholder="8"
                />
              </div>

              <div className="space-y-2.5 border-t border-border pt-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Simple Payback</div>
                    <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtYearsMonths(calc.simple)}</div>
                    <div className="text-[9px] text-muted-foreground/70">undiscounted cashflows</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Discounted Payback</div>
                    <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtYearsMonths(calc.discounted)}</div>
                    <div className="text-[9px] text-muted-foreground/70">at {rate}% per year</div>
                  </div>
                </div>

                {neverRepays && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-500" role="status">
                    <span className="font-bold">The outlay is never repaid.</span> The inflows total {fmtUSD(calc.totalIn)} against a{' '}
                    {fmtUSD(initial)} investment, so the cumulative balance never crosses zero.
                  </div>
                )}

                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  Discounting at <span className="font-bold text-foreground">{rate}%</span> delays break-even by{' '}
                  <span className="font-bold text-signal">
                    {calc.simple !== null && calc.discounted !== null
                      ? fmtYearsMonths(Math.max(0, calc.discounted - calc.simple))
                      : '—'}
                  </span>{' '}
                  — the price of waiting for money that arrives in later years.
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT — live chart + cumulative table */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={`Horizontal bar chart of cumulative discounted balance per year, crossing zero at the discounted payback point`}
                rows={chartRows}
              />
            </div>
            <div className="mt-4 max-h-64 overflow-y-auto rounded-lg border border-border/40 border-t pt-0 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-1.5">
              <Table className="text-[11px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="h-8 text-[9px] uppercase tracking-wider">Year</TableHead>
                    <TableHead className="h-8 text-right text-[9px] uppercase tracking-wider">Inflow</TableHead>
                    <TableHead className="h-8 text-right text-[9px] uppercase tracking-wider">Discounted</TableHead>
                    <TableHead className="h-8 text-right text-[9px] uppercase tracking-wider">Cumulative</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="font-mono tabular-nums">
                  {calc.rows.map((row) => (
                    <TableRow key={row.year}>
                      <TableCell className="py-1.5 font-semibold text-foreground">{row.year}</TableCell>
                      <TableCell className="py-1.5 text-right text-muted-foreground">{fmtUSD(row.inflow)}</TableCell>
                      <TableCell className="py-1.5 text-right text-muted-foreground">{fmtUSD(row.discounted)}</TableCell>
                      <TableCell className={`py-1.5 text-right font-bold ${row.cumulative >= 0 ? 'text-signal' : 'text-foreground'}`}>{fmtUSD(row.cumulative)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="mt-3 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              The cumulative balance climbs from −{fmtUSD(initial)} toward zero — where it crosses is your discounted payback point.
            </p>
          </div>
        </div>
      }
    />
  );
}
