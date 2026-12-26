'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { Thermometer, Home, Sun, Scale } from '@/components/shared/sprite-icons';

/**
 * BTU Calculator — air-conditioner sizing for a single room.
 *
 * base        = floorArea × 20 BTU/sqft            (rule of thumb at an 8 ft ceiling)
 * adjusted    = base × (ceilingHeight / 8) × insulation × sun × climate
 *               insulation : poor ×1.15 · good ×1.00 · excellent ×0.90
 *               sun        : very sunny ×1.10 · average ×1.00 · shaded ×0.90
 *               climate    : hot ×1.10 · average ×1.00 · cold ×0.90
 * final BTU   = adjusted + 600 × max(0, occupants − 2) + (kitchen ? 4000 : 0)
 * recommended = smallest standard size ≥ final (5,000 … 24,000 BTU; above that
 *               the tool advises multiple units / a mini-split)
 */

const STANDARD_SIZES = [5000, 6000, 7000, 8000, 10000, 12000, 14000, 18000, 24000];

const INSULATION_MULT: Record<string, number> = { poor: 1.15, good: 1, excellent: 0.9 };
const SUN_MULT: Record<string, number> = { shaded: 0.9, average: 1, sunny: 1.1 };
const CLIMATE_MULT: Record<string, number> = { hot: 1.1, average: 1, cold: 0.9 };

const INSULATION_LABEL: Record<string, string> = { poor: 'Poor', good: 'Good', excellent: 'Excellent' };
const SUN_LABEL: Record<string, string> = { shaded: 'Shaded', average: 'Average', sunny: 'Very Sunny' };
const CLIMATE_LABEL: Record<string, string> = { hot: 'Hot (+10%)', average: 'Average (±0%)', cold: 'Cold (−10%)' };

interface Props {
  faqs: { q: string; a: string }[];
}

export default function BtuCalculatorClient({ faqs }: Props) {
  const [length, setLength] = useState(20);
  const [width, setWidth] = useState(15);
  const [height, setHeight] = useState(8);
  const [insulation, setInsulation] = useState('good');
  const [sun, setSun] = useState('average');
  const [climate, setClimate] = useState('average');
  const [occupants, setOccupants] = useState(2);
  const [kitchen, setKitchen] = useState(false);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    if (!isFinite(length) || !isFinite(width) || !isFinite(height) || length <= 0 || width <= 0 || height <= 0) return null;
    const area = length * width;
    const base = area * 20;
    const ceilMult = height / 8;
    const insMult = INSULATION_MULT[insulation] ?? 1;
    const sunMult = SUN_MULT[sun] ?? 1;
    const cliMult = CLIMATE_MULT[climate] ?? 1;
    const adjusted = base * ceilMult * insMult * sunMult * cliMult;
    const extraPeople = Math.max(0, Math.floor(occupants) - 2);
    const peopleBtu = extraPeople * 600;
    const kitchenBtu = kitchen ? 4000 : 0;
    const finalBtu = adjusted + peopleBtu + kitchenBtu;
    const recommended = STANDARD_SIZES.find((s) => s >= finalBtu) ?? null;
    return { area, base, ceilMult, insMult, sunMult, cliMult, adjusted, extraPeople, peopleBtu, kitchenBtu, finalBtu, recommended };
  }, [length, width, height, insulation, sun, climate, occupants, kitchen]);

  const selectCls = 'h-11 w-full text-sm';
  const fmtInt = (n: number) => Math.round(n).toLocaleString();

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="BTU Calculator"
      seoTitle="BTU Calculator"
      seoDescription="Size an air conditioner by room area, ceiling height, insulation, sun, climate, and occupants — rounded to standard unit sizes."
      icon={Thermometer}
      statusNote="100% on-device"
      tagline="Air-conditioner BTU sizing from room dimensions and real conditions."
      features={[
        {
          icon: Thermometer,
          title: 'Climate-Aware Output',
          desc: 'Hot climates add 10% and cold climates subtract 10% from the cooling load before the unit size is picked — a nod to the maps where the same bedroom needs different cooling.',
        },
        {
          icon: Home,
          title: 'Room-Dimension Base',
          desc: 'Length × width × 20 BTU/sqft, then a ceiling multiplier (height ÷ 8) so tall lofts and converted attics get honest sizing instead of a flat-area guess.',
        },
        {
          icon: Sun,
          title: 'Insulation, Sun & People',
          desc: 'Insulation shifts the load ×0.9–1.15, sun exposure ×0.9–1.1, and every occupant beyond two adds 600 BTU — plus a 4,000 BTU kitchen toggle for cooking heat.',
        },
        {
          icon: Scale,
          title: 'Real Unit Sizes',
          desc: 'The final load is rounded UP to the closest standard window-unit size from 5,000 to 24,000 BTU — never down — with a multiple-units note past 24,000.',
        },
      ]}
      faqs={faqs}
      howItWorks={[
        {
          icon: Home,
          title: '1. Measure the Room',
          desc: 'Enter length, width, and ceiling height in feet. The base load is area × 20 BTU with the ceiling correction applied automatically.',
        },
        {
          icon: Sun,
          title: '2. Set the Conditions',
          desc: 'Pick insulation quality, sun exposure, climate, and occupant count. Toggle the kitchen option if the AC also covers cooking appliances.',
        },
        {
          icon: Scale,
          title: '3. Read the Recommendation',
          desc: 'The breakdown table shows every multiplier in order, and the big card names the standard unit size to buy — no guessing at the store.',
        },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="btu-len" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Length (ft)
                  </label>
                  <NumberInput
                    id="btu-len"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    step="0.5"
                    value={length || ''}
                    onChange={(e) => setLength(parseNum(e.target.value))}
                    className="h-11 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="btu-wid" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Width (ft)
                  </label>
                  <NumberInput
                    id="btu-wid"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    step="0.5"
                    value={width || ''}
                    onChange={(e) => setWidth(parseNum(e.target.value))}
                    className="h-11 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="btu-hgt" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Ceiling (ft)
                  </label>
                  <NumberInput
                    id="btu-hgt"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    step="0.5"
                    value={height || ''}
                    onChange={(e) => setHeight(parseNum(e.target.value))}
                    className="h-11 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Insulation</label>
                  <Select value={insulation} onValueChange={setInsulation}>
                    <SelectTrigger className={selectCls} aria-label="Insulation quality">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="poor">Poor (×1.15)</SelectItem>
                      <SelectItem value="good">Good (×1.00)</SelectItem>
                      <SelectItem value="excellent">Excellent (×0.90)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Sun Exposure</label>
                  <Select value={sun} onValueChange={setSun}>
                    <SelectTrigger className={selectCls} aria-label="Sun exposure">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="shaded">Shaded (×0.90)</SelectItem>
                      <SelectItem value="average">Average (×1.00)</SelectItem>
                      <SelectItem value="sunny">Very Sunny (×1.10)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Climate</label>
                  <Select value={climate} onValueChange={setClimate}>
                    <SelectTrigger className={selectCls} aria-label="Climate adjustment">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hot">Hot (+10%)</SelectItem>
                      <SelectItem value="average">Average (±0%)</SelectItem>
                      <SelectItem value="cold">Cold (−10%)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label htmlFor="btu-occ" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Occupants
                  </label>
                  <NumberInput
                    id="btu-occ"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step="1"
                    value={occupants || ''}
                    onChange={(e) => setOccupants(Math.max(0, Math.floor(parseNum(e.target.value))))}
                    className="h-11 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold text-foreground">Kitchen in the cooled space</div>
                  <div className="text-[11px] leading-relaxed text-muted-foreground">Adds 4,000 BTU for stove, oven, and appliance heat.</div>
                </div>
                <Switch checked={kitchen} onCheckedChange={(v) => setKitchen(v === true)} aria-label="Include kitchen appliance heat" />
              </div>

              {!calc && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Thermometer className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter a room length, width, and ceiling height above 0 to size the unit.</p>
                </div>
              )}

              {calc && (
                <>
                  {/* Primary recommendation */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Recommended AC Size</div>
                    {calc.recommended ? (
                      <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none">{calc.recommended.toLocaleString()} BTU</div>
                    ) : (
                      <div className="text-2xl sm:text-3xl font-bold font-mono text-signal leading-tight">24,000+ BTU</div>
                    )}
                    <div className="mt-1.5 text-[11px] text-muted-foreground">
                      {calc.recommended
                        ? `Standard size at or above the ${fmtInt(calc.finalBtu)} BTU load`
                        : 'Above the largest standard single unit — use two units or a mini-split'}
                    </div>
                  </div>

                  {/* Stat grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <Home className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Floor Area</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtInt(calc.area)} sqft</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <Thermometer className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Base BTU</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtInt(calc.base)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <Scale className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Final BTU</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtInt(calc.finalBtu)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <Sun className="h-3.5 w-3.5 text-muted-foreground mb-1" aria-hidden="true" />
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Extra Load</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtInt(calc.peopleBtu + calc.kitchenBtu)}</div>
                    </div>
                  </div>

                  {/* Adjustments breakdown table */}
                  <div>
                    <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Adjustment Breakdown</div>
                    <div className="overflow-x-auto rounded-lg border border-border/40">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="h-9 text-[10px] uppercase tracking-wider">Factor</TableHead>
                            <TableHead className="h-9 text-right text-[10px] uppercase tracking-wider">Effect</TableHead>
                            <TableHead className="h-9 text-right text-[10px] uppercase tracking-wider">Value</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          <TableRow>
                            <TableCell className="py-2 text-[12px]">Floor area</TableCell>
                            <TableCell className="py-2 text-right text-[12px] text-muted-foreground">{length} × {width} ft</TableCell>
                            <TableCell className="py-2 text-right text-[12px] font-semibold tabular-nums">{fmtInt(calc.area)} sqft</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="py-2 text-[12px]">Base load</TableCell>
                            <TableCell className="py-2 text-right text-[12px] text-muted-foreground">area × 20 BTU</TableCell>
                            <TableCell className="py-2 text-right text-[12px] font-semibold tabular-nums">{fmtInt(calc.base)} BTU</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="py-2 text-[12px]">Ceiling height</TableCell>
                            <TableCell className="py-2 text-right text-[12px] text-muted-foreground">{height} ft ÷ 8 ft</TableCell>
                            <TableCell className="py-2 text-right text-[12px] font-semibold tabular-nums">× {calc.ceilMult.toFixed(2)}</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="py-2 text-[12px]">Insulation</TableCell>
                            <TableCell className="py-2 text-right text-[12px] text-muted-foreground">{INSULATION_LABEL[insulation]}</TableCell>
                            <TableCell className="py-2 text-right text-[12px] font-semibold tabular-nums">× {calc.insMult.toFixed(2)}</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="py-2 text-[12px]">Sun exposure</TableCell>
                            <TableCell className="py-2 text-right text-[12px] text-muted-foreground">{SUN_LABEL[sun]}</TableCell>
                            <TableCell className="py-2 text-right text-[12px] font-semibold tabular-nums">× {calc.sunMult.toFixed(2)}</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="py-2 text-[12px]">Climate</TableCell>
                            <TableCell className="py-2 text-right text-[12px] text-muted-foreground">{CLIMATE_LABEL[climate]}</TableCell>
                            <TableCell className="py-2 text-right text-[12px] font-semibold tabular-nums">× {calc.cliMult.toFixed(2)}</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="py-2 text-[12px]">Occupants</TableCell>
                            <TableCell className="py-2 text-right text-[12px] text-muted-foreground">
                              {calc.extraPeople > 0 ? `${calc.extraPeople} beyond 2 × 600` : '2 or fewer — no extra'}
                            </TableCell>
                            <TableCell className="py-2 text-right text-[12px] font-semibold tabular-nums">+{fmtInt(calc.peopleBtu)}</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="py-2 text-[12px]">Kitchen</TableCell>
                            <TableCell className="py-2 text-right text-[12px] text-muted-foreground">{kitchen ? 'Appliance heat' : 'Not included'}</TableCell>
                            <TableCell className="py-2 text-right text-[12px] font-semibold tabular-nums">+{fmtInt(calc.kitchenBtu)}</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="py-2 text-[12px] font-bold">Final load</TableCell>
                            <TableCell className="py-2 text-right text-[12px] text-muted-foreground">after all adjustments</TableCell>
                            <TableCell className="py-2 text-right text-[12px] font-bold tabular-nums text-signal">{fmtInt(calc.finalBtu)} BTU</TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    A <span className="font-bold text-foreground">{fmtInt(calc.area)} sqft</span> room starts at{' '}
                    <span className="font-bold text-foreground">{fmtInt(calc.base)} BTU</span>; adjustments bring it to{' '}
                    <span className="font-bold text-signal">{fmtInt(calc.finalBtu)} BTU</span>, matched to a{' '}
                    <span className="font-bold text-foreground">{calc.recommended ? `${calc.recommended.toLocaleString()} BTU` : '24,000+ BTU (multi-unit)'} </span>
                    unit.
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
                  ariaLabel={`BTU comparison: base ${Math.round(calc.base)}, after adjustments ${Math.round(calc.finalBtu)}, recommended unit ${calc.recommended ?? 'multiple units'}`}
                  rows={[
                    { label: 'Base BTU (area × 20)', value: calc.base, formatted: fmtInt(calc.base), color: CHART_MUTED },
                    { label: 'After Adjustments', value: calc.adjusted, formatted: fmtInt(calc.adjusted), color: CHART_PRIMARY },
                    { label: 'Final BTU Needed', value: calc.finalBtu, formatted: fmtInt(calc.finalBtu), color: CHART_SIGNAL },
                  ]}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                  Enter room dimensions to plot the base load against the adjusted and final BTU figures.
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit inputs — bars compare the bare base load with the fully adjusted requirement.
            </p>
          </div>
        </div>
      }
    />
  );
}
