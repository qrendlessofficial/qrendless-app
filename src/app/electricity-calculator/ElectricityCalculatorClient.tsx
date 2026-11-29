'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Input } from '@/components/ui/input';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Lightbulb, Zap, Receipt, Clock } from '@/components/shared/sprite-icons';

/**
 * Electricity Calculator — appliance energy + cost estimator.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * kWh/day per row = watts × hours × count ÷ 1000
 * kWh/month       = kWh/day × 30
 * cost            = kWh × rate ($/kWh)
 */

interface Row {
  id: number;
  name: string;
  watts: number;
  hours: number;
  count: number;
}

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtNum(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return parseFloat(n.toPrecision(4)).toLocaleString('en-US', { maximumFractionDigits: 2 });
}

const HOW_IT_WORKS = [
  { icon: Lightbulb, title: '1. List Your Appliances', desc: 'Five rows are pre-filled with typical loads — rename them and set each device\'s nameplate wattage.' },
  { icon: Clock, title: '2. Set Hours and Count', desc: 'Enter how many hours per day each unit runs and how many of them you own — a hallway with four bulbs is count 4.' },
  { icon: Receipt, title: '3. Apply Your Rate', desc: 'Type your tariff in $/kWh (US average is about $0.15–0.17) and every row and total prices itself instantly.' },
];

interface Props { faqs: { q: string; a: string }[] }

export default function ElectricityCalculatorClient({ faqs }: Props) {
  const [rows, setRows] = useState<Row[]>([
    { id: 1, name: 'Incandescent Bulbs', watts: 60, hours: 5, count: 4 },
    { id: 2, name: 'TV + Streaming', watts: 100, hours: 4, count: 2 },
    { id: 3, name: 'Space Heater', watts: 1500, hours: 0.5, count: 1 },
    { id: 4, name: 'Ceiling Fans', watts: 75, hours: 6, count: 6 },
    { id: 5, name: 'Microwave', watts: 1200, hours: 1, count: 1 },
  ]);
  const [rate, setRate] = useState<number>(0.15);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const updateRow = (id: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const calc = useMemo(() => {
    const r = Math.max(0, isFinite(rate) ? rate : 0);
    const per = rows.map((row) => {
      const w = Math.max(0, row.watts || 0);
      const h = Math.max(0, row.hours || 0);
      const c = Math.max(0, row.count || 0);
      const kwhDay = (w * h * c) / 1000;
      const kwhMonth = kwhDay * 30;
      const costDay = kwhDay * r;
      const costMonth = kwhMonth * r;
      return { row, kwhDay, kwhMonth, costDay, costMonth };
    });
    const totalKwhDay = per.reduce((s, x) => s + x.kwhDay, 0);
    const totalKwhMonth = totalKwhDay * 30;
    const totalCostDay = totalKwhDay * r;
    const totalCostMonth = totalKwhMonth * r;
    let top: (typeof per)[number] | null = null;
    for (const x of per) {
      if (x.kwhDay > 0 && (!top || x.costMonth > top.costMonth)) top = x;
    }
    const topShare = top && totalCostMonth > 0 ? (top.costMonth / totalCostMonth) * 100 : 0;
    return { per, totalKwhDay, totalKwhMonth, totalCostDay, totalCostMonth, top, topShare, rate: r };
  }, [rows, rate]);

  const chartRows = useMemo(() => {
    return calc.per.map((x) => ({
      label: x.row.name || `Row ${x.row.id}`,
      value: Math.max(0, x.costMonth),
      formatted: fmtUSD(x.costMonth),
      color: x.row.id === calc.top?.row.id ? CHART_SIGNAL : CHART_INK,
    }));
  }, [calc]);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Electricity Calculator"
      seoTitle="Electricity Calculator"
      seoDescription="Estimate kWh and monthly cost per appliance from wattage, hours per day and count, priced at your own $/kWh rate."
      icon={Lightbulb}
      statusNote="100% on-device"
      tagline="Watts × hours × count → kWh and dollars, per appliance and in total."
      features={[
        { icon: Lightbulb, title: 'Five Appliance Rows', desc: 'Pre-filled with realistic loads — four 60 W bulbs at 5 h, a 1500 W heater at 30 min, six 75 W fans at 6 h — rename and edit anything.' },
        { icon: Zap, title: 'Live kWh Math', desc: 'Every row shows kWh/day and kWh/month from watts × hours × count ÷ 1000, recalculated the moment you touch a field.' },
        { icon: Receipt, title: 'Your Own Tariff', desc: 'Set your $/kWh rate once and each row gets a cost per day and per month, plus a grand total you can compare against your bill.' },
        { icon: Clock, title: 'Biggest Consumer Flagged', desc: 'The costliest appliance gets a TOP chip in the list and the signal-orange bar in the chart, so you know exactly where to cut first.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — appliance rows + totals */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-3">
              {calc.per.map((x) => {
                const isTop = calc.top?.row.id === x.row.id;
                return (
                  <div key={x.row.id} className={`rounded-lg border p-3 ${isTop ? 'border-signal/50 bg-signal/5' : 'border-border/40 bg-muted/30'}`}>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr] sm:items-start">
                      <div className="col-span-2 sm:col-span-1">
                        <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 flex items-center gap-2">
                          Appliance
                          {isTop && (
                            <span className="rounded-full bg-signal/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-signal">Top consumer</span>
                          )}
                        </label>
                        <Input
                          type="text"
                          value={x.row.name}
                          onChange={(e) => updateRow(x.row.id, { name: e.target.value })}
                          className="h-11 text-sm font-semibold"
                          placeholder="Appliance name"
                          aria-label={`Appliance ${x.row.id} name`}
                        />
                      </div>
                      <div>
                        <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Watts</label>
                        <NumberInput
                          type="number" inputMode="decimal" step="any" min={0}
                          value={x.row.watts || ''}
                          onChange={(e) => updateRow(x.row.id, { watts: parseNum(e.target.value) })}
                          className="h-11 text-sm"
                          placeholder="0"
                          aria-label={`Appliance ${x.row.id} wattage`}
                        />
                      </div>
                      <div>
                        <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Hours/Day</label>
                        <NumberInput
                          type="number" inputMode="decimal" step="any" min={0}
                          value={x.row.hours || ''}
                          onChange={(e) => updateRow(x.row.id, { hours: parseNum(e.target.value) })}
                          className="h-11 text-sm"
                          placeholder="0"
                          aria-label={`Appliance ${x.row.id} hours per day`}
                        />
                      </div>
                      <div>
                        <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Count</label>
                        <NumberInput
                          type="number" inputMode="numeric" step="1" min={0}
                          value={x.row.count || ''}
                          onChange={(e) => updateRow(x.row.id, { count: parseNum(e.target.value) })}
                          className="h-11 text-sm"
                          placeholder="1"
                          aria-label={`Appliance ${x.row.id} unit count`}
                        />
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/40 pt-2 font-mono text-[10px] tabular-nums text-muted-foreground">
                      <span><span className="font-bold text-foreground">{fmtNum(x.kwhDay)}</span> kWh/day</span>
                      <span><span className="font-bold text-foreground">{fmtNum(x.kwhMonth)}</span> kWh/mo</span>
                      <span>{fmtUSD(x.costDay)}/day</span>
                      <span className="ml-auto text-[11px] font-bold text-foreground">{fmtUSD(x.costMonth)}/mo</span>
                    </div>
                  </div>
                );
              })}

              {/* Rate */}
              <div className="rounded-lg border border-border/40 bg-muted/30 p-3">
                <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Electricity Rate ($/kWh)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">$</span>
                  <NumberInput
                    type="number" inputMode="decimal" step="0.01" min={0}
                    value={rate || ''}
                    onChange={(e) => setRate(parseNum(e.target.value))}
                    className="h-11 pl-7 text-sm font-semibold"
                    placeholder="0.15"
                    aria-label="Electricity rate in dollars per kilowatt-hour"
                  />
                </div>
              </div>

              {/* Totals */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">kWh / Day</div>
                  <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.totalKwhDay)}</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">kWh / Month</div>
                  <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.totalKwhMonth)}</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Cost / Day</div>
                  <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalCostDay)}</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Cost / Month</div>
                  <div className="mt-0.5 text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.totalCostMonth)}</div>
                </div>
              </div>

              {/* Summary note */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                At <span className="font-bold text-foreground">${calc.rate.toFixed(2)}/kWh</span>, your five appliances draw{' '}
                <span className="font-bold text-foreground">{fmtNum(calc.totalKwhMonth)} kWh</span> a month ≈{' '}
                <span className="font-bold text-signal">{fmtUSD(calc.totalCostMonth)}</span>.
                {calc.top && (
                  <> <span className="font-bold text-signal">{calc.top.row.name || 'One row'}</span> leads at{' '}
                    <span className="font-bold text-foreground">{fmtUSD(calc.top.costMonth)}/mo</span> — {Math.round(calc.topShare)}% of the total.</>
                )}
              </p>
            </div>
          </div>

          {/* RIGHT — monthly cost comparison */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Monthly Cost per Appliance</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={`Horizontal bars comparing monthly electricity cost per appliance, total ${fmtUSD(calc.totalCostMonth)} per month`}
                rows={chartRows}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars compare each appliance’s monthly cost at your rate; the orange bar marks the biggest consumer.
            </p>
          </div>
        </div>
      }
    />
  );
}
