'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Layers, Sigma, Ruler, Scale } from '@/components/shared/sprite-icons';

/**
 * Surface Area Calculator — 6 shapes, total surface area with breakdowns.
 *
 *   cube      SA = 6s²                          (s=5        → 150)
 *   box       SA = 2(lw + lh + wh)              (5,4,3      → 94)
 *   cylinder  SA = 2πr² + 2πrh                  (r=3, h=10  → 245.0442)
 *   sphere    SA = 4πr²                         (r=5        → 314.1593)
 *   cone      SA = πr² + πr·l,  l = √(r² + h²)  (r=3, h=10  → 126.672)
 *   pyramid   SA = a² + 2a·l,  l = √((a/2)²+h²) (a=6, h=8   → 138.528)
 *
 * Lateral vs base breakdown shown where the shape has distinct parts
 * (cylinder, cone, pyramid) plus face composition for cube and box.
 * Guards: every dimension must be > 0; results guarded against NaN/Infinity.
 * 100% browser-based, pure JS Math — no external libraries, no network.
 */

const FEATURES = [
  { icon: Layers, title: '6 Shapes With Exact Formulas', desc: 'Cube, box, cylinder, sphere, cone, and square pyramid — each computed from its textbook formula, printed with your numbers substituted so you can check every step.' },
  { icon: Sigma, title: 'Lateral vs Base Breakdown', desc: 'Cylinders, cones, and pyramids split into base area and lateral area, with slant height computed via Pythagoras — perfect for pricing open tanks or sheet-metal wraps.' },
  { icon: Ruler, title: 'Slant Height Included', desc: 'The cone and pyramid need slant height l = √(r² + h²) and l = √((a/2)² + h²). The calculator derives it from your vertical height and shows it as its own stat.' },
  { icon: Scale, title: 'Guarded Against Nonsense', desc: 'Zero, negative, or missing dimensions trigger a red warning instead of a fake result — every displayed value is checked for NaN and infinity first.' },
];

const HOW_IT_WORKS = [
  { icon: Layers, title: '1. Pick the Solid', desc: 'Choose the shape from the dropdown — the input fields switch to just the dimensions that shape needs.' },
  { icon: Ruler, title: '2. Enter Dimensions', desc: 'Type radius, height, side, or length values in one consistent unit; all must be greater than zero.' },
  { icon: Sigma, title: '3. Read Total + Breakdown', desc: 'The total surface area appears instantly with the lateral/base split, slant height where relevant, and the formula with your numbers.' },
];

// ——— formatting ———

function fmt(n: number, dp = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  if (Number.isInteger(n) && Math.abs(n) < 1e15) return n.toString();
  const abs = Math.abs(n);
  if (abs !== 0 && (abs < 1e-9 || abs >= 1e15)) return n.toExponential(4);
  return n.toFixed(dp).replace(/\.?0+$/, '');
}

// ——— shape configuration ———

type ShapeKey = 'cube' | 'box' | 'cylinder' | 'sphere' | 'cone' | 'pyramid';
type Dims = Record<string, number>;

type ShapeCfg = {
  name: string;
  formula: string;
  fields: { k: string; label: string; def: number }[];
  compute: (d: Dims) => { sa: number; extra: Dims };
  breakdown: (d: Dims, extra: Dims) => { label: string; formula: string; value: number }[];
  plugged: (d: Dims, sa: number, extra: Dims) => string[];
};

const SHAPE_CFG: Record<ShapeKey, ShapeCfg> = {
  cube: {
    name: 'Cube', formula: 'SA = 6s²',
    fields: [{ k: 's', label: 'Side s', def: 5 }],
    compute: (d) => ({ sa: 6 * d.s * d.s, extra: {} }),
    breakdown: (d) => [
      { label: 'One face', formula: 's²', value: d.s * d.s },
      { label: 'All six faces', formula: '6 × s²', value: 6 * d.s * d.s },
    ],
    plugged: (d, sa) => [`SA = 6s² = 6 × ${fmt(d.s)}² = 6 × ${fmt(d.s * d.s, 4)} = ${fmt(sa, 4)}`],
  },
  box: {
    name: 'Rectangular Box', formula: 'SA = 2(lw + lh + wh)',
    fields: [
      { k: 'l', label: 'Length l', def: 5 },
      { k: 'w', label: 'Width w', def: 4 },
      { k: 'h', label: 'Height h', def: 3 },
    ],
    compute: (d) => ({ sa: 2 * (d.l * d.w + d.l * d.h + d.w * d.h), extra: {} }),
    breakdown: (d) => [
      { label: 'Top + Bottom', formula: '2lw', value: 2 * d.l * d.w },
      { label: 'Front + Back', formula: '2lh', value: 2 * d.l * d.h },
      { label: 'Left + Right', formula: '2wh', value: 2 * d.w * d.h },
    ],
    plugged: (d, sa) => [
      `SA = 2(lw + lh + wh)`,
      `= 2(${fmt(d.l * d.w, 4)} + ${fmt(d.l * d.h, 4)} + ${fmt(d.w * d.h, 4)}) = ${fmt(sa, 4)}`,
    ],
  },
  cylinder: {
    name: 'Cylinder', formula: 'SA = 2πr² + 2πrh',
    fields: [
      { k: 'r', label: 'Radius r', def: 3 },
      { k: 'h', label: 'Height h', def: 10 },
    ],
    compute: (d) => ({ sa: 2 * Math.PI * d.r * d.r + 2 * Math.PI * d.r * d.h, extra: {} }),
    breakdown: (d) => [
      { label: 'Base circles', formula: '2πr²', value: 2 * Math.PI * d.r * d.r },
      { label: 'Lateral (tube)', formula: '2πrh', value: 2 * Math.PI * d.r * d.h },
    ],
    plugged: (d, sa) => [
      `SA = 2πr² + 2πrh = 2π × ${fmt(d.r)}² + 2π × ${fmt(d.r)} × ${fmt(d.h)}`,
      `= ${fmt(2 * Math.PI * d.r * d.r, 4)} + ${fmt(2 * Math.PI * d.r * d.h, 4)} = ${fmt(sa, 4)}`,
    ],
  },
  sphere: {
    name: 'Sphere', formula: 'SA = 4πr²',
    fields: [{ k: 'r', label: 'Radius r', def: 5 }],
    compute: (d) => ({ sa: 4 * Math.PI * d.r * d.r, extra: {} }),
    breakdown: () => [],
    plugged: (d, sa) => [`SA = 4πr² = 4π × ${fmt(d.r)}² = 4π × ${fmt(d.r * d.r, 4)} = ${fmt(sa, 4)}`],
  },
  cone: {
    name: 'Cone', formula: 'SA = πr² + πr·l,  l = √(r² + h²)',
    fields: [
      { k: 'r', label: 'Radius r', def: 3 },
      { k: 'h', label: 'Height h', def: 10 },
    ],
    compute: (d) => {
      const l = Math.sqrt(d.r * d.r + d.h * d.h);
      return { sa: Math.PI * d.r * d.r + Math.PI * d.r * l, extra: { l } };
    },
    breakdown: (d, e) => [
      { label: 'Base circle', formula: 'πr²', value: Math.PI * d.r * d.r },
      { label: 'Lateral (unrolled sector)', formula: 'πr·l', value: Math.PI * d.r * e.l },
      { label: 'Slant height l', formula: '√(r² + h²)', value: e.l },
    ],
    plugged: (d, sa, e) => [
      `l = √(r² + h²) = √(${fmt(d.r)}² + ${fmt(d.h)}²) = ${fmt(e.l, 4)}`,
      `SA = πr² + πr·l = π × ${fmt(d.r)}² + π × ${fmt(d.r)} × ${fmt(e.l, 4)} = ${fmt(sa, 4)}`,
    ],
  },
  pyramid: {
    name: 'Square Pyramid', formula: 'SA = a² + 2a·l,  l = √((a/2)² + h²)',
    fields: [
      { k: 'a', label: 'Base edge a', def: 6 },
      { k: 'h', label: 'Height h', def: 8 },
    ],
    compute: (d) => {
      const l = Math.sqrt((d.a / 2) * (d.a / 2) + d.h * d.h);
      return { sa: d.a * d.a + 2 * d.a * l, extra: { l } };
    },
    breakdown: (d, e) => [
      { label: 'Base square', formula: 'a²', value: d.a * d.a },
      { label: 'Lateral (4 triangles)', formula: '2a·l', value: 2 * d.a * e.l },
      { label: 'Slant height l', formula: '√((a/2)² + h²)', value: e.l },
    ],
    plugged: (d, sa, e) => [
      `l = √((a/2)² + h²) = √(${fmt(d.a / 2, 4)}² + ${fmt(d.h)}²) = ${fmt(e.l, 4)}`,
      `SA = a² + 2a·l = ${fmt(d.a)}² + 2 × ${fmt(d.a)} × ${fmt(e.l, 4)} = ${fmt(sa, 4)}`,
    ],
  },
};

const DEFAULT_DIMS: Dims = Object.fromEntries(
  Object.values(SHAPE_CFG).flatMap((c) => c.fields.map((f) => [f.k, f.def]))
) as Dims;

// ——— schematic outline per shape ———

function ShapeSketch({ shape, d }: { shape: ShapeKey; d: Dims }) {
  const P = CHART_PRIMARY, S = CHART_SIGNAL, INK = CHART_INK;
  const solid = { fill: P, fillOpacity: 0.07, stroke: P, strokeWidth: 2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const dashed = { fill: 'none', stroke: S, strokeWidth: 1.5, strokeDasharray: '5 4' };
  const line = { fill: 'none', stroke: INK, strokeWidth: 2, strokeLinecap: 'round' as const };
  const lbl = { fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700 } as const;

  return (
    <svg viewBox="0 0 340 220" className="h-auto w-full" role="img" aria-label={`Schematic outline of a ${SHAPE_CFG[shape].name} with its dimensions labeled`}>
      {shape === 'cube' && (
        <g>
          <polygon points="126,42 246,42 246,162 126,162" {...dashed} />
          <line x1="90" y1="190" x2="126" y2="162" {...dashed} />
          <polygon points="90,70 210,70 210,190 90,190" {...solid} />
          <polygon points="90,70 126,42 246,42 210,70" {...solid} />
          <polygon points="210,70 246,42 246,162 210,190" {...solid} />
          <text x="150" y="208" textAnchor="middle" className="fill-foreground" style={lbl}>s = {fmt(d.s)}</text>
        </g>
      )}
      {shape === 'box' && (
        <g>
          <polygon points="110,55 250,55 250,155 110,155" {...dashed} />
          <line x1="70" y1="185" x2="110" y2="155" {...dashed} />
          <polygon points="70,85 210,85 210,185 70,185" {...solid} />
          <polygon points="70,85 110,55 250,55 210,85" {...solid} />
          <polygon points="210,85 250,55 250,155 210,185" {...solid} />
          <text x="140" y="203" textAnchor="middle" className="fill-foreground" style={lbl}>l = {fmt(d.l)}</text>
          <text x="224" y="139" textAnchor="start" className="fill-foreground" style={lbl}>h = {fmt(d.h)}</text>
          <text x="234" y="180" textAnchor="start" className="fill-foreground" style={lbl}>w = {fmt(d.w)}</text>
        </g>
      )}
      {shape === 'cylinder' && (
        <g>
          <path d="M 85 165 A 85 20 0 0 1 255 165" {...dashed} />
          <line x1="85" y1="55" x2="85" y2="165" {...line} />
          <line x1="255" y1="55" x2="255" y2="165" {...line} />
          <path d="M 85 165 A 85 20 0 0 0 255 165" {...solid} />
          <ellipse cx="170" cy="55" rx="85" ry="20" {...solid} />
          <line x1="170" y1="55" x2="255" y2="55" {...line} />
          <text x="212" y="46" textAnchor="middle" className="fill-foreground" style={lbl}>r = {fmt(d.r)}</text>
          <text x="267" y="114" textAnchor="start" className="fill-foreground" style={lbl}>h = {fmt(d.h)}</text>
        </g>
      )}
      {shape === 'sphere' && (
        <g>
          <circle cx="170" cy="110" r="80" {...solid} />
          <ellipse cx="170" cy="110" rx="80" ry="22" {...dashed} />
          <line x1="170" y1="110" x2="250" y2="110" {...line} />
          <circle cx="170" cy="110" r="3" fill={INK} />
          <text x="210" y="101" textAnchor="middle" className="fill-foreground" style={lbl}>r = {fmt(d.r)}</text>
        </g>
      )}
      {shape === 'cone' && (
        <g>
          <path d="M 85 170 A 85 20 0 0 1 255 170" {...dashed} />
          <line x1="170" y1="40" x2="85" y2="170" {...line} />
          <line x1="170" y1="40" x2="255" y2="170" {...line} />
          <line x1="170" y1="40" x2="170" y2="170" {...dashed} />
          <path d="M 85 170 A 85 20 0 0 0 255 170" {...solid} />
          <line x1="170" y1="170" x2="255" y2="170" {...line} />
          <text x="212" y="163" textAnchor="middle" className="fill-foreground" style={lbl}>r = {fmt(d.r)}</text>
          <text x="178" y="108" textAnchor="start" className="fill-foreground" style={lbl}>h = {fmt(d.h)}</text>
        </g>
      )}
      {shape === 'pyramid' && (
        <g>
          <line x1="60" y1="150" x2="200" y2="115" {...dashed} />
          <line x1="170" y1="45" x2="60" y2="150" {...dashed} />
          <line x1="170" y1="45" x2="200" y2="115" {...dashed} />
          <line x1="170" y1="45" x2="170" y2="157.5" {...dashed} />
          <polygon points="60,150 200,115 280,165 140,200" fill={P} fillOpacity={0.05} stroke={P} strokeWidth={1.5} strokeDasharray="5 4" />
          <line x1="140" y1="200" x2="60" y2="150" {...line} />
          <line x1="280" y1="165" x2="200" y2="115" {...line} />
          <line x1="140" y1="200" x2="280" y2="165" {...line} />
          <line x1="170" y1="45" x2="140" y2="200" {...line} />
          <line x1="170" y1="45" x2="280" y2="165" {...line} />
          <circle cx="170" cy="45" r="3" fill={INK} />
          <text x="216" y="196" textAnchor="start" className="fill-foreground" style={lbl}>a = {fmt(d.a)}</text>
          <text x="178" y="100" textAnchor="start" className="fill-foreground" style={lbl}>h = {fmt(d.h)}</text>
        </g>
      )}
    </svg>
  );
}

interface Props { faqs: { q: string; a: string }[] }

export default function SurfaceAreaCalculatorClient({ faqs }: Props) {
  const [shape, setShape] = useState<ShapeKey>('cube');
  const [dims, setDims] = useState<Dims>(DEFAULT_DIMS);

  const parseNum = (s: string): number => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };
  const setDim = (k: string, v: number) => setDims((prev) => ({ ...prev, [k]: v }));

  const cfg = SHAPE_CFG[shape];

  const res = useMemo(() => {
    const ok = cfg.fields.every((f) => isFinite(dims[f.k]) && dims[f.k] > 0);
    if (!ok) return { invalid: true as const, sa: NaN, extra: {} as Dims };
    const { sa, extra } = cfg.compute(dims);
    return { invalid: false as const, sa, extra };
  }, [cfg, dims]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';
  const breakdown = res.invalid ? [] : cfg.breakdown(dims, res.extra);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Surface Area Calculator"
      seoTitle="Surface Area Calculator"
      seoDescription="Total surface area of a cube, box, cylinder, sphere, cone, or square pyramid with lateral/base breakdown and the exact formula."
      icon={Layers}
      statusNote="100% on-device"
      tagline="Six solids — total surface area, lateral vs base split, and slant heights where they matter."
      features={FEATURES}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Shape select */}
              <div>
                <label className={labelCls} htmlFor="sa-shape">Shape</label>
                <Select value={shape} onValueChange={(v) => setShape(v as ShapeKey)}>
                  <SelectTrigger id="sa-shape" className={`${inputCls} w-full`} aria-label="Choose a 3D shape">
                    <SelectValue placeholder="Choose a shape" />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(SHAPE_CFG) as ShapeKey[]).map((k) => (
                      <SelectItem key={k} value={k}>{SHAPE_CFG[k].name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Per-shape dimension inputs */}
              <div className={`grid gap-3 ${cfg.fields.length > 2 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
                {cfg.fields.map((f) => (
                  <div key={f.k}>
                    <label className={labelCls} htmlFor={`sa-${f.k}`}>{f.label}</label>
                    <NumberInput id={`sa-${f.k}`} type="number" inputMode="decimal" step="any" min={0} value={dims[f.k] || ''} onChange={(e) => setDim(f.k, parseNum(e.target.value))} className={inputCls} placeholder={String(f.def)} />
                  </div>
                ))}
              </div>

              {/* Invalid state */}
              {res.invalid && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Every dimension must be greater than 0.</p>
                </div>
              )}

              {/* Result */}
              {!res.invalid && (
                <>
                  {/* Primary SA display */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{cfg.name} Surface Area</div>
                    <div className="mt-1 text-3xl font-bold font-mono text-signal leading-none sm:text-4xl">{fmt(res.sa, 4)}</div>
                    <div className="mt-1.5 text-[10px] font-semibold text-muted-foreground">SQUARE UNITS (u²)</div>
                  </div>

                  {/* Breakdown cards */}
                  {breakdown.length > 0 ? (
                    <div className={`grid gap-2.5 border-t border-border pt-4 ${breakdown.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                      {breakdown.map((b) => (
                        <div key={b.label} className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">{b.label}</div>
                          <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(b.value, 4)}</div>
                          <div className="text-[9px] text-muted-foreground/70 font-mono">{b.formula}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      A sphere has a single continuous surface — <span className="font-bold text-foreground">4πr²</span> with no separate base or lateral part to split out.
                    </p>
                  )}

                  {/* Formula with numbers plugged in */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-center font-mono text-[12px] sm:text-[13px] font-semibold text-foreground tabular-nums space-y-1">
                    {cfg.plugged(dims, res.sa, res.extra).map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — formula card + schematic outline */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Shape Preview</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <ShapeSketch shape={shape} d={dims} />
            </div>
            <div className="mt-2 rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{cfg.name} Formula</div>
              <div className="mt-1.5 font-mono text-[13px] font-bold text-foreground">{cfg.formula}</div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Schematic outline with live labels — totals are full closed surfaces; subtract the base card if your tank, cone, or box is open on top.
            </p>
          </div>
        </div>
      }
    />
  );
}
