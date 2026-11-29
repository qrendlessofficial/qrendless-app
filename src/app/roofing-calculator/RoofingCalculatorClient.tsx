'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { HardHat, Home, Ruler, Receipt } from '@/components/shared/sprite-icons';

/**
 * Roofing Calculator — gable-roof shingle quantity + cost estimate.
 *
 * footPrint     = houseLength × houseWidth
 * pitchFactor   = √(rise² + 12²) / 12     (hypotenuse per 12 in of run)
 * roofArea      = footPrint × pitchFactor — the footprint is the combined plan
 *                 area of BOTH slopes, so one pitch factor covers the two slopes
 * squares       = roofArea / 100          (1 square = 100 sqft)
 * areaWithWaste = roofArea × (1 + waste / 100)
 * squaresWaste  = areaWithWaste / 100
 * bundles       = ceil(areaWithWaste / bundleCoverage)
 * cost          = squaresWaste × pricePerSquare   (price optional → em dash)
 */

const PITCHES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

function pitchDegrees(rise: number): number {
  return (Math.atan(rise / 12) * 180) / Math.PI;
}

function fmtUSD(n: number): string {
  if (!isFinite(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

interface Props {
  faqs: { q: string; a: string }[];
}

export default function RoofingCalculatorClient({ faqs }: Props) {
  const [length, setLength] = useState(40);
  const [width, setWidth] = useState(25);
  const [pitch, setPitch] = useState('6');
  const [bundleCoverage, setBundleCoverage] = useState(33);
  const [waste, setWaste] = useState(10);
  const [pricePerSquare, setPricePerSquare] = useState(450);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    if (!isFinite(length) || !isFinite(width) || length <= 0 || width <= 0) return null;
    const rise = parseFloat(pitch);
    if (!isFinite(rise) || rise <= 0) return null;
    const footPrint = length * width;
    const pitchFactor = Math.sqrt(rise * rise + 144) / 12;
    const roofArea = footPrint * pitchFactor;
    const squares = roofArea / 100;
    const wasteMult = 1 + Math.max(0, waste) / 100;
    const areaWithWaste = roofArea * wasteMult;
    const squaresWaste = areaWithWaste / 100;
    const bundles = bundleCoverage > 0 ? Math.ceil(areaWithWaste / bundleCoverage) : null;
    const cost = pricePerSquare > 0 ? squaresWaste * pricePerSquare : null;
    return { rise, footPrint, pitchFactor, roofArea, squares, areaWithWaste, squaresWaste, bundles, cost };
  }, [length, width, pitch, bundleCoverage, waste, pricePerSquare]);

  const selectCls = 'h-11 w-full text-sm';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Roofing Calculator"
      seoTitle="Roofing Calculator"
      seoDescription="Sloped roof area from footprint and pitch, then squares, shingle bundles with waste, and material cost per square."
      icon={HardHat}
      statusNote="100% on-device"
      tagline="Shingle squares, bundles, and cost from footprint and pitch."
      features={[
        {
          icon: HardHat,
          title: 'Every Pitch from 2/12 to 12/12',
          desc: 'Pick the rise-per-12 and the equivalent angle in degrees is shown inline — the pitch factor converts flat plan area into true sloped area automatically.',
        },
        {
          icon: Home,
          title: 'Plan-Area Method',
          desc: 'One multiplication covers both roof slopes because the footprint is already their combined plan area — fewer inputs and fewer chances to double-count a slope.',
        },
        {
          icon: Ruler,
          title: 'Waste + Bundle Math',
          desc: 'Adds your waste allowance (10% default), then rounds up to whole shingle bundles at your coverage — 33 sqft per bundle is the 3-tab standard.',
        },
        {
          icon: Receipt,
          title: 'Optional Cost Estimate',
          desc: 'Enter a price per square ($450 default) to see material cost instantly, or leave it blank for a pure quantity estimate that matches any supplier quote.',
        },
      ]}
      faqs={faqs}
      howItWorks={[
        {
          icon: Home,
          title: '1. Measure the House',
          desc: 'Enter building length and width at the roof line, outside the walls. The footprint is the plan area shared by both slopes of a gable roof.',
        },
        {
          icon: Ruler,
          title: '2. Pick Pitch and Coverage',
          desc: 'Choose the roof pitch, your shingle bundle coverage, and a waste allowance sized to the roof complexity — 10% for simple, 15%+ for cut-up roofs.',
        },
        {
          icon: Receipt,
          title: '3. Get Squares, Bundles, Cost',
          desc: 'Read the sloped area in squares, the whole bundles to order, and — with a price per square entered — the estimated material cost.',
        },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rf-len" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    House Length (ft)
                  </label>
                  <NumberInput
                    id="rf-len"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    step="0.5"
                    value={length || ''}
                    onChange={(e) => setLength(parseNum(e.target.value))}
                    className={selectCls}
                  />
                </div>
                <div>
                  <label htmlFor="rf-wid" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    House Width (ft)
                  </label>
                  <NumberInput
                    id="rf-wid"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    step="0.5"
                    value={width || ''}
                    onChange={(e) => setWidth(parseNum(e.target.value))}
                    className={selectCls}
                  />
                </div>
              </div>

              <div>
                <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Roof Pitch (rise per 12)</label>
                <Select value={pitch} onValueChange={setPitch}>
                  <SelectTrigger className={selectCls} aria-label="Roof pitch rise per 12 inches">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PITCHES.map((p) => (
                      <SelectItem key={p} value={String(p)}>
                        {p}/12 · {pitchDegrees(p).toFixed(1)}°
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rf-bundle" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Bundle Coverage (sqft)
                  </label>
                  <NumberInput
                    id="rf-bundle"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    step="0.5"
                    value={bundleCoverage || ''}
                    onChange={(e) => setBundleCoverage(parseNum(e.target.value))}
                    className={selectCls}
                  />
                </div>
                <div>
                  <label htmlFor="rf-waste" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Waste (%)
                  </label>
                  <NumberInput
                    id="rf-waste"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={50}
                    step="1"
                    value={waste || ''}
                    onChange={(e) => setWaste(Math.max(0, parseNum(e.target.value)))}
                    className={selectCls}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="rf-price" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Price per Square ($) — optional
                </label>
                <NumberInput
                  id="rf-price"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="10"
                  value={pricePerSquare || ''}
                  onChange={(e) => setPricePerSquare(parseNum(e.target.value))}
                  className={selectCls}
                  placeholder="450"
                />
              </div>

              {!calc && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Home className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter a house length and width above 0 to estimate the roof.</p>
                </div>
              )}

              {calc && (
                <>
                  {/* Primary cost card */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Estimated Material Cost</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none">
                      {calc.cost != null ? fmtUSD(calc.cost) : '—'}
                    </div>
                    <div className="mt-1.5 text-[11px] text-muted-foreground">
                      {calc.cost != null
                        ? `${calc.squaresWaste.toFixed(2)} squares incl. waste × ${fmtUSD(pricePerSquare)}`
                        : 'Enter a price per square to estimate material cost'}
                    </div>
                  </div>

                  {/* Stat grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <Home className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Footprint</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.footPrint.toLocaleString()} sqft</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <Ruler className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Roof Area</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.roofArea.toLocaleString(undefined, { maximumFractionDigits: 0 })} sqft</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <HardHat className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Squares incl. Waste</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.squaresWaste.toFixed(2)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <Receipt className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Bundles Needed</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{calc.bundles != null ? calc.bundles : '—'}</div>
                    </div>
                  </div>

                  {/* Summary */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Model: roof area = <span className="font-bold text-foreground">footprint × pitch factor</span>, where pitch factor ={' '}
                    <span className="font-bold text-foreground">√(rise² + 12²) ÷ 12 = {calc.pitchFactor.toFixed(4)}</span> for a{' '}
                    {calc.rise}/12 pitch. Because the footprint is the combined plan area of both slopes, one factor accounts for both —{' '}
                    <span className="font-bold text-foreground">{calc.footPrint.toLocaleString()} sqft</span> becomes{' '}
                    <span className="font-bold text-signal">{calc.roofArea.toFixed(0)} sqft</span> of shingled surface. With {waste}% waste that is{' '}
                    <span className="font-bold text-foreground">{calc.squaresWaste.toFixed(2)} squares</span>
                    {calc.bundles != null ? (
                      <>
                        , or <span className="font-bold text-signal">{calc.bundles} bundles</span> rounded up at {bundleCoverage} sqft each.
                      </>
                    ) : (
                      <> — set bundle coverage above 0 to get whole bundles.</>
                    )}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live comparison bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc ? (
                <CompareBars
                  ariaLabel={`Area comparison: footprint ${calc.footPrint} square feet, sloped roof area ${Math.round(calc.roofArea)} square feet, area with waste ${Math.round(calc.areaWithWaste)} square feet`}
                  rows={[
                    { label: 'Footprint (plan area)', value: calc.footPrint, formatted: `${calc.footPrint.toLocaleString()} sqft`, color: CHART_MUTED },
                    { label: 'Roof Area (sloped)', value: calc.roofArea, formatted: `${calc.roofArea.toFixed(0)} sqft`, color: CHART_PRIMARY },
                    { label: 'Roof Area + Waste', value: calc.areaWithWaste, formatted: `${calc.areaWithWaste.toFixed(0)} sqft`, color: CHART_SIGNAL },
                  ]}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                  Enter the house dimensions to plot footprint, sloped roof area, and the waste-adjusted area.
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit inputs — bars show how pitch and waste grow the area beyond the flat footprint.
            </p>
          </div>
        </div>
      }
    />
  );
}
