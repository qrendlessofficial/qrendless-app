'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Gauge, Zap, Sigma, Scale } from '@/components/shared/sprite-icons';

/**
 * Ohm's Law Calculator — two-knowns solver.
 * 100% browser-based pure JS math (no server, no Canvas, no API).
 *
 * Base relations: V = I × R, P = V × I
 * Derived shortcuts: P = I² × R, P = V² ÷ R, V = √(P × R), I = √(P ÷ R)
 * Given any two of V, I, R, P (positive), the other two follow directly.
 */

type QtyKey = 'V' | 'I' | 'R' | 'P';

const QTY_META: Record<QtyKey, { label: string; unit: string; hint: string }> = {
  V: { label: 'Voltage', unit: 'V', hint: 'volts across the load' },
  I: { label: 'Current', unit: 'A', hint: 'amps through the load' },
  R: { label: 'Resistance', unit: 'Ω', hint: 'ohms of the load' },
  P: { label: 'Power', unit: 'W', hint: 'watts dissipated' },
};

const MODES: { id: string; label: string; a: QtyKey; b: QtyKey }[] = [
  { id: 'V-I', label: 'Voltage + Current (V + I)', a: 'V', b: 'I' },
  { id: 'V-R', label: 'Voltage + Resistance (V + R)', a: 'V', b: 'R' },
  { id: 'V-P', label: 'Voltage + Power (V + P)', a: 'V', b: 'P' },
  { id: 'I-R', label: 'Current + Resistance (I + R)', a: 'I', b: 'R' },
  { id: 'I-P', label: 'Current + Power (I + P)', a: 'I', b: 'P' },
  { id: 'R-P', label: 'Resistance + Power (R + P)', a: 'R', b: 'P' },
];

// Consistent default pairs — all equivalent to a 12 V / 2 A / 6 Ω / 24 W circuit.
const DEFAULT_PAIRS: Record<string, Partial<Record<QtyKey, number>>> = {
  'V-I': { V: 12, I: 2 },
  'V-R': { V: 12, R: 6 },
  'V-P': { V: 12, P: 24 },
  'I-R': { I: 2, R: 6 },
  'I-P': { I: 2, P: 24 },
  'R-P': { R: 6, P: 24 },
};

function fmtSig(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return parseFloat(n.toPrecision(6)).toString();
}

function fmtQty(n: number | null, unit: string): string {
  if (n === null || !isFinite(n) || isNaN(n)) return '—';
  return `${fmtSig(n)} ${unit}`;
}

const HOW_IT_WORKS = [
  { icon: Zap, title: '1. Pick Your Two Knowns', desc: 'Choose the pair you measured or know — e.g. V + I. The input fields swap automatically to match that pairing.' },
  { icon: Sigma, title: '2. Enter Both Values', desc: 'Type your numbers. The two unknowns solve live from V = I × R and P = V × I — no Calculate button to press.' },
  { icon: Gauge, title: '3. Check the Walkthrough', desc: 'The right panel shows the exact equations used with your numbers plugged in, so you can verify each step by hand.' },
];

interface Props { faqs: { q: string; a: string }[] }

export default function OhmsLawCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<string>('V-I');
  const [vals, setVals] = useState<Record<QtyKey, number>>({ V: 12, I: 2, R: 6, P: 24 });

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const activeMode = MODES.find((m) => m.id === mode) ?? MODES[0];

  const calc = useMemo(() => {
    const a = activeMode.a;
    const b = activeMode.b;
    const va = vals[a];
    const vb = vals[b];
    const ok = isFinite(va) && isFinite(vb) && va > 0 && vb > 0;
    const out: Record<QtyKey, number | null> = { V: null, I: null, R: null, P: null };
    if (ok) {
      switch (mode) {
        case 'V-I': out.V = va; out.I = vb; out.R = va / vb; out.P = va * vb; break;
        case 'V-R': out.V = va; out.R = vb; out.I = va / vb; out.P = (va * va) / vb; break;
        case 'V-P': out.V = va; out.P = vb; out.I = vb / va; out.R = (va * va) / vb; break;
        case 'I-R': out.I = va; out.R = vb; out.V = va * vb; out.P = va * va * vb; break;
        case 'I-P': out.I = va; out.P = vb; out.V = vb / va; out.R = vb / (va * va); break;
        case 'R-P': out.R = va; out.P = vb; out.V = Math.sqrt(vb * va); out.I = Math.sqrt(vb / va); break;
      }
    }
    (Object.keys(out) as QtyKey[]).forEach((k) => {
      const v = out[k];
      if (v === null || !isFinite(v) || isNaN(v)) out[k] = null;
    });
    return { out, a, b, va, vb, ok };
  }, [mode, vals, activeMode]);

  const steps = useMemo(() => {
    const { a, b, va, vb, ok, out } = calc;
    if (!ok) return [];
    const R = out.R, P = out.P, V = out.V, I = out.I;
    const sw = (x: number | null) => (x === null ? '—' : fmtSig(x));
    switch (mode) {
      case 'V-I': return [
        { f: 'R = V ÷ I', plug: `${fmtSig(va)} ÷ ${fmtSig(vb)}`, res: `${sw(R)} Ω` },
        { f: 'P = V × I', plug: `${fmtSig(va)} × ${fmtSig(vb)}`, res: `${sw(P)} W` },
      ];
      case 'V-R': return [
        { f: 'I = V ÷ R', plug: `${fmtSig(va)} ÷ ${fmtSig(vb)}`, res: `${sw(I)} A` },
        { f: 'P = V² ÷ R', plug: `${fmtSig(va)}² ÷ ${fmtSig(vb)}`, res: `${sw(P)} W` },
      ];
      case 'V-P': return [
        { f: 'I = P ÷ V', plug: `${fmtSig(vb)} ÷ ${fmtSig(va)}`, res: `${sw(I)} A` },
        { f: 'R = V² ÷ P', plug: `${fmtSig(va)}² ÷ ${fmtSig(vb)}`, res: `${sw(R)} Ω` },
      ];
      case 'I-R': return [
        { f: 'V = I × R', plug: `${fmtSig(va)} × ${fmtSig(vb)}`, res: `${sw(V)} V` },
        { f: 'P = I² × R', plug: `${fmtSig(va)}² × ${fmtSig(vb)}`, res: `${sw(P)} W` },
      ];
      case 'I-P': return [
        { f: 'V = P ÷ I', plug: `${fmtSig(vb)} ÷ ${fmtSig(va)}`, res: `${sw(V)} V` },
        { f: 'R = P ÷ I²', plug: `${fmtSig(vb)} ÷ ${fmtSig(va)}²`, res: `${sw(R)} Ω` },
      ];
      case 'R-P': return [
        { f: 'V = √(P × R)', plug: `√(${fmtSig(vb)} × ${fmtSig(va)})`, res: `${sw(V)} V` },
        { f: 'I = √(P ÷ R)', plug: `√(${fmtSig(vb)} ÷ ${fmtSig(va)})`, res: `${sw(I)} A` },
      ];
      default: return [];
    }
  }, [mode, calc]);

  const changeMode = (id: string) => {
    setMode(id);
    setVals((v) => ({ ...v, ...DEFAULT_PAIRS[id] }));
  };

  const knownKeys: QtyKey[] = [calc.a, calc.b];

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Ohm's Law Calculator"
      seoTitle="Ohm's Law Calculator"
      seoDescription="Pick any two of voltage, current, resistance and power — the other two solve instantly from V=IR and P=VI with the formulas spelled out."
      icon={Gauge}
      statusNote="100% on-device"
      tagline="Any two of V, I, R, P in — the other two out, formulas shown."
      features={[
        { icon: Sigma, title: 'All Six Pairings', desc: 'V+I, V+R, V+P, I+R, I+P and R+P modes cover every combination — including the square-root cases V = √(P × R) and I = √(P ÷ R).' },
        { icon: Gauge, title: 'Inputs Auto-Swap', desc: 'Selecting a pairing instantly swaps the two input fields to match, pre-filled with a consistent 12 V / 2 A / 6 Ω / 24 W example circuit.' },
        { icon: Zap, title: 'Power Shortcuts Built In', desc: 'P = I² × R and P = V² ÷ R are wired in directly, so resistor dissipation checks take one glance instead of two steps.' },
        { icon: Scale, title: 'Honest Units & Guards', desc: 'Volts, amps, ohms and watts stay labeled per field; zero or negative inputs show an em-dash instead of a nonsense result.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Knowns pairing */}
              <div>
                <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Which Two Do You Know?</label>
                <Select value={mode} onValueChange={changeMode}>
                  <SelectTrigger className="h-11 w-full text-sm" aria-label="Known quantities pairing">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MODES.map((m) => (
                      <SelectItem key={m.id} value={m.id} className="text-sm">{m.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* The two inputs — swap with mode */}
              <div className="grid grid-cols-2 gap-2.5">
                {[calc.a, calc.b].map((k) => (
                  <div key={k}>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                      {QTY_META[k].label} ({QTY_META[k].unit})
                    </label>
                    <NumberInput
                      type="number" inputMode="decimal" step="any" min={0}
                      value={vals[k] || ''}
                      onChange={(e) => setVals((v) => ({ ...v, [k]: parseNum(e.target.value) }))}
                      className="h-11 text-sm font-semibold"
                      placeholder="0"
                      aria-label={`${QTY_META[k].label} in ${QTY_META[k].unit === 'Ω' ? 'ohms' : QTY_META[k].unit.toLowerCase()}`}
                    />
                    <div className="mt-1 text-[9px] text-muted-foreground/70">{QTY_META[k].hint}</div>
                  </div>
                ))}
              </div>

              {/* Live stat cards — all four quantities */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                {(['V', 'I', 'R', 'P'] as QtyKey[]).map((k) => {
                  const isKnown = knownKeys.includes(k);
                  const solved = !isKnown && calc.out[k] !== null;
                  return (
                    <div key={k} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="flex items-center justify-between gap-1">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{QTY_META[k].label}</div>
                        <div className={`text-[8px] font-bold uppercase tracking-wider ${isKnown ? 'text-muted-foreground/60' : 'text-signal'}`}>
                          {isKnown ? 'known' : solved ? 'solved' : '—'}
                        </div>
                      </div>
                      <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums ${solved ? 'text-signal' : isKnown ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {fmtQty(calc.out[k], QTY_META[k].unit)}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Wheel-note card */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                <span className="font-bold text-signal">The Ohm’s law wheel</span> — the two base relations are{' '}
                <span className="font-bold text-foreground">V = I × R</span> and <span className="font-bold text-foreground">P = V × I</span>. Combine them and the shortcuts fall out:{' '}
                <span className="font-bold text-foreground">P = I² × R</span>, <span className="font-bold text-foreground">P = V² ÷ R</span>. Given any two of the four quantities, the other two always follow.
              </p>

              {!calc.ok && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-500">
                  Enter two positive values for the selected pairing — dividing by zero amps or taking the square root of a negative quantity has no physical meaning, so the solved fields stay dashed.
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — formula walkthrough with numbers plugged in */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Formula Walkthrough</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {steps.length > 0 ? (
                <div className="space-y-3">
                  {steps.map((s, i) => (
                    <div key={i} className="rounded-lg border border-border/40 bg-muted/30 px-4 py-3.5">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Step {i + 1}</div>
                      <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span className="font-mono text-base sm:text-lg font-bold text-signal">{s.f}</span>
                        <span className="font-mono text-sm text-muted-foreground">= {s.plug} =</span>
                        <span className="font-mono text-base sm:text-lg font-bold text-foreground tabular-nums">{s.res}</span>
                      </div>
                    </div>
                  ))}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    These are the only two equations this pairing needs — the two knowns you entered are{' '}
                    <span className="font-bold text-foreground">{QTY_META[calc.a].label} = {fmtSig(calc.va)} {QTY_META[calc.a].unit}</span> and{' '}
                    <span className="font-bold text-foreground">{QTY_META[calc.b].label} = {fmtSig(calc.vb)} {QTY_META[calc.b].unit}</span>.
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Zap className="mx-auto h-8 w-8 text-muted-foreground/50" aria-hidden="true" />
                  <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
                    Waiting for two positive values — enter them on the left and the exact equations with your numbers plugged in appear here.
                  </p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — every step shows the rearranged formula and the arithmetic with your own numbers, nothing hidden.
            </p>
          </div>
        </div>
      }
    />
  );
}
