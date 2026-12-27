'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Zap, Network, Ruler, Gauge } from '@/components/shared/sprite-icons';

/**
 * Voltage Drop Calculator — NEC circular-mil method.
 *   Single phase : VD = 2  × K × I × L ÷ cmil
 *   Three phase  : VD = √3 × K × I × L ÷ cmil   (K: Cu 12.9, Al 21.2 Ω·cmil/ft @ 75 °C)
 *   drop % = VD ÷ source × 100;  voltage at load = source − VD
 * NEC guidance: ≤ 3% branch circuit, ≤ 5% total (branch + feeder).
 */

const MATERIALS = {
  cu: { label: 'Copper', K: 12.9 },
  al: { label: 'Aluminum', K: 21.2 },
} as const;

const AWGS = [
  { key: '14', label: '14 AWG', cmil: 4107 },
  { key: '12', label: '12 AWG', cmil: 6530 },
  { key: '10', label: '10 AWG', cmil: 10380 },
  { key: '8', label: '8 AWG', cmil: 16510 },
  { key: '6', label: '6 AWG', cmil: 26240 },
  { key: '4', label: '4 AWG', cmil: 41740 },
  { key: '2', label: '2 AWG', cmil: 66360 },
  { key: '1/0', label: '1/0 AWG', cmil: 105600 },
  { key: '2/0', label: '2/0 AWG', cmil: 133100 },
  { key: '3/0', label: '3/0 AWG', cmil: 167800 },
  { key: '4/0', label: '4/0 AWG', cmil: 211600 },
] as const;

interface Props { faqs: { q: string; a: string }[] }

function fmtNum(n: number, d = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
}

const HOW_IT_WORKS = [
  { icon: Zap, title: '1. Set the Circuit', desc: 'Enter the source voltage and pick single-phase (×2) or three-phase (√3) service.' },
  { icon: Network, title: '2. Describe the Wire', desc: 'Choose copper or aluminum, an AWG size, the one-way run length in feet, and the load current in amps.' },
  { icon: Ruler, title: '3. Watch the NEC Limits', desc: 'Read the drop in volts and percent, the voltage the load actually sees, and the ≤3% / ≤5% recommendation status.' },
];

export default function VoltageDropCalculatorClient({ faqs }: Props) {
  const [voltage, setVoltage] = useState<number>(240);
  const [phase, setPhase] = useState<'single' | 'three'>('single');
  const [material, setMaterial] = useState<'cu' | 'al'>('cu');
  const [awg, setAwg] = useState<string>('12');
  const [length, setLength] = useState<number>(100);
  const [current, setCurrent] = useState<number>(20);

  const calc = useMemo(() => {
    const K = MATERIALS[material].K;
    const factor = phase === 'three' ? Math.sqrt(3) : 2;
    const wire = AWGS.find((a) => a.key === awg) ?? AWGS[1];
    const inputsOk = voltage > 0 && current > 0 && length > 0 && wire.cmil > 0;

    const vd = inputsOk ? (factor * K * current * length) / wire.cmil : NaN;
    const dropPct = inputsOk ? (vd / voltage) * 100 : NaN;
    const remaining = inputsOk ? voltage - vd : NaN;

    const status: 'ok' | 'warn' | 'over' | 'invalid' =
      !inputsOk ? 'invalid'
      : dropPct <= 3 ? 'ok'
      : dropPct <= 5 ? 'warn'
      : 'over';

    return { K, factor, wire, vd, dropPct, remaining, status, inputsOk };
  }, [voltage, phase, material, awg, length, current]);

  const statusCard = {
    ok: {
      text: `${fmtNum(calc.dropPct)}% drop — within the NEC-recommended 3% branch-circuit limit. This run is sized well.`,
      cls: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500',
    },
    warn: {
      text: `${fmtNum(calc.dropPct)}% drop — over the 3% branch recommendation but still inside the 5% total (branch + feeder) figure. Acceptable only if the upstream feeder drop is small.`,
      cls: 'border-amber-500/30 bg-amber-500/10 text-amber-500',
    },
    over: {
      text: `${fmtNum(calc.dropPct)}% drop — exceeds the NEC 5% recommendation. Upsize the wire, shorten the run, or reduce the load current.`,
      cls: 'border-red-500/30 bg-red-500/10 text-red-500',
    },
    invalid: {
      text: 'Enter a source voltage, load current, and length all greater than zero.',
      cls: 'border-red-500/30 bg-red-500/10 text-red-500',
    },
  }[calc.status];

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Voltage Drop Calculator"
      seoTitle="Voltage Drop Calculator"
      seoDescription="Single- or three-phase voltage drop from K-factor, AWG, length, and current — with NEC 3%/5% status and the voltage at the load."
      icon={Zap}
      statusNote="100% on-device"
      tagline="NEC circular-mil voltage drop for copper and aluminum, branch to feeder."
      features={[
        { icon: Zap, title: 'Single & Three-Phase', desc: 'Switch between the ×2 round-trip factor and the √3 three-phase factor in one select — no re-deriving formulas by hand.' },
        { icon: Network, title: '11 AWG Sizes, Cu or Al', desc: 'From 14 AWG (4,107 cmil) up to 4/0 (211,600 cmil), with K = 12.9 Ω·cmil/ft for copper and 21.2 for aluminum at 75 °C.' },
        { icon: Ruler, title: 'NEC 3% / 5% Check', desc: 'A live status card compares your drop against the 3% branch-circuit and 5% total recommendations from NEC 210.19(A) informational notes.' },
        { icon: Gauge, title: 'Load-End Voltage', desc: 'Beyond the drop itself, see the residual voltage the equipment actually receives — critical for motors and sensitive electronics.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Source voltage + phase */}
              <div className="grid grid-cols-[1fr_1fr] gap-2">
                <div>
                  <label htmlFor="vd-voltage" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Source Voltage (V)</label>
                  <NumberInput
                    id="vd-voltage"
                    type="number" inputMode="decimal" step="1" min={0}
                    value={isFinite(voltage) ? voltage : ''}
                    onChange={(e) => setVoltage(e.target.value === '' ? 0 : parseFloat(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="240"
                  />
                </div>
                <div>
                  <label htmlFor="vd-phase" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Phase</label>
                  <Select value={phase} onValueChange={(v) => setPhase(v === 'three' ? 'three' : 'single')}>
                    <SelectTrigger id="vd-phase" className="h-11 w-full text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="single">Single-phase (×2)</SelectItem>
                      <SelectItem value="three">Three-phase (√3)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Material + AWG */}
              <div className="grid grid-cols-[1fr_1fr] gap-2">
                <div>
                  <label htmlFor="vd-material" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Wire Material</label>
                  <Select value={material} onValueChange={(v) => setMaterial(v === 'al' ? 'al' : 'cu')}>
                    <SelectTrigger id="vd-material" className="h-11 w-full text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cu">Copper — K 12.9</SelectItem>
                      <SelectItem value="al">Aluminum — K 21.2</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label htmlFor="vd-awg" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Wire Size (AWG)</label>
                  <Select value={awg} onValueChange={setAwg}>
                    <SelectTrigger id="vd-awg" className="h-11 w-full text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {AWGS.map((a) => (
                        <SelectItem key={a.key} value={a.key}>{a.label} — {new Intl.NumberFormat('en-US').format(a.cmil)} cmil</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Length + current */}
              <div className="grid grid-cols-[1fr_1fr] gap-2">
                <div>
                  <label htmlFor="vd-length" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">One-Way Length (ft)</label>
                  <NumberInput
                    id="vd-length"
                    type="number" inputMode="decimal" step="5" min={0}
                    value={isFinite(length) ? length : ''}
                    onChange={(e) => setLength(e.target.value === '' ? 0 : parseFloat(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="100"
                  />
                </div>
                <div>
                  <label htmlFor="vd-current" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Load Current (A)</label>
                  <NumberInput
                    id="vd-current"
                    type="number" inputMode="decimal" step="1" min={0}
                    value={isFinite(current) ? current : ''}
                    onChange={(e) => setCurrent(e.target.value === '' ? 0 : parseFloat(e.target.value))}
                    className="h-11 text-sm"
                    placeholder="20"
                  />
                </div>
              </div>

              {/* Results */}
              {calc.inputsOk ? (
                <>
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Voltage Drop</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtNum(calc.vd)} V</div>
                      <div className="text-[9px] text-muted-foreground/70">across the run</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Drop Percentage</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.dropPct)}%</div>
                      <div className="text-[9px] text-muted-foreground/70">of source voltage</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Voltage at Load</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.remaining)} V</div>
                      <div className="text-[9px] text-muted-foreground/70">source − drop</div>
                    </div>
                  </div>

                  {/* NEC recommendation card */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 p-3.5">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-border/60 px-2 py-1 text-[10px] font-bold uppercase tracking-wider">
                        <span className={`h-2 w-2 rounded-full ${calc.dropPct <= 3 ? 'bg-emerald-500' : 'bg-amber-500'}`} aria-hidden="true" />
                        ≤3% branch: {calc.dropPct <= 3 ? 'pass' : 'over'}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-border/60 px-2 py-1 text-[10px] font-bold uppercase tracking-wider">
                        <span className={`h-2 w-2 rounded-full ${calc.dropPct <= 5 ? 'bg-emerald-500' : 'bg-red-500'}`} aria-hidden="true" />
                        ≤5% total: {calc.dropPct <= 5 ? 'pass' : 'over'}
                      </span>
                    </div>
                    <p className={`rounded-md border px-3 py-2 text-[12px] font-medium leading-relaxed ${statusCard.cls}`}>{statusCard.text}</p>
                  </div>

                  {/* Worked formula note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {phase === 'three' ? '√3' : '2'} × {calc.K} Ω·cmil/ft × {fmtNum(current, 1)} A × {fmtNum(length, 0)} ft ÷{' '}
                    <span className="font-bold text-foreground">{new Intl.NumberFormat('en-US').format(calc.wire.cmil)} cmil</span> ={' '}
                    <span className="font-bold text-signal">{fmtNum(calc.vd)} V</span> — the {phase === 'three' ? 'three-phase √3' : 'single-phase round-trip ×2'} factor is already applied.
                  </p>
                </>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-sm font-medium text-red-500">Enter a source voltage, load current, and length all greater than zero.</p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — live bar chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={`Bar chart comparing source voltage ${fmtNum(voltage)} volts, voltage drop ${fmtNum(calc.vd)} volts, and the remaining ${fmtNum(calc.remaining)} volts at the load`}
                rows={[
                  { label: 'Source voltage', value: Math.max(0, voltage), formatted: `${fmtNum(voltage)} V`, color: CHART_INK },
                  { label: 'Drop in wire', value: isFinite(calc.vd) ? Math.max(0, calc.vd) : 0, formatted: `${fmtNum(calc.vd)} V`, color: CHART_SIGNAL },
                  { label: 'At the load', value: isFinite(calc.remaining) ? Math.max(0, calc.remaining) : 0, formatted: `${fmtNum(calc.remaining)} V`, color: CHART_PRIMARY },
                ]}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — source and load bars tower over the drop bar in healthy circuits; a drop bar creeping toward the others is your cue to upsize the wire.
            </p>
          </div>
        </div>
      }
    />
  );
}
