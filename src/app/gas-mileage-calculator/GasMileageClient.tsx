'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_MUTED } from '@/components/shared/ToolCharts';
import { Fuel, Car, Receipt, TrendingUp } from '@/components/shared/sprite-icons';

/**
 * Gas Mileage Calculator, pure JS.
 * Trip mode:  mpg = (odoEnd − odoStart) / gallons;  cost/mile = gallons × price / miles.
 * Multi-fill: per-fill mpg = miles / gallons;  average = Σmiles / Σgallons.
 * EPA combined benchmark for comparison: 25 mpg.
 */

interface Props { faqs: { q: string; a: string }[] }

type Mode = 'trip' | 'fills';

const EPA_REF = 25;

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

const fmtMPG = (n: number) => (isFinite(n) && n > 0 ? n.toFixed(2) : '—');
const fmtGal = (n: number) => (isFinite(n) && n > 0 ? n.toFixed(1) : '—');
const parseNum = (s: string): number => {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
};

interface FillRow { miles: number; gallons: number }

const HOW_IT_WORKS = [
  { icon: Car, title: '1. Log the Fill-Up', desc: 'Note the odometer (or trip meter) when you refuel, fill the tank, and record gallons pumped plus the pump price.' },
  { icon: Fuel, title: '2. Drive and Repeat', desc: 'Use single-trip mode for one tank, or enter several fills in multi-fill mode to average a week or month of driving.' },
  { icon: TrendingUp, title: '3. Compare and Save', desc: 'Read MPG, cost per mile, and trip cost live — then check each fill against the 25 mpg EPA combined benchmark.' },
];

export default function GasMileageClient({ faqs }: Props) {
  const [mode, setMode] = useState<Mode>('trip');
  const [start, setStart] = useState<number>(12000);
  const [end, setEnd] = useState<number>(12420);
  const [gallons, setGallons] = useState<number>(12.5);
  const [price, setPrice] = useState<number>(3.65);
  const [fills, setFills] = useState<FillRow[]>([
    { miles: 420, gallons: 12.5 },
    { miles: 395, gallons: 11.8 },
    { miles: 380, gallons: 12.2 },
  ]);

  const setFill = (i: number, patch: Partial<FillRow>) =>
    setFills((prev) => prev.map((f, idx) => (idx === i ? { ...f, ...patch } : f)));

  const trip = useMemo(() => {
    const dist = end - start;
    const mpg = dist > 0 && gallons > 0 ? dist / gallons : NaN;
    const total = gallons > 0 && price >= 0 ? gallons * price : NaN;
    const cpm = dist > 0 && gallons > 0 && price >= 0 ? (gallons * price) / dist : NaN;
    return { dist, mpg, total, cpm };
  }, [start, end, gallons, price]);

  const fillsCalc = useMemo(() => {
    const rows = fills.map((f) => ({
      ...f,
      mpg: f.gallons > 0 && f.miles > 0 ? f.miles / f.gallons : NaN,
    }));
    const tm = fills.reduce((s, f) => s + (f.miles > 0 ? f.miles : 0), 0);
    const tg = fills.reduce((s, f) => s + (f.gallons > 0 ? f.gallons : 0), 0);
    const avg = tg > 0 && tm > 0 ? tm / tg : NaN;
    return { rows, tm, tg, avg };
  }, [fills]);

  const activeMpg = mode === 'trip' ? trip.mpg : fillsCalc.avg;
  const delta = isFinite(activeMpg) ? activeMpg - EPA_REF : NaN;

  const chartRows = useMemo(() => {
    if (mode === 'trip') {
      return [
        { label: 'Your Trip', value: isFinite(trip.mpg) ? trip.mpg : 0, formatted: fmtMPG(trip.mpg), color: CHART_SIGNAL },
        { label: 'EPA 25 Combined', value: EPA_REF, formatted: '25.00', color: CHART_MUTED },
      ];
    }
    return [
      ...fillsCalc.rows.map((r, i) => ({
        label: `Fill ${i + 1}`,
        value: isFinite(r.mpg) && r.mpg > 0 ? r.mpg : 0,
        formatted: fmtMPG(r.mpg),
        color: isFinite(r.mpg) && r.mpg === Math.max(...fillsCalc.rows.map((x) => (isFinite(x.mpg) ? x.mpg : 0))) ? CHART_SIGNAL : CHART_INK,
      })),
      { label: 'EPA 25 Combined', value: EPA_REF, formatted: '25.00', color: CHART_MUTED },
    ];
  }, [mode, trip, fillsCalc]);

  const epaChip = (() => {
    if (!isFinite(delta)) return null;
    if (Math.abs(delta) < 0.005) return { label: 'Matches EPA 25', cls: 'border-border/40 bg-muted/30 text-muted-foreground' };
    if (delta > 0) return { label: `${delta.toFixed(1)} above EPA 25`, cls: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' };
    return { label: `${Math.abs(delta).toFixed(1)} below EPA 25`, cls: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400' };
  })();

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Gas Mileage Calculator"
      seoTitle="Gas Mileage Calculator"
      seoDescription="MPG from one fill or many, with cost per mile and an EPA 25 mpg comparison."
      icon={Fuel}
      statusNote="100% on-device"
      tagline="MPG, fuel cost per mile, and multi-fill tracking."
      features={[
        { icon: Car, title: 'Single-Trip Mode', desc: 'Enter odometer start and end plus gallons pumped — the tool computes MPG, total fuel cost, and cost per mile from the odometer delta alone.' },
        { icon: Fuel, title: 'Multi-Fill Averaging', desc: 'Track up to three tanks side by side with per-fill MPG and a true average (total miles ÷ total gallons) — the math fleets use, not a naive mean of averages.' },
        { icon: Receipt, title: 'Cost per Mile', desc: 'At $3.65/gal and 33.6 mpg the defaults show 10.9¢ a mile — the figure that turns fuel stops into route, carpool, and trip-budget decisions.' },
        { icon: TrendingUp, title: 'EPA 25 Benchmark', desc: 'Every result is compared against a 25 mpg EPA combined reference chip, so "good" has a number instead of a guess.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mode switch */}
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Mode</div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={mode === 'trip' ? 'default' : 'secondary'}
                    className="h-9 text-xs font-semibold"
                    onClick={() => setMode('trip')}
                  >Single Trip</Button>
                  <Button
                    type="button"
                    variant={mode === 'fills' ? 'default' : 'secondary'}
                    className="h-9 text-xs font-semibold"
                    onClick={() => setMode('fills')}
                  >Multi-Fill</Button>
                </div>
              </div>

              {mode === 'trip' ? (
                <>
                  {/* Trip inputs */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="gm-start" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Odometer Start</label>
                      <NumberInput
                        id="gm-start" type="number" inputMode="numeric" step="1" min={0}
                        value={start} onChange={(e) => setStart(parseNum(e.target.value))}
                        className="h-11 text-sm" placeholder="12000"
                      />
                    </div>
                    <div>
                      <label htmlFor="gm-end" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Odometer End</label>
                      <NumberInput
                        id="gm-end" type="number" inputMode="numeric" step="1" min={0}
                        value={end} onChange={(e) => setEnd(parseNum(e.target.value))}
                        className="h-11 text-sm" placeholder="12420"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="gm-gal" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Gas Used (gal)</label>
                      <NumberInput
                        id="gm-gal" type="number" inputMode="decimal" step="0.1" min={0}
                        value={gallons} onChange={(e) => setGallons(parseNum(e.target.value))}
                        className="h-11 text-sm" placeholder="12.5"
                      />
                    </div>
                    <div>
                      <label htmlFor="gm-price" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Price per Gallon ($)</label>
                      <NumberInput
                        id="gm-price" type="number" inputMode="decimal" step="0.01" min={0}
                        value={price} onChange={(e) => setPrice(parseNum(e.target.value))}
                        className="h-11 text-sm" placeholder="3.65"
                      />
                    </div>
                  </div>
                </>
              ) : (
                /* Multi-fill table */
                <div className="overflow-hidden rounded-lg border border-border/60">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="font-mono text-[10px] uppercase tracking-wider">Fill</TableHead>
                        <TableHead className="font-mono text-[10px] uppercase tracking-wider">Miles</TableHead>
                        <TableHead className="font-mono text-[10px] uppercase tracking-wider">Gallons</TableHead>
                        <TableHead className="text-right font-mono text-[10px] uppercase tracking-wider">MPG</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fillsCalc.rows.map((r, i) => (
                        <TableRow key={i}>
                          <TableCell className="text-[12px] font-semibold text-muted-foreground">#{i + 1}</TableCell>
                          <TableCell>
                            <NumberInput
                              aria-label={`Fill ${i + 1} miles driven`}
                              type="number" inputMode="numeric" step="1" min={0}
                              value={r.miles} onChange={(e) => setFill(i, { miles: parseNum(e.target.value) })}
                              className="h-9 text-sm" placeholder="420"
                            />
                          </TableCell>
                          <TableCell>
                            <NumberInput
                              aria-label={`Fill ${i + 1} gallons`}
                              type="number" inputMode="decimal" step="0.1" min={0}
                              value={r.gallons} onChange={(e) => setFill(i, { gallons: parseNum(e.target.value) })}
                              className="h-9 text-sm" placeholder="12.5"
                            />
                          </TableCell>
                          <TableCell className="text-right font-mono text-[13px] font-bold tabular-nums text-foreground">{fmtMPG(r.mpg)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {/* Live stat cards */}
              {mode === 'trip' ? (
                <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Trip MPG</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtMPG(trip.mpg)}</div>
                    <div className="text-[9px] text-muted-foreground/70">{trip.dist > 0 ? `${trip.dist} mi ÷ ${fmtGal(gallons)} gal` : '—'}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Cost per Mile</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{isFinite(trip.cpm) ? `$${trip.cpm.toFixed(3)}` : '—'}</div>
                    <div className="text-[9px] text-muted-foreground/70">{isFinite(trip.cpm) ? `${(trip.cpm * 100).toFixed(1)}¢ per mile` : '—'}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Cost</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(trip.total)}</div>
                    <div className="text-[9px] text-muted-foreground/70">fuel for the trip</div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Average MPG</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtMPG(fillsCalc.avg)}</div>
                    {epaChip ? (
                      <span className={`mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${epaChip.cls}`}>{epaChip.label}</span>
                    ) : (
                      <div className="text-[9px] text-muted-foreground/70">Σmiles ÷ Σgallons</div>
                    )}
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Miles</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fillsCalc.tm > 0 ? fillsCalc.tm : '—'}</div>
                    <div className="text-[9px] text-muted-foreground/70">across {fills.length} fills</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Gallons</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtGal(fillsCalc.tg)}</div>
                    <div className="text-[9px] text-muted-foreground/70">all tanks combined</div>
                  </div>
                </div>
              )}

              {/* Guards + notes */}
              {mode === 'trip' && trip.dist <= 0 ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-700 dark:text-red-400">
                  The end odometer reading must be higher than the start reading for MPG to be defined.
                </div>
              ) : !isFinite(activeMpg) ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-700 dark:text-red-400">
                  Enter positive miles and gallons — MPG divides distance by fuel, so both must be greater than zero.
                </div>
              ) : mode === 'trip' ? (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  Driving <span className="font-bold text-foreground">{trip.dist} mi</span> on{' '}
                  <span className="font-bold text-foreground">{fmtGal(gallons)} gal</span> at {fmtUSD(price)}/gal ={' '}
                  <span className="font-bold text-signal">{fmtMPG(trip.mpg)} mpg</span>, fuel costing{' '}
                  <span className="font-bold text-foreground">{isFinite(trip.cpm) ? `${(trip.cpm * 100).toFixed(1)}¢` : '—'}</span> per mile
                  {epaChip ? <> — <span className="font-bold text-foreground">{epaChip.label}</span></> : null}.
                </p>
              ) : (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  <span className="font-bold text-foreground">{fillsCalc.tm} mi</span> on{' '}
                  <span className="font-bold text-foreground">{fmtGal(fillsCalc.tg)} gal</span> averages{' '}
                  <span className="font-bold text-signal">{fmtMPG(fillsCalc.avg)} mpg</span>
                  {epaChip ? <> — <span className="font-bold text-foreground">{epaChip.label}</span></> : null}.
                  Per-fill MPG shows which tank drove the average down.
                </p>
              )}
            </div>
          </div>

          {/* RIGHT — live comparison chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>MPG Comparison</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={mode === 'trip'
                  ? `Trip MPG ${fmtMPG(trip.mpg)} compared with the EPA 25 mpg combined benchmark`
                  : `MPG per fill compared with the EPA 25 mpg combined benchmark`}
                rows={chartRows}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              {mode === 'trip'
                ? 'Your tank against the 25 mpg EPA combined reference — bars scale to the best MPG on screen.'
                : 'Each fill against the 25 mpg EPA combined reference; the best tank is highlighted so city vs highway driving stands out.'}
            </p>
          </div>
        </div>
      }
    />
  );
}
