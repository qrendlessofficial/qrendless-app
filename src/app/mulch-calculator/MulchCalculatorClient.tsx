'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { ChartLabel, CompareBars, CHART_INK, CHART_PRIMARY, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Leaf, Ruler, Scale, Receipt } from '@/components/shared/sprite-icons';

/**
 * Mulch Calculator — 100% browser-based pure JS math (no server, no API).
 *
 * volCuFt = bedL × bedW × (depthIn / 12)     bed volume in cubic feet
 * cuYd    = volCuFt / 27                     cubic yards
 * bags    = ceil(volCuFt / bagSize)          whole bags
 * cost    = bags × bagPrice
 */

interface Props {
  faqs: { q: string; a: string }[];
}

const DEPTH_CHIPS = [
  { d: 2, label: '2″ — light top-up' },
  { d: 3, label: '3″ — weed suppression' },
  { d: 4, label: '4″ — new beds' },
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
  { icon: Ruler, title: '1. Measure the bed', desc: 'Enter bed length and width in feet. Odd shapes: split into rectangles and use the combined area.' },
  { icon: Scale, title: '2. Choose a depth', desc: 'Tap a guidance chip — 3″ suppresses weeds around established plants, 4″ covers brand-new beds — or type any depth.' },
  { icon: Receipt, title: '3. Pick bag size and price', desc: 'Most bagged mulch is 2 cu ft at a few dollars; the calculator rounds up to whole bags and totals the cost.' },
];

export default function MulchCalculatorClient({ faqs }: Props) {
  const [bedL, setBedL] = useState<number>(20);
  const [bedW, setBedW] = useState<number>(4);
  const [depthIn, setDepthIn] = useState<number>(3);
  const [bagSize, setBagSize] = useState<number>(2);
  const [bagPrice, setBagPrice] = useState<number>(4.5);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const ok =
      bedL > 0 && bedW > 0 && depthIn > 0 && bagSize > 0 && bagPrice >= 0 &&
      isFinite(bedL + bedW + depthIn + bagSize + bagPrice);
    if (!ok) return null;
    const volCuFt = bedL * bedW * (depthIn / 12);
    const cuYd = volCuFt / 27;
    const bags = Math.ceil(volCuFt / bagSize);
    const cost = bags * bagPrice;
    const areaSqFt = bedL * bedW;
    return { volCuFt, cuYd, bags, cost, areaSqFt, costPerSqFt: areaSqFt > 0 ? cost / areaSqFt : 0 };
  }, [bedL, bedW, depthIn, bagSize, bagPrice]);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Mulch Calculator"
      seoTitle="Mulch Calculator"
      seoDescription="Free mulch calculator. Enter bed length, width, depth and bag size to get cubic feet, cubic yards, bags needed and total cost — with depth guidance chips."
      icon={Leaf}
      statusNote="100% on-device"
      tagline="Bags, volume and cost for any garden bed depth."
      features={[
        { icon: Leaf, title: 'Depth Guidance Chips', desc: 'One tap sets 2″ for a light top-up, 3″ for weed suppression around established plants, or 4″ for brand-new beds — the depths extension services actually recommend.' },
        { icon: Ruler, title: 'Any Bed, Any Bag', desc: 'Handles rectangular beds in feet and converts depth from inches automatically, then divides by whatever bag size your store sells — 1.5, 2 or 3 cu ft.' },
        { icon: Scale, title: 'Every Unit at Once', desc: 'See the same order as cubic feet, cubic yards and bag counts side by side, so you can sanity-check bulk delivery quotes against bagged prices.' },
        { icon: Receipt, title: 'Cost and Cost per Sq Ft', desc: 'Total cost is bags × price, plus cost per square foot of bed — handy when comparing a $4.50 bag against a $35 cubic-yard delivery.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Bed dimensions */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="mulch-l" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Bed Length (ft)</label>
                  <NumberInput id="mulch-l" type="number" inputMode="decimal" step="0.5" min={0} value={bedL || ''} onChange={(e) => setBedL(parseNum(e.target.value))} className="h-11 text-sm" placeholder="20" />
                </div>
                <div>
                  <label htmlFor="mulch-w" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Bed Width (ft)</label>
                  <NumberInput id="mulch-w" type="number" inputMode="decimal" step="0.5" min={0} value={bedW || ''} onChange={(e) => setBedW(parseNum(e.target.value))} className="h-11 text-sm" placeholder="4" />
                </div>
              </div>

              {/* Depth + chips */}
              <div>
                <label htmlFor="mulch-depth" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Mulch Depth (inches)</label>
                <NumberInput id="mulch-depth" type="number" inputMode="decimal" step="0.5" min={0} value={depthIn || ''} onChange={(e) => setDepthIn(parseNum(e.target.value))} className="h-11 text-sm" placeholder="3" />
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {DEPTH_CHIPS.map((c) => (
                    <Button key={c.d} type="button" variant={depthIn === c.d ? 'default' : 'secondary'} className="h-9 px-1 text-[11px] font-semibold" onClick={() => setDepthIn(c.d)}>
                      {c.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Bag size + price */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="mulch-bag" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Bag Size (cu ft)</label>
                  <NumberInput id="mulch-bag" type="number" inputMode="decimal" step="0.5" min={0} value={bagSize || ''} onChange={(e) => setBagSize(parseNum(e.target.value))} className="h-11 text-sm" placeholder="2" />
                </div>
                <div>
                  <label htmlFor="mulch-price" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Bag Price ($)</label>
                  <NumberInput id="mulch-price" type="number" inputMode="decimal" step="0.25" min={0} value={bagPrice || ''} onChange={(e) => setBagPrice(parseNum(e.target.value))} className="h-11 text-sm" placeholder="4.50" />
                </div>
              </div>

              {/* Results / invalid state */}
              {calc ? (
                <>
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Bags Needed</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtNum(calc.bags, 0)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{bagSize} cu ft each, rounded up</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Cost</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.cost)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{fmtUSD(calc.costPerSqFt)} per sq ft</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Volume</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.volCuFt, 1)}</div>
                      <div className="text-[9px] text-muted-foreground/70">cu ft = {fmtNum(calc.cuYd, 2)} cu yd</div>
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    A <span className="font-bold text-foreground">{bedL} × {bedW} ft</span> bed at{' '}
                    <span className="font-bold text-foreground">{depthIn}″</span> deep holds{' '}
                    <span className="font-bold text-foreground">{fmtNum(calc.volCuFt, 1)} cu ft</span> ({fmtNum(calc.cuYd, 2)} cu yd) — that is{' '}
                    <span className="font-bold text-signal">{fmtNum(calc.bags, 0)} bags</span> for{' '}
                    <span className="font-bold text-signal">{fmtUSD(calc.cost)}</span> at {fmtUSD(bagPrice)} per bag.
                  </p>
                </>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                    Enter a bed length, width, depth and bag size greater than zero to see bags, volume and cost. Bag price can be zero, dimensions cannot.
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
                  ariaLabel={`Bar chart: ${fmtNum(calc.volCuFt, 1)} cubic feet, ${fmtNum(calc.cuYd, 2)} cubic yards, ${calc.bags} bags of mulch`}
                  rows={[
                    { label: 'Volume — cubic feet', value: calc.volCuFt, formatted: `${fmtNum(calc.volCuFt, 1)} cu ft`, color: CHART_INK },
                    { label: 'Volume — cubic yards', value: calc.cuYd, formatted: `${fmtNum(calc.cuYd, 2)} cu yd`, color: CHART_PRIMARY },
                    { label: `Bags — × ${bagSize} cu ft each`, value: calc.bags, formatted: `${fmtNum(calc.bags, 0)} bags`, color: CHART_SIGNAL },
                  ]}
                />
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Leaf className="mx-auto mb-2 h-6 w-6 text-muted-foreground/50" />
                  <p className="text-[12px] text-muted-foreground">Enter valid bed dimensions and depth to see the volume comparison.</p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Different units, honestly labelled — 1 cu yd = 27 cu ft and bags add their own packaging, so read each bar against its own label, not against the others.
            </p>
          </div>
        </div>
      }
    />
  );
}
