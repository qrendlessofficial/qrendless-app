'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Ruler, Shapes, FunctionSquare, Scale } from '@/components/shared/sprite-icons';

/**
 * Right Triangle Calculator — solve any right triangle from two knowns.
 *
 * Right angle at C; side a opposite angle A; side b opposite angle B.
 *   legs a, b        →  c = √(a² + b²),  A = atan(a/b),   B = 90° − A
 *   leg a + hyp c    →  b = √(c² − a²),  A = asin(a/c),   B = 90° − A
 *   leg a + angle A  →  b = a / tan(A),   c = a / sin(A),  B = 90° − A
 *   area = ½ab,  perimeter = a + b + c
 *
 * Guards: sides > 0, 0° < A < 90° exclusive, hypotenuse must exceed the leg.
 * Pythagorean triple detection: 3-4-5, 5-12-13, 8-15-17 and any uniform scale.
 * 100% browser-based, pure JS Math — no external libraries, no network.
 */

const FEATURES = [
  { icon: Ruler, title: 'Three Ways to Solve', desc: 'Pick any pair of knowns — legs a + b, a leg plus the hypotenuse, or a leg plus acute angle A — and the calculator fills in everything else with the matching Pythagorean or trig formula.' },
  { icon: Shapes, title: 'Pythagorean Triple Detection', desc: 'Recognizes the 3-4-5, 5-12-13, and 8-15-17 families at any scale, so a 30-40-50 triangle is flagged as the 3-4-5 triple × 10 — handy for layout work where whole numbers matter.' },
  { icon: FunctionSquare, title: 'Area + Perimeter Included', desc: 'Beyond the sides and both acute angles you get the area (½ab) and the perimeter (a + b + c), recomputed live on every keystroke — no calculate button.' },
  { icon: Scale, title: 'To-Scale Diagram', desc: 'A live SVG drawing keeps both legs in true proportion, marks the 90° corner with a square, and labels every side and angle as the numbers change.' },
];

const HOW_IT_WORKS = [
  { icon: Ruler, title: '1. Choose Your Two Knowns', desc: 'Select legs a + b, leg a + hypotenuse c, or leg a + angle A from the dropdown — the input labels update to match.' },
  { icon: FunctionSquare, title: '2. Enter the Values', desc: 'Type both values. Guards reject impossible triangles: non-positive sides, angles outside 0-90°, or a hypotenuse shorter than the leg.' },
  { icon: Scale, title: '3. Read the Full Triangle', desc: 'Both missing sides, both acute angles, the area, and the perimeter appear instantly beside a to-scale diagram with the right-angle mark.' },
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
  if (![a, b, c, angA, angB].every((v) => isFinite(v) && v >= 0)) {
    return (
      <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
        <Ruler className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">Enter two valid knowns to draw the triangle.</p>
      </div>
    );
  }
  const s = Math.min((VB_W - 2 * PAD) / b, (VB_H - 2 * PAD) / a);
  const ox = (VB_W - b * s) / 2;          // right angle corner x (bottom-left)
  const oy = (VB_H + a * s) / 2;          // bottom edge y
  const x2 = ox + b * s;                  // bottom-right vertex (angle A)
  const y2 = oy - a * s;                  // top-left vertex (angle B)
  const q = Math.max(8, Math.min(16, 0.22 * Math.min(a, b) * s));
  const midX = ox + (b * s) / 2;
  const midY = oy - (a * s) / 2;
  const lblStyle = { fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700 } as const;
  const angStyle = { fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700 } as const;

  return (
    <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="h-auto w-full" role="img"
      aria-label={`Right triangle to scale: legs a = ${fmt(a)} and b = ${fmt(b)}, hypotenuse c = ${fmt(c)}, angle A = ${fmt(angA)} degrees, angle B = ${fmt(angB)} degrees`}>
      <polygon points={`${ox},${oy} ${x2},${oy} ${ox},${y2}`} fill={CHART_PRIMARY} fillOpacity={0.08} stroke={CHART_PRIMARY} strokeWidth={2} strokeLinejoin="round" />
      {/* right-angle square mark at C */}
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

type Mode = 'legs' | 'leg-hyp' | 'leg-angle';

export default function RightTriangleCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<Mode>('legs');
  const [x, setX] = useState<number>(3);
  const [y, setY] = useState<number>(4);

  const parseNum = (s: string): number => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const changeMode = (m: Mode) => {
    setMode(m);
    if (m === 'legs') { setX(3); setY(4); }
    else if (m === 'leg-hyp') { setX(3); setY(5); }
    else { setX(3); setY(36.87); }
  };

  const res = useMemo(() => {
    let a = NaN, b = NaN, c = NaN, angA = NaN, angB = NaN;
    let invalid: string | null = null;

    if (mode === 'legs') {
      a = x; b = y;
      if (!(a > 0) || !(b > 0)) invalid = 'Both legs must be greater than 0.';
      else { c = Math.sqrt(a * a + b * b); angA = Math.atan2(a, b) * (180 / Math.PI); angB = 90 - angA; }
    } else if (mode === 'leg-hyp') {
      a = x; c = y;
      if (!(a > 0) || !(c > 0)) invalid = 'Side lengths must be greater than 0.';
      else if (c <= a) invalid = 'Hypotenuse c must be greater than leg a — the hypotenuse is always the longest side.';
      else { b = Math.sqrt(c * c - a * a); angA = Math.asin(a / c) * (180 / Math.PI); angB = 90 - angA; }
    } else {
      a = x; angA = y;
      if (!(a > 0)) invalid = 'Leg a must be greater than 0.';
      else if (!(angA > 0 && angA < 90)) invalid = 'Angle A must be strictly between 0° and 90° (the other acute angle takes the rest of 90°).';
      else { const rad = (angA * Math.PI) / 180; b = a / Math.tan(rad); c = a / Math.sin(rad); angB = 90 - angA; }
    }

    if (invalid) return { invalid, a: NaN, b: NaN, c: NaN, angA: NaN, angB: NaN, area: NaN, perim: NaN, triple: null };
    const area = 0.5 * a * b;
    const perim = a + b + c;
    return { invalid: null, a, b, c, angA, angB, area, perim, triple: detectTriple(a, b, c) };
  }, [mode, x, y]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  const xLabel = mode === 'leg-angle' ? 'Leg a (opposite ∠A)' : 'Leg a';
  const yLabel = mode === 'legs' ? 'Leg b' : mode === 'leg-hyp' ? 'Hypotenuse c' : 'Angle A (degrees)';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Right Triangle Calculator"
      seoTitle="Right Triangle Calculator"
      seoDescription="Solve any right triangle from two knowns — legs, leg + hypotenuse, or leg + angle — with sides, acute angles, area, and perimeter."
      icon={Ruler}
      statusNote="100% on-device"
      tagline="Two knowns in — every side, angle, area, and perimeter out."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Knowns select */}
              <div>
                <label className={labelCls} htmlFor="rt-mode">Two Known Values</label>
                <Select value={mode} onValueChange={(v) => changeMode(v as Mode)}>
                  <SelectTrigger id="rt-mode" className={`${inputCls} w-full`} aria-label="Choose which two values you know">
                    <SelectValue placeholder="Choose two knowns" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="legs">Legs a + b</SelectItem>
                    <SelectItem value="leg-hyp">Leg a + hypotenuse c</SelectItem>
                    <SelectItem value="leg-angle">Leg a + angle A</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="rt-x">{xLabel}</label>
                  <NumberInput id="rt-x" type="number" inputMode="decimal" step="any" min={0} value={x || ''} onChange={(e) => setX(parseNum(e.target.value))} className={inputCls} placeholder="3" />
                </div>
                <div>
                  <label className={labelCls} htmlFor="rt-y">{yLabel}</label>
                  <NumberInput id="rt-y" type="number" inputMode="decimal" step="any" min={0} max={mode === 'leg-angle' ? 90 : undefined} value={y || ''} onChange={(e) => setY(parseNum(e.target.value))} className={inputCls} placeholder={mode === 'leg-angle' ? '36.87' : '4'} />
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
                  {/* Triple chip */}
                  {res.triple && (
                    <div className="flex items-center justify-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                      <Shapes className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                      <span className="text-[12px] font-semibold text-emerald-600 dark:text-emerald-400">Pythagorean triple detected — {res.triple}</span>
                    </div>
                  )}

                  {/* Sides */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Leg a</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(res.a)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Leg b</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(res.b)}</div>
                    </div>
                    <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Hypotenuse c</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmt(res.c)}</div>
                    </div>
                  </div>

                  {/* Angles */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Angle A (opposite a)</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(res.angA)}°</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Angle B (opposite b)</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(res.angB)}°</div>
                    </div>
                  </div>

                  {/* Area + perimeter */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Area = ½ab</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(res.area)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Perimeter a+b+c</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(res.perim)}</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Legs <span className="font-bold text-foreground">{fmt(res.a)}</span> × <span className="font-bold text-foreground">{fmt(res.b)}</span> give hypotenuse <span className="font-bold text-signal">{fmt(res.c)}</span> — area <span className="font-bold text-foreground">{fmt(res.area)}</span>, perimeter <span className="font-bold text-foreground">{fmt(res.perim)}</span>, and the acute angles <span className="font-bold text-foreground">{fmt(res.angA)}°</span> + <span className="font-bold text-foreground">{fmt(res.angB)}°</span> = 90°.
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
                  <p className="text-sm text-muted-foreground">Fix the inputs to draw your triangle.</p>
                </div>
              ) : (
                <TriangleDiagram a={res.a} b={res.b} c={res.c} angA={res.angA} angB={res.angB} />
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you type — both legs stay in true proportion, the orange square marks the 90° corner at C.
            </p>
          </div>
        </div>
      }
    />
  );
}
