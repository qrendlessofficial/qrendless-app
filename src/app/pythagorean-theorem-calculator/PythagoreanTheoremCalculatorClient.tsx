'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Square, Ruler, FunctionSquare, CheckCircle2 } from '@/components/shared/sprite-icons';

/**
 * Pythagorean Theorem Calculator — solve a² + b² = c² for any missing side.
 *
 *   find c →  c = √(a² + b²)        (legs a, b known)
 *   find a →  a = √(c² − b²)        (leg b + hypotenuse c known; guard c > b)
 *   find b →  b = √(c² − a²)        (leg a + hypotenuse c known; guard c > a)
 *
 * Shows a worked equation line with the user's real numbers (e.g. 3² + 4² = 5²),
 * a verification chip (|a² + b² − c²| ≈ 0), and Pythagorean triple detection
 * (3-4-5, 5-12-13, 8-15-17 and any uniform scale).
 * 100% browser-based, pure JS Math — no external libraries, no network.
 */

const FEATURES = [
  { icon: FunctionSquare, title: 'Solve Any Side', desc: 'Pick the unknown — hypotenuse c, leg a, or leg b — enter the other two, and get √(a² + b²), √(c² − b²), or √(c² − a²) instantly with the equation rearranged for you.' },
  { icon: Square, title: 'Worked Equation, Real Numbers', desc: 'See the theorem written with your values — 3² + 4² = 5² — plus the intermediate step like √(9 + 16) = √25, so the math is checkable at a glance.' },
  { icon: CheckCircle2, title: 'Verification + Triple Chips', desc: 'Every answer is re-checked against a² + b² = c² to sub-nanometer precision, and known triples (3-4-5, 5-12-13, 8-15-17, any scale) are flagged automatically.' },
  { icon: Ruler, title: 'Impossible Inputs Caught', desc: 'A hypotenuse that does not exceed the known leg triggers a clear red warning instead of a fake square root of a negative number.' },
];

const HOW_IT_WORKS = [
  { icon: Square, title: '1. Pick the Unknown Side', desc: 'Choose find c, find a, or find b from the dropdown — the two input labels switch to the sides you must provide.' },
  { icon: Ruler, title: '2. Enter Two Sides', desc: 'Type both known lengths. Legs must be positive; when a leg is unknown, the hypotenuse must be strictly longer than the other leg.' },
  { icon: CheckCircle2, title: '3. Check the Worked Equation', desc: 'The solved side, the equation with your numbers plugged in, the verification chip, and a to-scale triangle all update live.' },
];

// ——— formatting + math helpers ———

function fmt(n: number, dp = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  if (Number.isInteger(n) && Math.abs(n) < 1e15) return n.toString();
  const abs = Math.abs(n);
  if (abs !== 0 && (abs < 1e-9 || abs >= 1e15)) return n.toExponential(4);
  return n.toFixed(dp).replace(/\.?0+$/, '');
}

const BASE_TRIPLES: { name: string; p: number; q: number; r: number }[] = [
  { name: '3-4-5', p: 3, q: 4, r: 5 },
  { name: '5-12-13', p: 5, q: 12, r: 13 },
  { name: '8-15-17', p: 8, q: 15, r: 17 },
];

/** Detect a scaled 3-4-5 / 5-12-13 / 8-15-17 triple. Returns e.g. "3-4-5 triple × 2". */
function detectTriple(a: number, b: number, c: number): string | null {
  if (![a, b, c].every((v) => isFinite(v) && v > 0)) return null;
  const sorted = [a, b, c].sort((x, y) => x - y);
  for (const t of BASE_TRIPLES) {
    const k = sorted[0] / t.p;
    if (!(k > 0) || !isFinite(k)) continue;
    const eps = 1e-6 * Math.max(1, sorted[2]);
    if (Math.abs(sorted[1] - t.q * k) <= eps && Math.abs(sorted[2] - t.r * k) <= eps) {
      return k === 1 ? `${t.name} triple` : `${t.name} triple × ${fmt(k, 4)}`;
    }
  }
  return null;
}

// ——— to-scale SVG diagram ———

function TriangleDiagram({ a, b, c, angA, angB }: { a: number; b: number; c: number; angA: number; angB: number }) {
  const VB_W = 380, VB_H = 300, PAD = 56;
  if (![a, b, c].every((v) => isFinite(v) && v > 0)) {
    return (
      <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
        <Ruler className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">Enter two valid sides to draw the triangle.</p>
      </div>
    );
  }
  const s = Math.min((VB_W - 2 * PAD) / b, (VB_H - 2 * PAD) / a);
  const ox = (VB_W - b * s) / 2;
  const oy = (VB_H + a * s) / 2;
  const x2 = ox + b * s;
  const y2 = oy - a * s;
  const q = Math.max(8, Math.min(16, 0.22 * Math.min(a, b) * s));
  const midX = ox + (b * s) / 2;
  const midY = oy - (a * s) / 2;
  const lblStyle = { fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700 } as const;
  const angStyle = { fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700 } as const;

  return (
    <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="h-auto w-full" role="img"
      aria-label={`Right triangle to scale: legs a = ${fmt(a)} and b = ${fmt(b)}, hypotenuse c = ${fmt(c)}`}>
      <polygon points={`${ox},${oy} ${x2},${oy} ${ox},${y2}`} fill={CHART_PRIMARY} fillOpacity={0.08} stroke={CHART_PRIMARY} strokeWidth={2} strokeLinejoin="round" />
      <path d={`M ${ox + q} ${oy} L ${ox + q} ${oy - q} L ${ox} ${oy - q}`} fill="none" stroke={CHART_SIGNAL} strokeWidth={2} />
      {[`${ox},${oy}`, `${x2},${oy}`, `${ox},${y2}`].map((p, i) => {
        const [cx, cy] = p.split(',').map(Number);
        return <circle key={i} cx={cx} cy={cy} r={3} fill={CHART_INK} />;
      })}
      <text x={ox + 12} y={midY + 4} textAnchor="start" className="fill-foreground" style={lblStyle}>a = {fmt(a)}</text>
      <text x={midX} y={oy + 20} textAnchor="middle" className="fill-foreground" style={lblStyle}>b = {fmt(b)}</text>
      <text x={midX + (b / c) * 22} y={midY - (a / c) * 22} textAnchor="middle" className="fill-foreground" style={lblStyle}>c = {fmt(c)}</text>
      <text x={x2 - 12} y={oy - 14} textAnchor="end" className="fill-muted-foreground" style={angStyle}>A {fmt(angA)}°</text>
      <text x={ox + 12} y={y2 + 20} textAnchor="start" className="fill-muted-foreground" style={angStyle}>B {fmt(angB)}°</text>
    </svg>
  );
}

interface Props { faqs: { q: string; a: string }[] }

type Solve = 'c' | 'a' | 'b';

export default function PythagoreanTheoremCalculatorClient({ faqs }: Props) {
  const [solve, setSolve] = useState<Solve>('c');
  const [p, setP] = useState<number>(3);
  const [q, setQ] = useState<number>(4);

  const parseNum = (s: string): number => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const changeSolve = (m: Solve) => {
    setSolve(m);
    if (m === 'c') { setP(3); setQ(4); }
    else if (m === 'a') { setP(4); setQ(5); }
    else { setP(3); setQ(5); }
  };

  const res = useMemo(() => {
    let a = NaN, b = NaN, c = NaN;
    let invalid: string | null = null;

    if (solve === 'c') {
      a = p; b = q;
      if (!(a > 0) || !(b > 0)) invalid = 'Both legs must be greater than 0.';
      else c = Math.sqrt(a * a + b * b);
    } else if (solve === 'a') {
      b = p; c = q;
      if (!(b > 0) || !(c > 0)) invalid = 'Side lengths must be greater than 0.';
      else if (c <= b) invalid = 'Hypotenuse c must be greater than leg b — otherwise c² − b² goes negative and no real leg exists.';
      else a = Math.sqrt(c * c - b * b);
    } else {
      a = p; c = q;
      if (!(a > 0) || !(c > 0)) invalid = 'Side lengths must be greater than 0.';
      else if (c <= a) invalid = 'Hypotenuse c must be greater than leg a — otherwise c² − a² goes negative and no real leg exists.';
      else b = Math.sqrt(c * c - a * a);
    }

    if (invalid) return { invalid, a: NaN, b: NaN, c: NaN, residual: NaN, triple: null };
    const residual = Math.abs(a * a + b * b - c * c);
    return { invalid: null, a, b, c, residual, triple: detectTriple(a, b, c) };
  }, [solve, p, q]);

  const angA = res.invalid ? NaN : Math.atan2(res.a, res.b) * (180 / Math.PI);
  const angB = res.invalid ? NaN : 90 - angA;

  // Worked equation line with the user's actual values.
  const worked = res.invalid
    ? ''
    : solve === 'c'
      ? `${fmt(res.a)}² + ${fmt(res.b)}² = ${fmt(res.c)}²`
      : solve === 'a'
        ? `${fmt(res.c)}² − ${fmt(res.b)}² = ${fmt(res.a)}²`
        : `${fmt(res.c)}² − ${fmt(res.a)}² = ${fmt(res.b)}²`;

  const workedSub = res.invalid
    ? ''
    : solve === 'c'
      ? `c = √(${fmt(res.a)}² + ${fmt(res.b)}²) = √${fmt(res.a * res.a + res.b * res.b, 4)} = ${fmt(res.c)}`
      : solve === 'a'
        ? `a = √(${fmt(res.c)}² − ${fmt(res.b)}²) = √${fmt(res.c * res.c - res.b * res.b, 4)} = ${fmt(res.a)}`
        : `b = √(${fmt(res.c)}² − ${fmt(res.a)}²) = √${fmt(res.c * res.c - res.a * res.a, 4)} = ${fmt(res.b)}`;

  const verified = !res.invalid && res.residual <= 1e-9 * Math.max(1, res.c * res.c);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  const pLabel = solve === 'c' ? 'Leg a' : solve === 'a' ? 'Leg b' : 'Leg a';
  const qLabel = solve === 'c' ? 'Leg b' : 'Hypotenuse c';
  const solvedName = solve === 'c' ? 'Hypotenuse c' : solve === 'a' ? 'Leg a' : 'Leg b';
  const solvedVal = solve === 'c' ? res.c : solve === 'a' ? res.a : res.b;

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Pythagorean Theorem Calculator"
      seoTitle="Pythagorean Theorem Calculator"
      seoDescription="Solve a² + b² = c² for the hypotenuse or either leg, with a worked equation, verification, and Pythagorean triple detection."
      icon={Square}
      statusNote="100% on-device"
      tagline="Enter two of a, b, c — get the third with the full worked equation."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Solve-for select */}
              <div>
                <label className={labelCls} htmlFor="pt-solve">Solve For</label>
                <Select value={solve} onValueChange={(v) => changeSolve(v as Solve)}>
                  <SelectTrigger id="pt-solve" className={`${inputCls} w-full`} aria-label="Which side to solve for">
                    <SelectValue placeholder="Choose the unknown side" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="c">Hypotenuse c (from legs a, b)</SelectItem>
                    <SelectItem value="a">Leg a (from leg b + hypotenuse c)</SelectItem>
                    <SelectItem value="b">Leg b (from leg a + hypotenuse c)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="pt-p">{pLabel}</label>
                  <NumberInput id="pt-p" type="number" inputMode="decimal" step="any" min={0} value={p || ''} onChange={(e) => setP(parseNum(e.target.value))} className={inputCls} placeholder="3" />
                </div>
                <div>
                  <label className={labelCls} htmlFor="pt-q">{qLabel}</label>
                  <NumberInput id="pt-q" type="number" inputMode="decimal" step="any" min={0} value={q || ''} onChange={(e) => setQ(parseNum(e.target.value))} className={inputCls} placeholder="4" />
                </div>
              </div>

              {/* Invalid state */}
              {res.invalid && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">{res.invalid}</p>
                </div>
              )}

              {/* Results */}
              {!res.invalid && (
                <>
                  {/* Primary solved side */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{solvedName}</div>
                    <div className="mt-1 text-3xl font-bold font-mono text-signal leading-none sm:text-4xl">{fmt(solvedVal)}</div>
                  </div>

                  {/* Worked equation */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-center">
                    <div className="font-mono text-base font-bold text-foreground tabular-nums sm:text-lg">{worked}</div>
                    <div className="mt-1 font-mono text-[11px] text-muted-foreground tabular-nums">{workedSub}</div>
                  </div>

                  {/* Verification + triple chips */}
                  <div className="grid grid-cols-1 gap-2.5">
                    {verified && (
                      <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                        <span className="text-[12px] font-semibold text-emerald-600 dark:text-emerald-400">Verified — a² + b² = c² holds (residual {fmt(res.residual, 6)})</span>
                      </div>
                    )}
                    {res.triple && (
                      <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                        <Square className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                        <span className="text-[12px] font-semibold text-emerald-600 dark:text-emerald-400">Pythagorean triple detected — {res.triple}</span>
                      </div>
                    )}
                  </div>

                  {/* All three sides */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Leg a</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(res.a)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Leg b</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(res.b)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Hypotenuse c</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(res.c)}</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Sides <span className="font-bold text-foreground">{fmt(res.a)}</span>, <span className="font-bold text-foreground">{fmt(res.b)}</span>, <span className="font-bold text-signal">{fmt(res.c)}</span> form a right triangle with acute angles <span className="font-bold text-foreground">{fmt(angA)}°</span> and <span className="font-bold text-foreground">{fmt(angB)}°</span> — angles that always sum to 90°.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live to-scale diagram */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Diagram</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {res.invalid ? (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Ruler className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">Fix the inputs to draw the theorem at work.</p>
                </div>
              ) : (
                <TriangleDiagram a={res.a} b={res.b} c={res.c} angA={angA} angB={angB} />
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you type — legs stay in true proportion and the orange square marks the right angle the theorem is built on.
            </p>
          </div>
        </div>
      }
    />
  );
}
