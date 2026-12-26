'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_INK, CHART_PRIMARY, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Truck, Ruler, Scale, Receipt } from '@/components/shared/sprite-icons';

/**
 * Gravel Calculator — 100% browser-based pure JS math (no server, no API).
 *
 * volCuYd = L × W × (depthIn / 12) / 27      cubic yards
 * tons    = volCuYd × density                (t per loose cu yd, by type)
 *         [× 1.05 when compaction toggle on]
 * cost    = tons × pricePerTon
 */

interface Props {
  faqs: { q: string; a: string }[];
}

const GRAVEL_TYPES = [
  { value: 'crushed', label: 'Crushed stone — ~1.35 t/yd³', density: 1.35 },
  { value: 'pea', label: 'Pea gravel — ~1.40 t/yd³', density: 1.4 },
  { value: 'river', label: 'River rock — ~1.50 t/yd³', density: 1.5 },
  { value: 'base', label: 'Base rock — ~1.30 t/yd³', density: 1.3 },
];

function fmtNum(n: number, d = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d }).format(n);
}

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

const HOW_IT_WORKS = [
  { icon: Ruler, title: '1. Measure the area', desc: 'Enter length and width in feet and the spread depth in inches — 3″ suits paths and decorative fills.' },
  { icon: Scale, title: '2. Pick a gravel type', desc: 'Each type carries its own tons-per-yard density, so the weight changes the moment you switch from pea gravel to river rock.' },
  { icon: Receipt, title: '3. Add price per ton', desc: 'Toggle 5% compaction if the surface will settle under traffic, then read tons and delivery cost instantly.' },
];

export default function GravelCalculatorClient({ faqs }: Props) {
  const [len, setLen] = useState<number>(20);
  const [wid, setWid] = useState<number>(10);
  const [depthIn, setDepthIn] = useState<number>(3);
  const [type, setType] = useState<string>('crushed');
  const [priceTon, setPriceTon] = useState<number>(45);
  const [compaction, setCompaction] = useState<boolean>(true);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const density = GRAVEL_TYPES.find((t) => t.value === type)?.density;
    const ok =
      len > 0 && wid > 0 && depthIn > 0 && !!density && priceTon >= 0 &&
      isFinite(len + wid + depthIn + priceTon);
    if (!ok || !density) return null;
    const volCuYd = (len * wid * (depthIn / 12)) / 27;
    const tonsBase = volCuYd * density;
    const tons = compaction ? tonsBase * 1.05 : tonsBase;
    const cost = tons * priceTon;
    return { volCuYd, tonsBase, tons, cost, density, cuFt: len * wid * (depthIn / 12) };
  }, [len, wid, depthIn, type, priceTon, compaction]);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Gravel Calculator"
      seoTitle="Gravel Calculator"
      seoDescription="Free gravel calculator. Enter length, width, depth and gravel type to get cubic yards, tons with 5% compaction and total cost at your price per ton."
      icon={Truck}
      statusNote="100% on-device"
      tagline="Cubic yards to delivered tons, priced per ton."
      features={[
        { icon: Truck, title: 'Delivery-Ready Tonnage', desc: 'Suppliers sell by the ton, not the yard — the calculator converts your loose volume into the number the quarry will actually weigh and charge you for.' },
        { icon: Scale, title: 'Four Gravel Densities', desc: 'Crushed stone ~1.35, pea gravel 1.4, river rock 1.5 and base rock 1.3 tons per cubic yard — switching type instantly re-weights the same pile.' },
        { icon: Ruler, title: 'Compaction Toggle', desc: 'One tap adds the 5% extra that loose aggregate loses as fines settle into voids — the difference between a driveway that holds up and one that dips.' },
        { icon: Receipt, title: 'Cost per Ton, Live', desc: 'Total cost updates as you change depth or type, so comparing a $45/ton crushed-stone base against a $60/ton river-rock topping takes seconds.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Dimensions */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="gravel-l" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Length (ft)</label>
                  <NumberInput id="gravel-l" type="number" inputMode="decimal" step="0.5" min={0} value={len || ''} onChange={(e) => setLen(parseNum(e.target.value))} className="h-11 text-sm" placeholder="20" />
                </div>
                <div>
                  <label htmlFor="gravel-w" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Width (ft)</label>
                  <NumberInput id="gravel-w" type="number" inputMode="decimal" step="0.5" min={0} value={wid || ''} onChange={(e) => setWid(parseNum(e.target.value))} className="h-11 text-sm" placeholder="10" />
                </div>
              </div>

              {/* Depth */}
              <div>
                <label htmlFor="gravel-depth" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Depth (inches)</label>
                <NumberInput id="gravel-depth" type="number" inputMode="decimal" step="0.5" min={0} value={depthIn || ''} onChange={(e) => setDepthIn(parseNum(e.target.value))} className="h-11 text-sm" placeholder="3" />
              </div>

              {/* Gravel type */}
              <div>
                <label htmlFor="gravel-type" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Gravel Type</label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger id="gravel-type" className="h-11 w-full text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {GRAVEL_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Price + compaction */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="gravel-price" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Price per Ton ($)</label>
                  <NumberInput id="gravel-price" type="number" inputMode="decimal" step="1" min={0} value={priceTon || ''} onChange={(e) => setPriceTon(parseNum(e.target.value))} className="h-11 text-sm" placeholder="45" />
                </div>
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Compaction</label>
                  <Button
                    type="button"
                    variant={compaction ? 'default' : 'secondary'}
                    aria-pressed={compaction}
                    className="h-11 w-full text-xs font-semibold"
                    onClick={() => setCompaction((c) => !c)}
                  >
                    + 5% settling {compaction ? 'ON' : 'OFF'}
                  </Button>
                </div>
              </div>

              {/* Results / invalid state */}
              {calc ? (
                <>
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Tons Needed</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtNum(calc.tons, 2)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{compaction ? 'incl. 5% compaction' : 'no compaction added'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Cost</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.cost)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{fmtUSD(priceTon)} per ton</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Volume</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.volCuYd, 2)}</div>
                      <div className="text-[9px] text-muted-foreground/70">cu yd = {fmtNum(calc.cuFt, 0)} cu ft</div>
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    A <span className="font-bold text-foreground">{len} × {wid} ft</span> area at{' '}
                    <span className="font-bold text-foreground">{depthIn}″</span> deep is{' '}
                    <span className="font-bold text-foreground">{fmtNum(calc.volCuYd, 2)} cu yd</span> — at{' '}
                    <span className="font-bold text-foreground">×{calc.density} t/yd³</span> that weighs{' '}
                    <span className="font-bold text-signal">{fmtNum(calc.tons, 2)} tons</span>, costing{' '}
                    <span className="font-bold text-signal">{fmtUSD(calc.cost)}</span> delivered at {fmtUSD(priceTon)}/ton.
                  </p>
                </>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                    Enter a length, width and depth greater than zero to see tons, volume and cost. Price per ton can be zero, dimensions cannot.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc ? (
                <CompareBars
                  ariaLabel={`Bar chart: ${fmtNum(calc.volCuYd, 2)} cubic yards, ${fmtNum(calc.tons, 2)} tons and ${fmtUSD(calc.cost)} cost`}
                  rows={[
                    { label: 'Volume — cubic yards', value: calc.volCuYd, formatted: `${fmtNum(calc.volCuYd, 2)} cu yd`, color: CHART_INK },
                    { label: 'Weight — tons', value: calc.tons, formatted: `${fmtNum(calc.tons, 2)} t`, color: CHART_SIGNAL },
                    { label: 'Cost — US dollars', value: calc.cost, formatted: fmtUSD(calc.cost), color: CHART_PRIMARY },
                  ]}
                />
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Truck className="mx-auto mb-2 h-6 w-6 text-muted-foreground/50" />
                  <p className="text-[12px] text-muted-foreground">Enter valid dimensions and depth to see the volume, weight and cost comparison.</p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Different units, honestly labelled — yards measure volume, tons measure weight and dollars measure cost, so each bar reads against its own label only.
            </p>
          </div>
        </div>
      }
    />
  );
}
