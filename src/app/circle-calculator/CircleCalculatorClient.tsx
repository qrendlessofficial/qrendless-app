'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Circle, Sigma, Ruler, Scale } from '@/components/shared/sprite-icons';

/**
 * Circle Calculator — give any ONE of radius / diameter / circumference / area,
 * solve all four.
 *
 *   forward :  d = 2r,  C = 2πr,  A = πr²
 *   reverse :  r = d/2,  r = C/(2π),  r = √(A/π)
 *
 * Defaults r = 5 → d = 10, C = 31.4159, A = 78.5398.
 * Each quantity shows its formula with the user's numbers plugged in.
 * Guards: the given value must be > 0 (a circle with radius ≤ 0 does not exist).
 * 100% browser-based, pure JS Math — no external libraries, no network.
 */

const FEATURES = [
  { icon: Circle, title: 'One Input, Four Answers', desc: 'Type just the radius, diameter, circumference, or area — the calculator reverse-solves the radius and derives all four measurements in the same unit system.' },
  { icon: Sigma, title: 'Formulas With Your Numbers', desc: 'Every result shows its formula with your values plugged in — C = 2πr = 2π × 5 = 31.4159 — so you can verify the arithmetic instead of trusting a black box.' },
  { icon: Ruler, title: 'True Reverse Solving', desc: 'Circumference in hand? r = C / 2π. Working from area? r = √(A / π). The tool uses the exact inverse formulas, not guess-and-check approximations.' },
  { icon: Scale, title: 'To-Scale Circle View', desc: 'A live diagram draws the circle with its radius line and dashed diameter in true proportion, updating as you edit the single input.' },
];

const HOW_IT_WORKS = [
  { icon: Ruler, title: '1. Pick What You Know', desc: 'Choose radius, diameter, circumference, or area from the dropdown — the single input relabels to match.' },
  { icon: Sigma, title: '2. Enter the Value', desc: 'Type your measurement. It must be greater than zero; the tool guards against zero, negatives, and empty fields.' },
  { icon: Circle, title: '3. Read All Four', desc: 'Radius, diameter, circumference, and area appear as big stat cards, each with its formula worked out using your numbers.' },
];

// ——— formatting + diagram ———

function fmt(n: number, dp = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  if (Number.isInteger(n) && Math.abs(n) < 1e15) return n.toString();
  const abs = Math.abs(n);
  if (abs !== 0 && (abs < 1e-9 || abs >= 1e15)) return n.toExponential(4);
  return n.toFixed(dp).replace(/\.?0+$/, '');
}

function CircleDiagram({ r, d }: { r: number; d: number }) {
  const VB_W = 340, VB_H = 300;
  if (!(r > 0) || !isFinite(r)) {
    return (
      <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
        <Circle className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">Enter a positive value to draw the circle.</p>
      </div>
    );
  }
  const cx = VB_W / 2, cy = VB_H / 2;
  const R = Math.min(VB_W, VB_H) / 2 - 44;
  // radius line drawn 40° above horizontal (screen coords: negative sin = up)
  const ux = Math.cos((-40 * Math.PI) / 180), uy = Math.sin((-40 * Math.PI) / 180);
  const rx2 = cx + R * ux, ry2 = cy + R * uy;
  const midX = cx + (R / 2) * ux, midY = cy + (R / 2) * uy;
  const lblStyle = { fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700 } as const;

  return (
    <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="h-auto w-full" role="img"
      aria-label={`Circle drawn to scale with radius ${fmt(r)} and diameter ${fmt(d)}`}>
      <circle cx={cx} cy={cy} r={R} fill={CHART_PRIMARY} fillOpacity={0.07} stroke={CHART_PRIMARY} strokeWidth={2} />
      {/* dashed diameter */}
      <line x1={cx - R} y1={cy} x2={cx + R} y2={cy} stroke={CHART_SIGNAL} strokeWidth={1.5} strokeDasharray="5 4" />
      <text x={cx + R - 4} y={cy - 10} textAnchor="end" className="fill-muted-foreground" style={lblStyle}>d = {fmt(d)}</text>
      {/* radius line */}
      <line x1={cx} y1={cy} x2={rx2} y2={ry2} stroke={CHART_INK} strokeWidth={2} />
      <circle cx={cx} cy={cy} r={3.5} fill={CHART_INK} />
      <text x={midX + ux * 16} y={midY + uy * 16 + 4} textAnchor="middle" className="fill-foreground" style={lblStyle}>r = {fmt(r)}</text>
    </svg>
  );
}

interface Props { faqs: { q: string; a: string }[] }

type Known = 'radius' | 'diameter' | 'circumference' | 'area';

export default function CircleCalculatorClient({ faqs }: Props) {
  const [known, setKnown] = useState<Known>('radius');
  const [val, setVal] = useState<number>(5);

  const parseNum = (s: string): number => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const res = useMemo(() => {
    if (!(val > 0) || !isFinite(val)) {
      return { invalid: 'The value must be greater than 0 — a circle with no radius does not exist.', r: NaN, d: NaN, C: NaN, A: NaN };
    }
    const TWO_PI = 2 * Math.PI;
    const r = known === 'radius' ? val : known === 'diameter' ? val / 2 : known === 'circumference' ? val / TWO_PI : Math.sqrt(val / Math.PI);
    return { invalid: null, r, d: 2 * r, C: TWO_PI * r, A: Math.PI * r * r };
  }, [known, val]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';
  const knownLabel = known === 'radius' ? 'Radius r' : known === 'diameter' ? 'Diameter d' : known === 'circumference' ? 'Circumference C' : 'Area A';

  // Formula rows with numbers plugged in — "given" row first, then each derived quantity.
  const rows = res.invalid
    ? []
    : known === 'radius'
      ? [
          { sym: 'r', text: `r = ${fmt(res.r, 4)} (given)` },
          { sym: 'd', text: `d = 2r = 2 × ${fmt(res.r, 4)} = ${fmt(res.d, 4)}` },
          { sym: 'C', text: `C = 2πr = 2π × ${fmt(res.r, 4)} = ${fmt(res.C, 4)}` },
          { sym: 'A', text: `A = πr² = π × ${fmt(res.r * res.r, 4)} = ${fmt(res.A, 4)}` },
        ]
      : known === 'diameter'
        ? [
            { sym: 'd', text: `d = ${fmt(val, 4)} (given)` },
            { sym: 'r', text: `r = d / 2 = ${fmt(val, 4)} / 2 = ${fmt(res.r, 4)}` },
            { sym: 'C', text: `C = 2πr = 2π × ${fmt(res.r, 4)} = ${fmt(res.C, 4)}` },
            { sym: 'A', text: `A = πr² = π × ${fmt(res.r * res.r, 4)} = ${fmt(res.A, 4)}` },
          ]
        : known === 'circumference'
          ? [
              { sym: 'C', text: `C = ${fmt(val, 4)} (given)` },
              { sym: 'r', text: `r = C / 2π = ${fmt(val, 4)} / ${fmt(2 * Math.PI, 4)} = ${fmt(res.r, 4)}` },
              { sym: 'd', text: `d = 2r = 2 × ${fmt(res.r, 4)} = ${fmt(res.d, 4)}` },
              { sym: 'A', text: `A = πr² = π × ${fmt(res.r * res.r, 4)} = ${fmt(res.A, 4)}` },
            ]
          : [
              { sym: 'A', text: `A = ${fmt(val, 4)} (given)` },
              { sym: 'r', text: `r = √(A / π) = √(${fmt(val, 4)} / π) = ${fmt(res.r, 4)}` },
              { sym: 'd', text: `d = 2r = 2 × ${fmt(res.r, 4)} = ${fmt(res.d, 4)}` },
              { sym: 'C', text: `C = 2πr = 2π × ${fmt(res.r, 4)} = ${fmt(res.C, 4)}` },
            ];

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Circle Calculator"
      seoTitle="Circle Calculator"
      seoDescription="Enter any one of radius, diameter, circumference, or area — get all four instantly with each formula worked out using your numbers."
      icon={Circle}
      statusNote="100% on-device"
      tagline="One measurement in — radius, diameter, circumference, and area out."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Known quantity select */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="cc-known">I Know…</label>
                  <Select value={known} onValueChange={(v) => setKnown(v as Known)}>
                    <SelectTrigger id="cc-known" className={`${inputCls} w-full`} aria-label="Which circle measurement you know">
                      <SelectValue placeholder="Choose a measurement" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="radius">Radius r</SelectItem>
                      <SelectItem value="diameter">Diameter d</SelectItem>
                      <SelectItem value="circumference">Circumference C</SelectItem>
                      <SelectItem value="area">Area A</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className={labelCls} htmlFor="cc-val">{knownLabel}</label>
                  <NumberInput id="cc-val" type="number" inputMode="decimal" step="any" min={0} value={val || ''} onChange={(e) => setVal(parseNum(e.target.value))} className={inputCls} placeholder="5" />
                </div>
              </div>

              {/* Invalid state */}
              {res.invalid && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">{res.invalid}</p>
                </div>
              )}

              {/* Four big stats */}
              {!res.invalid && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Radius r</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmt(res.r, 4)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Diameter d</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(res.d, 4)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Circumference C</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(res.C, 4)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Area A</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(res.A, 4)}</div>
                    </div>
                  </div>

                  {/* Formulas with numbers plugged in */}
                  <div>
                    <div className={labelCls}>Formulas With Your Numbers</div>
                    <div className="space-y-2">
                      {rows.map((row) => (
                        <div key={row.sym} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-2 font-mono text-[12px] font-semibold text-foreground tabular-nums">
                          {row.text}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Doubling the radius would double the circumference to <span className="font-bold text-foreground">{fmt(2 * res.C, 4)}</span> but quadruple the area to <span className="font-bold text-signal">{fmt(4 * res.A, 4)}</span> — area always outruns circumference because it scales with r².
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
                  <Circle className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">Enter a positive value to draw the circle.</p>
                </div>
              ) : (
                <CircleDiagram r={res.r} d={res.d} />
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you type — the solid line is the radius, the dashed orange line the diameter (2r) across the center.
            </p>
          </div>
        </div>
      }
    />
  );
}
