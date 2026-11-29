'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_PRIMARY, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Beaker, Scale, Sigma, Ruler } from '@/components/shared/sprite-icons';

/**
 * Density Calculator — ρ = m ÷ V solver, 100% pure JS on-device.
 *
 * Internals convert to grams and cm³:
 *   grams = mass × MF[unit]        (g 1, kg 1000, lb 453.59237)
 *   cm³   = volume × VF[unit]      (cm³ 1, L 1000, m³ 1e6, in³ 16.387064)
 *   density mode: ρ_gc = grams ÷ cm³
 *   mass mode:    m = ρ_gc × cm³
 *   volume mode:  V = grams ÷ ρ_gc
 * Display converts back: ρ_u = ρ_gc × VF ÷ MF (auto-composed unit, e.g. kg/L).
 * Water reference: 1 g/cm³ — sample sinks when denser, floats when lighter.
 */

interface Props {
  faqs: { q: string; a: string }[];
}

const MF: Record<string, number> = { g: 1, kg: 1000, lb: 453.59237 };
const VF: Record<string, number> = { cm3: 1, L: 1000, m3: 1e6, in3: 16.387064 };
const MASS_LABEL: Record<string, string> = { g: 'g', kg: 'kg', lb: 'lb' };
const VOL_LABEL: Record<string, string> = { cm3: 'cm³', L: 'L', m3: 'm³', in3: 'in³' };

const MATERIAL_REF = [
  { name: 'Aluminium', value: '2.70 g/cm³' },
  { name: 'Iron / steel', value: '7.87 g/cm³' },
  { name: 'Gold', value: '19.30 g/cm³' },
  { name: 'Wood (dry)', value: '0.4–0.8 g/cm³' },
  { name: 'Ice', value: '0.92 g/cm³' },
];

function fmtNum(n: number, d = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d }).format(n);
}

const HOW_IT_WORKS = [
  { icon: Scale, title: '1. Pick what to solve', desc: 'Choose density, mass or volume — switching modes loads a worked example (500 g, 250 cm³, 2 g/cm³) so results are never blank.' },
  { icon: Sigma, title: '2. Enter any two values', desc: 'Type the two knowns and pick their units; the third value is solved live from ρ = m ÷ V and its rearrangements.' },
  { icon: Ruler, title: '3. Compare with water', desc: 'Read the float-or-sink verdict against water at 1 g/cm³, and benchmark the number against aluminium, iron, gold, wood and ice.' },
];

export default function DensityCalculatorClient({ faqs }: Props) {
  const [solve, setSolve] = useState<string>('density');
  const [massVal, setMassVal] = useState<number>(500);
  const [massUnit, setMassUnit] = useState<string>('g');
  const [volVal, setVolVal] = useState<number>(250);
  const [volUnit, setVolUnit] = useState<string>('cm3');
  const [densVal, setDensVal] = useState<number>(2);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  // Switching solve mode loads the spec's worked example for that mode.
  const changeSolve = (v: string) => {
    setSolve(v);
    setMassVal(500);
    setVolVal(250);
    setDensVal(2);
  };

  const calc = useMemo(() => {
    const mf = MF[massUnit] ?? 1;
    const vf = VF[volUnit] ?? 1;
    if (massVal < 0 || volVal < 0 || densVal < 0 || !isFinite(massVal + volVal + densVal)) {
      return { invalid: 'Enter non-negative numbers for mass, volume and density.', rhoGC: null, outGrams: null, outCm3: null, mf, vf };
    }
    const grams = massVal * mf;
    const cm3 = volVal * vf;
    const rhoInputGC = densVal * mf / vf;
    let rhoGC: number | null = null;
    let outGrams: number | null = null;
    let outCm3: number | null = null;
    let invalid = '';
    if (solve === 'density') {
      if (cm3 <= 0) invalid = 'Volume must be greater than zero to solve for density.';
      else { rhoGC = grams / cm3; outGrams = grams; outCm3 = cm3; }
    } else if (solve === 'mass') {
      if (rhoInputGC <= 0) invalid = 'Density must be greater than zero to solve for mass.';
      else { rhoGC = rhoInputGC; outGrams = cm3 * rhoInputGC; outCm3 = cm3; }
    } else {
      if (rhoInputGC <= 0) invalid = 'Density must be greater than zero to solve for volume.';
      else { rhoGC = rhoInputGC; outGrams = grams; outCm3 = grams / rhoInputGC; }
    }
    return { invalid, rhoGC, outGrams, outCm3, mf, vf };
  }, [solve, massVal, massUnit, volVal, volUnit, densVal]);

  const mf = calc.mf;
  const vf = calc.vf;
  const composedUnit = `${MASS_LABEL[massUnit]}/${VOL_LABEL[volUnit]}`;
  const rhoDisp = calc.rhoGC !== null && isFinite(calc.rhoGC) ? calc.rhoGC * vf / mf : null;
  const massDisp = calc.outGrams !== null && isFinite(calc.outGrams) ? calc.outGrams / mf : null;
  const volDisp = calc.outCm3 !== null && isFinite(calc.outCm3) ? calc.outCm3 / vf : null;

  const verdict: 'floats' | 'sinks' | 'neutral' | null =
    calc.rhoGC !== null && isFinite(calc.rhoGC) && calc.rhoGC > 0
      ? calc.rhoGC > 1.005 ? 'sinks' : calc.rhoGC < 0.995 ? 'floats' : 'neutral'
      : null;

  const solvedClass = (field: 'density' | 'mass' | 'volume') =>
    solve === field ? 'text-signal' : 'text-foreground';
  const solvedSub = (field: 'density' | 'mass' | 'volume') =>
    solve === field ? 'solved from your inputs' : 'from your inputs';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Density Calculator"
      seoTitle="Density Calculator"
      seoDescription="Free density calculator. Solve density, mass or volume from any two values in g/kg/lb and cm³/L/m³/in³ — with a water float-or-sink check and material reference table."
      icon={Beaker}
      statusNote="100% on-device"
      tagline="Solve ρ = m ÷ V in any unit mix, then float-test it."
      features={[
        { icon: Beaker, title: 'Solve Any Two of Three', desc: 'Pick density, mass or volume as the unknown — the other two inputs drive the answer live. Switching modes loads a worked example so the math is always visible.' },
        { icon: Scale, title: 'Twelve Unit Combinations', desc: 'Mass in g, kg or lb against volume in cm³, L, m³ or in³ — the density unit is auto-composed (kg/L, g/in³, lb/m³…) and conversions run at full precision internally.' },
        { icon: Sigma, title: 'Float-or-Sink Verdict', desc: 'Every result is compared to water at 1 g/cm³ (≡ 1 kg/L ≡ 1,000 kg/m³): denser sinks, lighter floats — a one-glance sanity check on the number you just computed.' },
        { icon: Ruler, title: 'Material Reference Table', desc: 'Benchmarks built in: aluminium 2.70, iron 7.87, gold 19.30, dry wood 0.4–0.8, ice 0.92 g/cm³ — enough to identify an unknown metal at a glance.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Solve for */}
              <div>
                <label htmlFor="dens-solve" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Solve For</label>
                <Select value={solve} onValueChange={changeSolve}>
                  <SelectTrigger id="dens-solve" className="h-11 w-full text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="density">Density — ρ = m ÷ V</SelectItem>
                    <SelectItem value="mass">Mass — m = ρ × V</SelectItem>
                    <SelectItem value="volume">Volume — V = m ÷ ρ</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Mass input (known) */}
              {solve !== 'mass' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="dens-mass" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Mass</label>
                    <NumberInput id="dens-mass" type="number" inputMode="decimal" step="1" min={0} value={massVal || ''} onChange={(e) => setMassVal(parseNum(e.target.value))} className="h-11 text-sm" placeholder="500" />
                  </div>
                  <div>
                    <label htmlFor="dens-mass-u" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Mass Unit</label>
                    <Select value={massUnit} onValueChange={setMassUnit}>
                      <SelectTrigger id="dens-mass-u" className="h-11 w-full text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="g">g — grams</SelectItem>
                        <SelectItem value="kg">kg — kilograms</SelectItem>
                        <SelectItem value="lb">lb — pounds</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* Volume input (known) */}
              {solve !== 'volume' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="dens-vol" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Volume</label>
                    <NumberInput id="dens-vol" type="number" inputMode="decimal" step="1" min={0} value={volVal || ''} onChange={(e) => setVolVal(parseNum(e.target.value))} className="h-11 text-sm" placeholder="250" />
                  </div>
                  <div>
                    <label htmlFor="dens-vol-u" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Volume Unit</label>
                    <Select value={volUnit} onValueChange={setVolUnit}>
                      <SelectTrigger id="dens-vol-u" className="h-11 w-full text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cm3">cm³ — cubic centimetres</SelectItem>
                        <SelectItem value="L">L — litres</SelectItem>
                        <SelectItem value="m3">m³ — cubic metres</SelectItem>
                        <SelectItem value="in3">in³ — cubic inches</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* Density input (known) + water chip */}
              {solve !== 'density' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="dens-rho" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Density ({composedUnit})</label>
                    <Button type="button" variant="secondary" size="sm" className="h-7 px-2.5 text-[10px] font-semibold" onClick={() => setDensVal(vf / mf)}>
                      Water = 1 g/cm³
                    </Button>
                  </div>
                  <NumberInput id="dens-rho" type="number" inputMode="decimal" step="0.1" min={0} value={densVal || ''} onChange={(e) => setDensVal(parseNum(e.target.value))} className="h-11 text-sm" placeholder="2" />
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">The unit is composed from your picks above — water’s chip loads 1 g/cm³ expressed as {composedUnit}.</p>
                </div>
              )}

              {/* Results / invalid state */}
              {!calc.invalid && calc.rhoGC !== null ? (
                <>
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Density</div>
                      <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold ${solvedClass('density')} tabular-nums`}>{rhoDisp !== null ? fmtNum(rhoDisp) : '—'}</div>
                      <div className="text-[9px] text-muted-foreground/70">{solvedSub('density')} · {composedUnit}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Mass</div>
                      <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold ${solvedClass('mass')} tabular-nums`}>{massDisp !== null ? fmtNum(massDisp) : '—'}</div>
                      <div className="text-[9px] text-muted-foreground/70">{solvedSub('mass')} · {MASS_LABEL[massUnit]}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Volume</div>
                      <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold ${solvedClass('volume')} tabular-nums`}>{volDisp !== null ? fmtNum(volDisp) : '—'}</div>
                      <div className="text-[9px] text-muted-foreground/70">{solvedSub('volume')} · {VOL_LABEL[volUnit]}</div>
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {rhoDisp !== null && (
                      <>
                        Your sample is <span className="font-bold text-signal">{fmtNum(calc.rhoGC ?? 0)} g/cm³</span> —{' '}
                        {verdict === 'sinks' && <>denser than water at 1 g/cm³, so it <span className="font-bold text-signal">sinks</span>.</>}
                        {verdict === 'floats' && <>lighter than water at 1 g/cm³, so it <span className="font-bold text-signal">floats</span>.</>}
                        {verdict === 'neutral' && <>right at water’s 1 g/cm³ — effectively <span className="font-bold text-signal">neutral buoyancy</span>.</>}
                        {' '}Compare with aluminium 2.70, iron 7.87 or gold 19.30 g/cm³ below.
                      </>
                    )}
                  </p>

                  {/* Material reference card */}
                  <div className="rounded-lg border border-border/60 bg-muted/30 p-3.5">
                    <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Material Reference (g/cm³)</div>
                    <dl className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {MATERIAL_REF.map((m) => (
                        <div key={m.name} className="flex items-baseline justify-between gap-2 text-[11px]">
                          <dt className="text-muted-foreground">{m.name}</dt>
                          <dd className="font-mono font-bold tabular-nums text-foreground">{m.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-semibold leading-relaxed text-red-500">{calc.invalid}</p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc.rhoGC !== null && isFinite(calc.rhoGC) ? (
                <CompareBars
                  ariaLabel={`Bar chart comparing sample density ${fmtNum(calc.rhoGC)} g/cm³ against water at 1 g/cm³`}
                  rows={[
                    { label: 'Your sample — g/cm³', value: calc.rhoGC, formatted: fmtNum(calc.rhoGC), color: CHART_SIGNAL },
                    { label: 'Water — g/cm³', value: 1, formatted: '1.00', color: CHART_PRIMARY },
                  ]}
                />
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Beaker className="mx-auto mb-2 h-6 w-6 text-muted-foreground/50" />
                  <p className="text-[12px] text-muted-foreground">Enter valid values to compare your sample against water.</p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars are both in g/cm³, so the verdict is direct: a taller bar than water sinks, a shorter one floats.
            </p>
          </div>
        </div>
      }
    />
  );
}
