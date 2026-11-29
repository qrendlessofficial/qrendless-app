'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Type, Hash, Sigma, Calculator } from '@/components/shared/sprite-icons';

/**
 * Scientific Notation Calculator — pure JS:
 *   to-sci : x → a×10^b with 1 ≤ |a| < 10 (floor/log10 normalize, drift-corrected),
 *            plus engineering form (exponent a multiple of 3).
 *   to-dec : a×10^b evaluated exactly via exponent parsing Number("aeb"),
 *            avoiding the float drift of a * 10**b.
 *   mul/div: (a1×10^b1) op (a2×10^b2) → mantissa op + exponent add/subtract,
 *            renormalized; overflow checked against the 64-bit float range.
 */

interface Props { faqs: { q: string; a: string }[] }

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };

function sup(n: number | string): string {
  return String(n).split('').map((c) => SUP[c] ?? c).join('');
}

function trimNum(x: number): string {
  if (!isFinite(x)) return '—';
  const r = Number(x.toPrecision(12));
  return String(r === 0 ? 0 : r);
}

function fmtNum(x: number): string {
  if (!isFinite(x)) return '—';
  if (Number.isInteger(x) && Math.abs(x) < 1e15) return x.toLocaleString('en-US');
  const r = Number(x.toPrecision(12));
  if (r !== 0 && (Math.abs(r) >= 1e15 || Math.abs(r) < 1e-6)) return r.toExponential(6);
  return r.toLocaleString('en-US', { maximumFractionDigits: 12 });
}

function toSci(x: number): { m: number; e: number } {
  if (x === 0) return { m: 0, e: 0 };
  let e = Math.floor(Math.log10(Math.abs(x)));
  let m = x / Math.pow(10, e);
  if (Math.abs(m) >= 10) { m /= 10; e += 1; }
  if (Math.abs(m) < 1 && m !== 0) { m *= 10; e -= 1; }
  m = Number(m.toPrecision(12));
  return { m, e };
}

function sciText(m: number, e: number): string {
  return `${trimNum(m)} × 10${sup(e)}`;
}

const FACTS = [
  { rule: 'Normalize', desc: 'Shift the decimal so the mantissa satisfies 1 ≤ |a| < 10; each one-place shift changes the exponent by 1 — 45,200 → 4.52 × 10⁴.' },
  { rule: 'Multiply', desc: 'Multiply mantissas and add exponents: 6.2×10³ × 5×10⁴ = 31×10⁷, which renormalizes to 3.1×10⁸.' },
  { rule: 'Divide', desc: 'Divide mantissas and subtract exponents: 8.4×10⁶ ÷ 2.1×10² = 4 × 10⁴ — no renormalizing needed when the quotient is already in range.' },
  { rule: 'Engineering form', desc: 'Exponent forced to a multiple of 3 so it matches SI prefixes: 45,200 → 45.2 × 10³ (kilo-scale mantissa).' },
  { rule: 'Range', desc: '64-bit floats cover roughly ±1.8 × 10³⁰⁸ with 15–17 significant digits — anything beyond is flagged, never silently Infinity.' },
];

const FEATURES = [
  { icon: Type, title: 'To Scientific Notation', desc: 'Enter 45,200 and get 4.52×10⁴ normalized to 1 ≤ a < 10, plus the engineering form 45.2×10³ with an exponent divisible by 3.' },
  { icon: Hash, title: 'Back to Decimal', desc: 'Expand any a×10^b exactly — 3.52×10⁴ = 35,200 — via exponent parsing that avoids the float drift of naive multiplication.' },
  { icon: Sigma, title: 'Multiply & Divide in Notation', desc: 'Mantissas combine and exponents add or subtract, then the result renormalizes automatically with every step shown.' },
  { icon: Calculator, title: 'Mantissa/Exponent Split', desc: 'The answer is always broken into its parts — mantissa, exponent, engineering form, decimal equivalent — so you can copy exactly what you need.' },
];

const HOW_IT_WORKS = [
  { icon: Type, title: '1. Pick a Mode', desc: 'Convert to scientific notation, expand back to decimal, or multiply/divide two values already in a×10^b form.' },
  { icon: Hash, title: '2. Enter the Values', desc: 'A plain decimal for conversion, a mantissa and exponent for expansion, or two a/b pairs for combined operations.' },
  { icon: Calculator, title: '3. Read the Parts', desc: 'The normalized result shows big with mantissa, exponent, engineering form, and decimal equivalent called out separately.' },
];

type SciMode = 'to-sci' | 'to-dec' | 'mul' | 'div';

type ToSciRes =
  | 'empty'
  | 'invalid'
  | { kind: 'ok'; x: number; m: number; e: number; engM: number; engE: number; back: number };

type ToDecRes =
  | 'empty'
  | 'invalid'
  | 'overflow'
  | 'underflow'
  | { kind: 'ok'; a: number; b: number; value: number };

type CombRes =
  | 'empty'
  | 'invalid'
  | 'divzero'
  | 'overflow'
  | { kind: 'ok'; m: number; e: number; lines: string[]; value: number };

export default function ScientificNotationCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<SciMode>('to-sci');
  const [decStr, setDecStr] = useState('45200');
  const [daStr, setDaStr] = useState('3.52');
  const [dbStr, setDbStr] = useState('4');
  const [m1, setM1] = useState('6.2');
  const [e1Str, setE1Str] = useState('3');
  const [m2, setM2] = useState('5');
  const [e2Str, setE2Str] = useState('4');

  const sci = useMemo<ToSciRes>(() => {
    const t = decStr.trim();
    if (t === '') return 'empty';
    const x = parseFloat(t.replace(/,/g, ''));
    if (!isFinite(x)) return 'invalid';
    const { m, e } = toSci(x);
    const engE = Math.floor(e / 3) * 3;
    const engM = x === 0 ? 0 : Number((x / Math.pow(10, engE)).toPrecision(12));
    const back = Number(`${m}e${e}`);
    return { kind: 'ok', x, m, e, engM, engE, back };
  }, [decStr]);

  const dec = useMemo<ToDecRes>(() => {
    if (daStr.trim() === '' || dbStr.trim() === '') return 'empty';
    const a = parseFloat(daStr);
    const b = Math.trunc(parseFloat(dbStr));
    if (!isFinite(a) || !isFinite(b)) return 'invalid';
    if (a === 0) return { kind: 'ok', a, b, value: 0 };
    const v = Number(`${a}e${b}`);
    if (!isFinite(v)) return 'overflow';
    if (v === 0) return 'underflow';
    return { kind: 'ok', a, b, value: v };
  }, [daStr, dbStr]);

  const comb = useMemo<CombRes>(() => {
    if (m1.trim() === '' || m2.trim() === '' || e1Str.trim() === '' || e2Str.trim() === '') return 'empty';
    const a1 = parseFloat(m1);
    const a2 = parseFloat(m2);
    const b1 = Math.trunc(parseFloat(e1Str));
    const b2 = Math.trunc(parseFloat(e2Str));
    if (!isFinite(a1) || !isFinite(a2) || !isFinite(b1) || !isFinite(b2)) return 'invalid';
    const isMul = mode === 'mul';
    if (!isMul && a2 === 0) return 'divzero';
    const lines: string[] = [];
    const m0 = isMul ? a1 * a2 : a1 / a2;
    const e0 = isMul ? b1 + b2 : b1 - b2;
    lines.push(`mantissa: ${trimNum(a1)} ${isMul ? '×' : '÷'} ${trimNum(a2)} = ${trimNum(m0)}`);
    lines.push(`exponent: ${b1} ${isMul ? '+' : '−'} ${b2} = ${e0}`);
    if (!isFinite(m0)) return 'overflow';
    if (m0 === 0) return { kind: 'ok', m: 0, e: 0, lines, value: 0 };
    let m = m0;
    let e = e0;
    const k = Math.floor(Math.log10(Math.abs(m0)));
    if (k !== 0) {
      m = m0 / Math.pow(10, k);
      e = e0 + k;
      lines.push(`renormalize: ${trimNum(m0)} × 10^${e0} = ${trimNum(m)} × 10^${e}`);
    }
    if (Math.abs(m) >= 10) {
      m /= 10;
      e += 1;
      lines.push('adjust: mantissa ≥ 10 → shift once more');
    } else if (Math.abs(m) < 1) {
      m *= 10;
      e -= 1;
      lines.push('adjust: mantissa < 1 → shift once more');
    }
    m = Number(m.toPrecision(12));
    const value = Number(`${m}e${e}`);
    if (!isFinite(value)) return 'overflow';
    return { kind: 'ok', m, e, lines, value };
  }, [m1, e1Str, m2, e2Str, mode]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  const activeComb = mode === 'mul' || mode === 'div';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Scientific Notation Calculator"
      seoTitle="Scientific Notation Calculator"
      seoDescription="Convert to and from scientific notation, or multiply and divide directly in a×10^b form."
      icon={Type}
      statusNote="100% on-device"
      tagline="Convert to and from scientific notation, or multiply and divide directly in a×10^b form."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mode */}
              <div>
                <label htmlFor="scinot-mode" className={labelCls}>Mode</label>
                <Select value={mode} onValueChange={(v) => setMode(v as SciMode)}>
                  <SelectTrigger id="scinot-mode" className="h-11 w-full text-sm" aria-label="Scientific notation mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="to-sci">To Scientific Notation</SelectItem>
                    <SelectItem value="to-dec">To Decimal (a×10^b → decimal)</SelectItem>
                    <SelectItem value="mul">Multiply (a₁×10^b₁) × (a₂×10^b₂)</SelectItem>
                    <SelectItem value="div">Divide (a₁×10^b₁) ÷ (a₂×10^b₂)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* to-sci */}
              {mode === 'to-sci' && (
                <>
                  <div>
                    <label htmlFor="scinot-dec" className={labelCls}>Decimal Number</label>
                    <NumberInput id="scinot-dec" type="number" inputMode="decimal" step="any" className={inputCls} value={decStr} onChange={(e) => setDecStr(e.target.value)} aria-label="Decimal number to convert" />
                    <p className="text-[9px] text-muted-foreground/70 mt-1">negative and fractional values allowed</p>
                  </div>

                  {sci === 'empty' && (
                    <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                      <Type className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Enter a decimal number to convert it.</p>
                    </div>
                  )}

                  {sci === 'invalid' && (
                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                      <p className="text-sm font-semibold text-red-500">Enter a valid finite decimal number.</p>
                    </div>
                  )}

                  {typeof sci === 'object' && sci.kind === 'ok' && (
                    <>
                      <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                        <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Scientific Notation</div>
                        <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none break-all">{sciText(sci.m, sci.e)}</div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Mantissa a</div>
                          <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground break-all">{trimNum(sci.m)}</div>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Exponent b</div>
                          <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{sci.e}</div>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Engineering Form</div>
                          <div className="mt-0.5 font-mono text-[13px] sm:text-sm font-bold text-foreground break-all">{sciText(sci.engM, sci.engE)}</div>
                        </div>
                        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Back-Check</div>
                          <div className="mt-0.5 font-mono text-[13px] sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 break-all">{sciText(sci.m, sci.e)} = {fmtNum(sci.back)}</div>
                        </div>
                      </div>
                      <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                        <span className="font-bold text-foreground">{fmtNum(sci.x)}</span> shifts the decimal {Math.abs(sci.e)} place{Math.abs(sci.e) === 1 ? '' : 's'} {sci.e > 0 ? 'left' : sci.e < 0 ? 'right' : 'nowhere'} to <span className="font-bold text-signal">{trimNum(sci.m)}</span>, so b = {sci.e}. Engineering notation keeps b divisible by 3: {sciText(sci.engM, sci.engE)}.
                      </p>
                    </>
                  )}
                </>
              )}

              {/* to-dec */}
              {mode === 'to-dec' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="scinot-a" className={labelCls}>Mantissa a</label>
                      <NumberInput id="scinot-a" type="number" inputMode="decimal" step="any" className={inputCls} value={daStr} onChange={(e) => setDaStr(e.target.value)} aria-label="Mantissa a" />
                    </div>
                    <div>
                      <label htmlFor="scinot-b" className={labelCls}>Exponent b</label>
                      <NumberInput id="scinot-b" type="number" inputMode="numeric" step="1" className={inputCls} value={dbStr} onChange={(e) => setDbStr(e.target.value)} aria-label="Exponent b" />
                    </div>
                  </div>

                  {dec === 'empty' && (
                    <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                      <Hash className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Enter a mantissa and exponent to expand back to decimal.</p>
                    </div>
                  )}

                  {(dec === 'invalid' || dec === 'overflow' || dec === 'underflow') && (
                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                      <p className="text-sm font-semibold text-red-500">
                        {dec === 'invalid' && 'Enter valid numeric mantissa and integer exponent values.'}
                        {dec === 'overflow' && 'The value overflows the 64-bit float range (≈ ±1.8 × 10³⁰⁸).'}
                        {dec === 'underflow' && 'The value underflows to zero — it is smaller than a 64-bit float can represent.'}
                      </p>
                    </div>
                  )}

                  {typeof dec === 'object' && dec.kind === 'ok' && (
                    <>
                      <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                        <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Decimal Value</div>
                        <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none break-all">{fmtNum(dec.value)}</div>
                        <div className="mt-2 font-mono text-[12px] sm:text-sm font-bold text-foreground break-all">{sciText(dec.a, dec.b)} = {fmtNum(dec.value)}</div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Mantissa a</div>
                          <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground break-all">{trimNum(dec.a)}</div>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Exponent b</div>
                          <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{dec.b}</div>
                        </div>
                      </div>
                      <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                        Expansion parses the exponent directly instead of multiplying by 10 step by step, so <span className="font-bold text-foreground">{sciText(dec.a, dec.b)}</span> = <span className="font-bold text-signal">{fmtNum(dec.value)}</span> with no float drift.
                      </p>
                    </>
                  )}
                </>
              )}

              {/* mul / div */}
              {activeComb && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="scinot-m1" className={labelCls}>Mantissa a₁</label>
                      <NumberInput id="scinot-m1" type="number" inputMode="decimal" step="any" className={inputCls} value={m1} onChange={(e) => setM1(e.target.value)} aria-label="First mantissa" />
                    </div>
                    <div>
                      <label htmlFor="scinot-e1" className={labelCls}>Exponent b₁</label>
                      <NumberInput id="scinot-e1" type="number" inputMode="numeric" step="1" className={inputCls} value={e1Str} onChange={(e) => setE1Str(e.target.value)} aria-label="First exponent" />
                    </div>
                    <div>
                      <label htmlFor="scinot-m2" className={labelCls}>Mantissa a₂</label>
                      <NumberInput id="scinot-m2" type="number" inputMode="decimal" step="any" className={inputCls} value={m2} onChange={(e) => setM2(e.target.value)} aria-label="Second mantissa" />
                    </div>
                    <div>
                      <label htmlFor="scinot-e2" className={labelCls}>Exponent b₂</label>
                      <NumberInput id="scinot-e2" type="number" inputMode="numeric" step="1" className={inputCls} value={e2Str} onChange={(e) => setE2Str(e.target.value)} aria-label="Second exponent" />
                    </div>
                  </div>

                  {comb === 'empty' && (
                    <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                      <Sigma className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Fill both mantissas and both exponents to combine the values.</p>
                    </div>
                  )}

                  {(comb === 'invalid' || comb === 'divzero' || comb === 'overflow') && (
                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                      <p className="text-sm font-semibold text-red-500">
                        {comb === 'invalid' && 'Enter valid numeric mantissas and integer exponents.'}
                        {comb === 'divzero' && 'Division by zero — mantissa a₂ cannot be 0.'}
                        {comb === 'overflow' && 'The result overflows the 64-bit float range (≈ ±1.8 × 10³⁰⁸).'}
                      </p>
                    </div>
                  )}

                  {typeof comb === 'object' && comb.kind === 'ok' && (
                    <>
                      <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                        <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">{mode === 'mul' ? 'Product' : 'Quotient'}</div>
                        <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none break-all">{sciText(comb.m, comb.e)}</div>
                        <div className="mt-2 font-mono text-[12px] sm:text-sm font-bold text-foreground break-all">= {fmtNum(comb.value)}</div>
                      </div>
                      <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Mantissa</div>
                          <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground break-all">{trimNum(comb.m)}</div>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Exponent</div>
                          <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{comb.e}</div>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Decimal Form</div>
                          <div className="mt-0.5 font-mono text-[13px] sm:text-sm font-bold text-foreground break-all">{fmtNum(comb.value)}</div>
                        </div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Steps</div>
                        <div className="space-y-1">
                          {comb.lines.map((line, i) => (
                            <div key={i} className="font-mono text-[11px] font-bold text-foreground">{line}</div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          {/* RIGHT — how-it-works facts card */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>How It Works</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-2.5 py-2">
              {FACTS.map((f) => (
                <div key={f.rule} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2.5">
                  <div className="font-mono text-[12px] font-bold text-foreground">{f.rule}</div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{f.desc}</div>
                </div>
              ))}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Normalization, exponent arithmetic, and renormalization run live as you edit any field on the left.
            </p>
          </div>
        </div>
      }
    />
  );
}
