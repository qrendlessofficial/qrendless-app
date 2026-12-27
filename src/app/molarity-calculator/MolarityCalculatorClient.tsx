'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { FlaskConical, Beaker, Sigma, Scale } from '@/components/shared/sprite-icons';

/**
 * Molarity Calculator — three solution-prep modes.
 *   Molarity from mass: M = mass ÷ (MM × V)      n = mass ÷ MM
 *   Mass from molarity: mass = M × MM × V        n = M × V
 *   Dilution (moles conserved): M1 × V1 = M2 × V2 → V2 = M1·V1 ÷ M2, water = V2 − V1
 * Volumes accepted in L or mL (mL ÷ 1000 → L).
 */

type Mode = 'molarity' | 'mass' | 'dilution';

interface Props { faqs: { q: string; a: string }[] }

function fmtNum(n: number, d = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
}

const HOW_IT_WORKS = [
  { icon: FlaskConical, title: '1. Pick Your Task', desc: 'Choose molarity-from-mass, mass-from-molarity, or dilution — whichever quantity is the unknown in your prep.' },
  { icon: Scale, title: '2. Enter What You Know', desc: 'Type mass, molar mass, volume, or the two concentrations, switching between L and mL as your glassware demands.' },
  { icon: Beaker, title: '3. Check the Worked Formula', desc: 'The right panel substitutes your numbers into the exact equation and reports the mole count n alongside the answer.' },
];

export default function MolarityCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<Mode>('molarity');

  // Shared by "molarity from mass" and "mass from molarity".
  const [volUnit, setVolUnit] = useState<'L' | 'mL'>('L');

  // Mode 1 — molarity from mass.
  const [mMass, setMMass] = useState<number>(58.44);
  const [molarMass, setMolarMass] = useState<number>(58.44);
  const [mVol, setMVol] = useState<number>(1);

  // Mode 2 — mass from molarity.
  const [tM, setTM] = useState<number>(0.5);
  const [tVol, setTVol] = useState<number>(0.5);

  // Mode 3 — dilution (own unit, mL default per bench practice).
  const [dM1, setDM1] = useState<number>(2);
  const [dV1, setDV1] = useState<number>(100);
  const [dM2, setDM2] = useState<number>(0.5);
  const [dilUnit, setDilUnit] = useState<'L' | 'mL'>('mL');

  const calc = useMemo(() => {
    const toL = (v: number, u: 'L' | 'mL') => (u === 'L' ? v : v / 1000);

    if (mode === 'molarity') {
      const vL = toL(mVol, volUnit);
      const ok = molarMass > 0 && vL > 0 && mMass >= 0;
      const M = ok ? mMass / (molarMass * vL) : NaN;
      const n = ok ? mMass / molarMass : NaN;
      return {
        ok,
        invalid: ok ? null : 'Molar mass and volume must both be greater than zero.',
        primary: { label: 'Molarity', value: `${fmtNum(M, 3)} mol/L` },
        stats: [
          { label: 'Moles of Solute', value: `${fmtNum(n, 3)} mol`, sub: 'n = mass ÷ MM' },
          { label: 'Volume Used', value: `${fmtNum(mVol, 3)} ${volUnit}`, sub: 'final solution volume' },
          { label: 'Molar Mass', value: `${fmtNum(molarMass)} g/mol`, sub: 'of your solute' },
        ],
        substitution: `M = ${fmtNum(mMass)} g ÷ (${fmtNum(molarMass)} g/mol × ${fmtNum(vL, 4)} L)`,
        resultLine: `M = ${fmtNum(M, 3)} mol/L`,
        moleLine: `n = ${fmtNum(mMass)} g ÷ ${fmtNum(molarMass)} g/mol = ${fmtNum(n, 3)} mol`,
        note: (
          <>
            <span className="font-bold text-signal">{fmtNum(mMass)} g</span> dissolved to{' '}
            <span className="font-bold text-foreground">{fmtNum(mVol, 3)} {volUnit}</span> gives{' '}
            <span className="font-bold text-foreground">{fmtNum(M, 3)} mol/L</span> — {fmtNum(n, 3)} mol of solute in the flask.
          </>
        ),
      };
    }

    if (mode === 'mass') {
      const vL = toL(tVol, volUnit);
      const ok = molarMass > 0 && vL > 0 && tM >= 0;
      const mass = ok ? tM * molarMass * vL : NaN;
      const n = ok ? tM * vL : NaN;
      return {
        ok,
        invalid: ok ? null : 'Molar mass and volume must both be greater than zero.',
        primary: { label: 'Mass Needed', value: `${fmtNum(mass)} g` },
        stats: [
          { label: 'Moles of Solute', value: `${fmtNum(n, 3)} mol`, sub: 'n = M × V' },
          { label: 'Target Molarity', value: `${fmtNum(tM, 3)} mol/L`, sub: 'desired concentration' },
          { label: 'Molar Mass', value: `${fmtNum(molarMass)} g/mol`, sub: 'of your solute' },
        ],
        substitution: `mass = ${fmtNum(tM, 3)} mol/L × ${fmtNum(molarMass)} g/mol × ${fmtNum(vL, 4)} L`,
        resultLine: `mass = ${fmtNum(mass)} g`,
        moleLine: `n = ${fmtNum(tM, 3)} mol/L × ${fmtNum(vL, 4)} L = ${fmtNum(n, 3)} mol`,
        note: (
          <>
            Weigh out <span className="font-bold text-signal">{fmtNum(mass)} g</span> to reach{' '}
            <span className="font-bold text-foreground">{fmtNum(tM, 3)} mol/L</span> in{' '}
            <span className="font-bold text-foreground">{fmtNum(tVol, 3)} {volUnit}</span> — that is {fmtNum(n, 3)} mol of solute.
          </>
        ),
      };
    }

    // Dilution.
    const ok = dM2 > 0 && dV1 >= 0 && dM1 >= 0;
    const v2 = ok ? (dM1 * dV1) / dM2 : NaN;
    const water = ok ? v2 - dV1 : NaN;
    const impossible = ok && water < 0;
    return {
      ok: ok && !impossible,
      invalid: !ok ? 'Target molarity must be greater than zero.' : impossible ? 'Target molarity is higher than the stock — dilution cannot raise concentration. Use the "Mass from molarity" mode instead.' : null,
      primary: { label: 'Final Volume V2', value: `${fmtNum(v2, 1)} ${dilUnit}` },
      stats: [
        { label: 'Water to Add', value: `${fmtNum(water, 1)} ${dilUnit}`, sub: 'V2 − V1' },
        { label: 'Dilution Factor', value: dM2 > 0 ? `×${fmtNum(dM1 / dM2, 2)}` : '—', sub: 'M1 ÷ M2' },
        { label: 'Target M2', value: `${fmtNum(dM2, 3)} mol/L`, sub: 'working concentration' },
      ],
      substitution: `V2 = (${fmtNum(dM1, 3)} mol/L × ${fmtNum(dV1, 1)} ${dilUnit}) ÷ ${fmtNum(dM2, 3)} mol/L`,
      resultLine: `V2 = ${fmtNum(v2, 1)} ${dilUnit}`,
      moleLine: `water = V2 − V1 = ${fmtNum(v2, 1)} − ${fmtNum(dV1, 1)} = ${fmtNum(water, 1)} ${dilUnit}`,
      note: (
        <>
          Take <span className="font-bold text-foreground">{fmtNum(dV1, 1)} {dilUnit}</span> of the {fmtNum(dM1, 3)} M stock and add{' '}
          <span className="font-bold text-signal">{fmtNum(water, 1)} {dilUnit}</span> of water to land at{' '}
          <span className="font-bold text-foreground">{fmtNum(dM2, 3)} M</span> — a {fmtNum(dM1 / dM2, 2)}× dilution.
        </>
      ),
    };
  }, [mode, mMass, molarMass, mVol, volUnit, tM, tVol, dM1, dV1, dM2, dilUnit]);

  const formulaTitle = mode === 'molarity' ? 'M = mass ÷ (MM × V)' : mode === 'mass' ? 'mass = M × MM × V' : 'M1 × V1 = M2 × V2';
  const variableLegend =
    mode === 'dilution'
      ? 'M1 stock molarity · V1 stock volume · M2 target molarity · V2 final volume — moles before = moles after'
      : 'M molarity (mol/L) · MM molar mass (g/mol) · V volume (L) · mass (g) · n moles';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Molarity Calculator"
      seoTitle="Molarity Calculator"
      seoDescription="Molarity from mass, mass from molarity, and M1V1=M2V2 dilutions — with mole counts and a worked formula for every answer."
      icon={FlaskConical}
      statusNote="100% on-device"
      tagline="Solution prep math for the bench: molarity, moles, and dilution volumes."
      features={[
        { icon: FlaskConical, title: 'Three Prep Modes', desc: 'Molarity from a weighed solid, the mass needed for a target concentration, and stock-to-working dilutions — the three questions every lab day starts with.' },
        { icon: Beaker, title: 'Mole Count Included', desc: 'Every answer reports n, the moles of solute (mass ÷ molar mass), so you can cross-check against reaction stoichiometry without a second tool.' },
        { icon: Sigma, title: 'M1V1 = M2V2 Dilution', desc: 'Enter stock molarity, stock volume, and target molarity — get the final volume, the exact water to add, and the dilution factor in one pass.' },
        { icon: Scale, title: 'L and mL Volumes', desc: 'Flasks speak in liters, pipettes in milliliters — switch units per input and the calculator keeps everything internally consistent.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mode */}
              <div>
                <label htmlFor="mc-mode" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Mode</label>
                <Select value={mode} onValueChange={(v) => setMode((v === 'mass' || v === 'dilution' ? v : 'molarity') as Mode)}>
                  <SelectTrigger id="mc-mode" className="h-11 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="molarity">Molarity from mass</SelectItem>
                    <SelectItem value="mass">Mass from molarity</SelectItem>
                    <SelectItem value="dilution">Dilution — M1V1 = M2V2</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {mode === 'molarity' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="mc-mass" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Mass of Solute (g)</label>
                      <NumberInput id="mc-mass" type="number" inputMode="decimal" step="0.01" min={0} value={isFinite(mMass) && mMass !== 0 ? mMass : ''} onChange={(e) => setMMass(e.target.value === '' ? 0 : parseFloat(e.target.value))} className="h-11 text-sm" placeholder="58.44" />
                    </div>
                    <div>
                      <label htmlFor="mc-mm" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Molar Mass (g/mol)</label>
                      <NumberInput id="mc-mm" type="number" inputMode="decimal" step="0.01" min={0} value={isFinite(molarMass) && molarMass !== 0 ? molarMass : ''} onChange={(e) => setMolarMass(e.target.value === '' ? 0 : parseFloat(e.target.value))} className="h-11 text-sm" placeholder="58.44" />
                    </div>
                  </div>
                  <div className="grid grid-cols-[1fr_7.5rem] gap-2">
                    <div>
                      <label htmlFor="mc-vol" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Final Volume</label>
                      <NumberInput id="mc-vol" type="number" inputMode="decimal" step="0.01" min={0} value={isFinite(mVol) && mVol !== 0 ? mVol : ''} onChange={(e) => setMVol(e.target.value === '' ? 0 : parseFloat(e.target.value))} className="h-11 text-sm" placeholder="1" />
                    </div>
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block opacity-0 select-none">Unit</span>
                      <Select value={volUnit} onValueChange={(v) => setVolUnit(v === 'mL' ? 'mL' : 'L')}>
                        <SelectTrigger aria-label="Volume unit" className="h-11 w-full text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="L">L</SelectItem>
                          <SelectItem value="mL">mL</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </>
              )}

              {mode === 'mass' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="mc-target" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Target Molarity (mol/L)</label>
                      <NumberInput id="mc-target" type="number" inputMode="decimal" step="0.01" min={0} value={isFinite(tM) && tM !== 0 ? tM : ''} onChange={(e) => setTM(e.target.value === '' ? 0 : parseFloat(e.target.value))} className="h-11 text-sm" placeholder="0.5" />
                    </div>
                    <div>
                      <label htmlFor="mc-mm2" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Molar Mass (g/mol)</label>
                      <NumberInput id="mc-mm2" type="number" inputMode="decimal" step="0.01" min={0} value={isFinite(molarMass) && molarMass !== 0 ? molarMass : ''} onChange={(e) => setMolarMass(e.target.value === '' ? 0 : parseFloat(e.target.value))} className="h-11 text-sm" placeholder="58.44" />
                    </div>
                  </div>
                  <div className="grid grid-cols-[1fr_7.5rem] gap-2">
                    <div>
                      <label htmlFor="mc-vol2" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Final Volume</label>
                      <NumberInput id="mc-vol2" type="number" inputMode="decimal" step="0.01" min={0} value={isFinite(tVol) && tVol !== 0 ? tVol : ''} onChange={(e) => setTVol(e.target.value === '' ? 0 : parseFloat(e.target.value))} className="h-11 text-sm" placeholder="0.5" />
                    </div>
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block opacity-0 select-none">Unit</span>
                      <Select value={volUnit} onValueChange={(v) => setVolUnit(v === 'mL' ? 'mL' : 'L')}>
                        <SelectTrigger aria-label="Volume unit" className="h-11 w-full text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="L">L</SelectItem>
                          <SelectItem value="mL">mL</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </>
              )}

              {mode === 'dilution' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="mc-m1" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Stock Molarity M1 (mol/L)</label>
                      <NumberInput id="mc-m1" type="number" inputMode="decimal" step="0.01" min={0} value={isFinite(dM1) && dM1 !== 0 ? dM1 : ''} onChange={(e) => setDM1(e.target.value === '' ? 0 : parseFloat(e.target.value))} className="h-11 text-sm" placeholder="2" />
                    </div>
                    <div>
                      <label htmlFor="mc-v1" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Stock Volume V1</label>
                      <NumberInput id="mc-v1" type="number" inputMode="decimal" step="1" min={0} value={isFinite(dV1) && dV1 !== 0 ? dV1 : ''} onChange={(e) => setDV1(e.target.value === '' ? 0 : parseFloat(e.target.value))} className="h-11 text-sm" placeholder="100" />
                    </div>
                  </div>
                  <div className="grid grid-cols-[1fr_7.5rem] gap-2">
                    <div>
                      <label htmlFor="mc-m2" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Target M2 (mol/L)</label>
                      <NumberInput id="mc-m2" type="number" inputMode="decimal" step="0.01" min={0} value={isFinite(dM2) && dM2 !== 0 ? dM2 : ''} onChange={(e) => setDM2(e.target.value === '' ? 0 : parseFloat(e.target.value))} className="h-11 text-sm" placeholder="0.5" />
                    </div>
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block opacity-0 select-none">Unit</span>
                      <Select value={dilUnit} onValueChange={(v) => setDilUnit(v === 'L' ? 'L' : 'mL')}>
                        <SelectTrigger aria-label="Volume unit" className="h-11 w-full text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mL">mL</SelectItem>
                          <SelectItem value="L">L</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </>
              )}

              {/* Results */}
              {calc.ok ? (
                <>
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{calc.primary.label}</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{calc.primary.value}</div>
                      <div className="text-[9px] text-muted-foreground/70">{mode === 'dilution' ? 'target after dilution' : 'live answer'}</div>
                    </div>
                    {calc.stats.slice(0, 2).map((s) => (
                      <div key={s.label} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{s.label}</div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{s.value}</div>
                        <div className="text-[9px] text-muted-foreground/70">{s.sub}</div>
                      </div>
                    ))}
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {calc.note}
                  </p>
                </>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-sm font-medium text-red-500">{calc.invalid}</p>
                </div>
              )}

              {/* Lab safety note */}
              <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                <span className="font-bold text-amber-500">Lab safety:</span> molarity math assumes the solute dissolves fully and leaves the solution volume unchanged — real flasks are filled to the mark after mixing, not before. Add acid to water (never the reverse), wear gloves and eye protection, and label every solution with its concentration and date.
              </p>
            </div>
          </div>

          {/* RIGHT — worked formula card (spec: right panel = formula card) */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Formula &amp; Method</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 py-2">
              <div className="rounded-lg border border-border/40 bg-muted/30 p-4">
                <div className="mb-2 text-center font-mono text-[15px] font-bold text-foreground">{formulaTitle}</div>
                <div className="space-y-1.5 border-t border-border pt-3 font-mono text-[12px] leading-relaxed text-muted-foreground">
                  <div>{calc.substitution}</div>
                  <div className="font-bold text-signal">{calc.resultLine}</div>
                  <div className="text-muted-foreground/80">{calc.moleLine}</div>
                </div>
              </div>
              <p className="text-center text-[11px] leading-relaxed text-muted-foreground">{variableLegend}</p>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Every figure recomputes as you type — the substitution always mirrors the exact inputs on the left, so you can copy the working straight into a lab notebook.
            </p>
          </div>
        </div>
      }
    />
  );
}
