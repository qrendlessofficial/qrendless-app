'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_INK, CHART_PRIMARY, CHART_MUTED, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Weight, Beaker, Sigma, Scale } from '@/components/shared/sprite-icons';

/**
 * Mass Calculator — m = ρ × V, 100% browser-based pure JS math.
 *
 * volM3   = volume × VF[unit]   (m³ 1, L 0.001, cm³ 1e-6, in³ 1.6387064e-5)
 * massKg  = volM3 × ρ           (built-in material or custom kg/m³)
 * g = kg × 1000 · lb = kg × 2.2046226218 · metric t = kg ÷ 1000
 */

interface Props {
  faqs: { q: string; a: string }[];
}

const MATERIALS = [
  { value: 'water', label: 'Water — 1,000 kg/m³', density: 1000 },
  { value: 'aluminum', label: 'Aluminium — 2,700 kg/m³', density: 2700 },
  { value: 'iron', label: 'Iron — 7,870 kg/m³', density: 7870 },
  { value: 'copper', label: 'Copper — 8,960 kg/m³', density: 8960 },
  { value: 'gold', label: 'Gold — 19,300 kg/m³', density: 19300 },
  { value: 'silver', label: 'Silver — 10,490 kg/m³', density: 10490 },
  { value: 'lead', label: 'Lead — 11,340 kg/m³', density: 11340 },
  { value: 'concrete', label: 'Concrete — 2,400 kg/m³', density: 2400 },
  { value: 'oak', label: 'Wood (oak) — 750 kg/m³', density: 750 },
  { value: 'ice', label: 'Ice — 917 kg/m³', density: 917 },
  { value: 'custom', label: 'Custom density…', density: 0 },
];

const VF: Record<string, number> = { m3: 1, L: 0.001, cm3: 1e-6, in3: 1.6387064e-5 };
const VOL_LABEL: Record<string, string> = { m3: 'm³', L: 'L', cm3: 'cm³', in3: 'in³' };

const QUICK_PICKS = [
  { value: 'water', label: 'Water' },
  { value: 'aluminum', label: 'Aluminium' },
  { value: 'gold', label: 'Gold' },
];

function fmtNum(n: number, d = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d }).format(n);
}

const HOW_IT_WORKS = [
  { icon: Beaker, title: '1. Enter the volume', desc: 'Type the amount of material and its unit — 2 m³, 2,000 L, 2,000,000 cm³ and 122,047 in³ are all the same 2 m³.' },
  { icon: Sigma, title: '2. Pick a material or custom ρ', desc: 'Choose from ten built-in densities from water (1,000) to gold (19,300 kg/m³), or override with your own value for alloys and wet stock.' },
  { icon: Scale, title: '3. Read kg, g, lb and tons', desc: 'The mass appears live in all four units at once — no re-computing when a supplier quotes pounds and your floor load is in kilograms.' },
];

export default function MassCalculatorClient({ faqs }: Props) {
  const [volVal, setVolVal] = useState<number>(2);
  const [volUnit, setVolUnit] = useState<string>('m3');
  const [material, setMaterial] = useState<string>('water');
  const [customDens, setCustomDens] = useState<number>(1000);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const vf = VF[volUnit] ?? 1;
    const rho = material === 'custom' ? customDens : MATERIALS.find((m) => m.value === material)?.density ?? 0;
    const ok = volVal > 0 && rho > 0 && isFinite(volVal) && isFinite(rho);
    if (!ok) return null;
    const volM3 = volVal * vf;
    const massKg = volM3 * rho;
    return {
      volM3,
      volL: volM3 / 0.001,
      rho,
      kg: massKg,
      g: massKg * 1000,
      lb: massKg * 2.2046226218,
      t: massKg / 1000,
    };
  }, [volVal, volUnit, material, customDens]);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Mass Calculator"
      seoTitle="Mass Calculator"
      seoDescription="Free mass calculator. Enter a volume in m³, L, cm³ or in³ with a material density (water to gold) or custom value to get mass in kg, g, lb and metric tons."
      icon={Weight}
      statusNote="100% on-device"
      tagline="Mass from volume and density, in four units at once."
      features={[
        { icon: Weight, title: 'Ten Material Densities', desc: 'Water 1,000, aluminium 2,700, iron 7,870, copper 8,960, silver 10,490, lead 11,340, gold 19,300, concrete 2,400, oak 750 and ice 917 kg/m³ — every pick re-weights the volume instantly.' },
        { icon: Beaker, title: 'Four Volume Units', desc: 'Enter cubic metres, litres, cubic centimetres or cubic inches; conversions run at full precision (1 in³ = 1.6387064e-5 m³), so a tank spec in gallons-turned-in³ still lands exact.' },
        { icon: Sigma, title: 'Custom Density Override', desc: 'Select Custom and type any kg/m³ value for alloys, wet sand, fuels or manufacturer datasheets — the four-unit outputs update live with no rounding traps.' },
        { icon: Scale, title: 'kg · g · lb · Tons Together', desc: 'Mass is shown in kilograms, grams, pounds and metric tons simultaneously — useful when a supplier quotes pounds but your floor-load limit is in kilograms.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Volume + unit */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="mass-vol" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Volume</label>
                  <NumberInput id="mass-vol" type="number" inputMode="decimal" step="0.1" min={0} value={volVal || ''} onChange={(e) => setVolVal(parseNum(e.target.value))} className="h-11 text-sm" placeholder="2" />
                </div>
                <div>
                  <label htmlFor="mass-vol-u" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Volume Unit</label>
                  <Select value={volUnit} onValueChange={setVolUnit}>
                    <SelectTrigger id="mass-vol-u" className="h-11 w-full text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="m3">m³ — cubic metres</SelectItem>
                      <SelectItem value="L">L — litres</SelectItem>
                      <SelectItem value="cm3">cm³ — cubic centimetres</SelectItem>
                      <SelectItem value="in3">in³ — cubic inches</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Material */}
              <div>
                <label htmlFor="mass-material" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Material</label>
                <Select value={material} onValueChange={setMaterial}>
                  <SelectTrigger id="mass-material" className="h-11 w-full text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MATERIALS.map((m) => (
                      <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {QUICK_PICKS.map((q) => (
                    <Button key={q.value} type="button" variant={material === q.value ? 'default' : 'secondary'} className="h-9 text-xs font-semibold" onClick={() => setMaterial(q.value)}>
                      {q.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Custom density */}
              {material === 'custom' && (
                <div>
                  <label htmlFor="mass-custom" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Custom Density (kg/m³)</label>
                  <NumberInput id="mass-custom" type="number" inputMode="decimal" step="10" min={0} value={customDens || ''} onChange={(e) => setCustomDens(parseNum(e.target.value))} className="h-11 text-sm" placeholder="1000" />
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">Type the value from your datasheet — e.g. 7,200 for cast iron or 640 for kiln-dry pine.</p>
                </div>
              )}

              {/* Results / invalid state */}
              {calc ? (
                <>
                  <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4 sm:grid-cols-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Kilograms</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtNum(calc.kg)}</div>
                      <div className="text-[9px] text-muted-foreground/70">kg</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Grams</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.g, 0)}</div>
                      <div className="text-[9px] text-muted-foreground/70">g</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Pounds</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.lb)}</div>
                      <div className="text-[9px] text-muted-foreground/70">lb</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Metric Tons</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.t)}</div>
                      <div className="text-[9px] text-muted-foreground/70">t</div>
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    <span className="font-bold text-foreground">{fmtNum(volVal)} {VOL_LABEL[volUnit]}</span> (= {fmtNum(calc.volM3, 4)} m³) of{' '}
                    <span className="font-bold text-foreground">{material === 'custom' ? `custom material at ${fmtNum(customDens, 0)} kg/m³` : MATERIALS.find((m) => m.value === material)?.label.split(' — ')[0]}</span>{' '}
                    weighs <span className="font-bold text-signal">{fmtNum(calc.kg)} kg</span> — roughly {fmtNum(calc.lb, 0)} lb or {fmtNum(calc.t)} metric tons.
                  </p>
                </>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                    Enter a volume greater than zero{material === 'custom' ? ' and a custom density greater than zero' : ''} to see the mass in kg, g, lb and tons.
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
                  ariaLabel={`Bar chart of the same mass expressed as ${fmtNum(calc.kg)} kilograms, ${fmtNum(calc.g, 0)} grams, ${fmtNum(calc.lb)} pounds and ${fmtNum(calc.t)} metric tons`}
                  rows={[
                    { label: 'Kilograms — kg', value: calc.kg, formatted: fmtNum(calc.kg), color: CHART_SIGNAL },
                    { label: 'Grams — g', value: calc.g, formatted: fmtNum(calc.g, 0), color: CHART_INK },
                    { label: 'Pounds — lb', value: calc.lb, formatted: fmtNum(calc.lb), color: CHART_PRIMARY },
                    { label: 'Metric tons — t', value: calc.t, formatted: fmtNum(calc.t), color: CHART_MUTED },
                  ]}
                />
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Weight className="mx-auto mb-2 h-6 w-6 text-muted-foreground/50" />
                  <p className="text-[12px] text-muted-foreground">Enter a valid volume and density to see the four-unit comparison.</p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Same mass, four units, honestly labelled — each bar is scaled in its own unit (1 kg = 1,000 g = 2.205 lb = 0.001 t), so bar lengths are not a physical comparison; read the numbers.
            </p>
          </div>
        </div>
      }
    />
  );
}
