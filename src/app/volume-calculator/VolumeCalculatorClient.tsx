'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Package, Sigma, Ruler, Scale } from '@/components/shared/sprite-icons';

/**
 * Volume Calculator — 8 shapes, per-shape inputs, exact formulas.
 *
 *   cube        V = s³                  (default s=5  → 125)
 *   box         V = l·w·h               (5, 4, 3      → 60)
 *   cylinder    V = πr²h                (r=3, h=10    → 282.7433)
 *   cone        V = ⅓πr²h               (r=3, h=10    → 94.2478)
 *   sphere      V = ⁴⁄₃πr³              (r=5          → 523.5988)
 *   pyramid     V = ⅓a²h                (a=6, h=8     → 96)
 *   prism       V = ½bh·l               (b=4, h=5, l=10 → 100)
 *   ellipsoid   V = ⁴⁄₃πabc             (a=3, b=4, c=5 → 251.3274)
 *
 * Guards: every dimension must be > 0; results guarded against NaN/Infinity.
 * 100% browser-based, pure JS Math — no external libraries, no network.
 */

const FEATURES = [
  { icon: Package, title: '8 Shapes, One Tool', desc: 'Cube, rectangular box, cylinder, cone, sphere, square pyramid, triangular prism, and ellipsoid — switch shapes and the input fields reconfigure to exactly the dimensions that shape needs.' },
  { icon: Sigma, title: 'Formula Always Shown', desc: 'Every result prints its formula with your numbers substituted — V = πr²h = π × 3² × 10 = 282.7433 — so nothing is a black box.' },
  { icon: Ruler, title: 'Live Per-Shape Sketch', desc: 'A schematic outline of the selected shape highlights which dimension is which (r, h, l, a, b, c), so you never plug a height into a radius slot.' },
  { icon: Scale, title: 'Impossible Inputs Rejected', desc: 'Any dimension of 0 or less triggers a clear red warning instead of a nonsense result — all math is guarded against NaN and infinity.' },
];

const HOW_IT_WORKS = [
  { icon: Package, title: '1. Pick the Shape', desc: 'Choose from the dropdown — the dimension inputs swap to match, from a single side for a cube to three axes for an ellipsoid.' },
  { icon: Ruler, title: '2. Enter the Dimensions', desc: 'Type lengths in any one unit. Each field is labeled to match the sketch, and everything must be greater than zero.' },
  { icon: Sigma, title: '3. Read Volume + Formula', desc: 'The volume appears instantly in cubic units, with the exact formula and your numbers substituted underneath.' },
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

type ShapeKey = 'cube' | 'box' | 'cylinder' | 'cone' | 'sphere' | 'pyramid' | 'prism' | 'ellipsoid';
type Dims = Record<string, number>;

type ShapeCfg = {
  name: string;
  formula: string;
  fields: { k: string; label: string; def: number }[];
  compute: (d: Dims) => number;
  plugged: (d: Dims, v: number) => string;
};

const SHAPE_CFG: Record<ShapeKey, ShapeCfg> = {
  cube: {
    name: 'Cube', formula: 'V = s³',
    fields: [{ k: 's', label: 'Side s', def: 5 }],
    compute: (d) => d.s * d.s * d.s,
    plugged: (d, v) => `V = s³ = ${fmt(d.s)}³ = ${fmt(v, 4)}`,
  },
  box: {
    name: 'Rectangular Box', formula: 'V = l × w × h',
    fields: [
      { k: 'l', label: 'Length l', def: 5 },
      { k: 'w', label: 'Width w', def: 4 },
      { k: 'h', label: 'Height h', def: 3 },
    ],
    compute: (d) => d.l * d.w * d.h,
    plugged: (d, v) => `V = ${fmt(d.l)} × ${fmt(d.w)} × ${fmt(d.h)} = ${fmt(v, 4)}`,
  },
  cylinder: {
    name: 'Cylinder', formula: 'V = πr²h',
    fields: [
      { k: 'r', label: 'Radius r', def: 3 },
      { k: 'h', label: 'Height h', def: 10 },
    ],
    compute: (d) => Math.PI * d.r * d.r * d.h,
    plugged: (d, v) => `V = πr²h = π × ${fmt(d.r)}² × ${fmt(d.h)} = π × ${fmt(d.r * d.r, 4)} × ${fmt(d.h)} = ${fmt(v, 4)}`,
  },
  cone: {
    name: 'Cone', formula: 'V = ⅓πr²h',
    fields: [
      { k: 'r', label: 'Radius r', def: 3 },
      { k: 'h', label: 'Height h', def: 10 },
    ],
    compute: (d) => (Math.PI * d.r * d.r * d.h) / 3,
    plugged: (d, v) => `V = ⅓πr²h = ⅓ × π × ${fmt(d.r)}² × ${fmt(d.h)} = ${fmt(v, 4)}`,
  },
  sphere: {
    name: 'Sphere', formula: 'V = ⁴⁄₃πr³',
    fields: [{ k: 'r', label: 'Radius r', def: 5 }],
    compute: (d) => (4 / 3) * Math.PI * d.r * d.r * d.r,
    plugged: (d, v) => `V = ⁴⁄₃πr³ = ⁴⁄₃ × π × ${fmt(d.r)}³ = ${fmt(v, 4)}`,
  },
  pyramid: {
    name: 'Square Pyramid', formula: 'V = ⅓a²h',
    fields: [
      { k: 'a', label: 'Base edge a', def: 6 },
      { k: 'h', label: 'Height h', def: 8 },
    ],
    compute: (d) => (d.a * d.a * d.h) / 3,
    plugged: (d, v) => `V = ⅓a²h = ⅓ × ${fmt(d.a)}² × ${fmt(d.h)} = ⅓ × ${fmt(d.a * d.a, 4)} × ${fmt(d.h)} = ${fmt(v, 4)}`,
  },
  prism: {
    name: 'Triangular Prism', formula: 'V = ½bh × l',
    fields: [
      { k: 'b', label: 'Base width b', def: 4 },
      { k: 'h', label: 'Base height h', def: 5 },
      { k: 'l', label: 'Length l', def: 10 },
    ],
    compute: (d) => 0.5 * d.b * d.h * d.l,
    plugged: (d, v) => `V = ½bh × l = ½ × ${fmt(d.b)} × ${fmt(d.h)} × ${fmt(d.l)} = ${fmt(v, 4)}`,
  },
  ellipsoid: {
    name: 'Ellipsoid', formula: 'V = ⁴⁄₃πabc',
    fields: [
      { k: 'a', label: 'Semi-axis a', def: 3 },
      { k: 'b', label: 'Semi-axis b', def: 4 },
      { k: 'c', label: 'Semi-axis c', def: 5 },
    ],
    compute: (d) => (4 / 3) * Math.PI * d.a * d.b * d.c,
    plugged: (d, v) => `V = ⁴⁄₃πabc = ⁴⁄₃ × π × ${fmt(d.a)} × ${fmt(d.b)} × ${fmt(d.c)} = ${fmt(v, 4)}`,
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
  const lblMuted = { fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700 } as const;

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
      {shape === 'cone' && (
        <g>
          <path d="M 85 170 A 85 20 0 0 1 255 170" {...dashed} />
          <line x1="170" y1="40" x2="85" y2="170" {...line} />
          <line x1="170" y1="40" x2="255" y2="170" {...line} />
          <line x1="170" y1="40" x2="170" y2="170" {...dashed} />
          <path d="M 85 170 A 85 20 0 0 0 255 170" {...solid} />
          <line x1="170" y1="170" x2="255" y2="170" {...line} />
          <text x="212" y="163" textAnchor="middle" className="fill-foreground" style={lbl}>r = {fmt(d.r)}</text>
          <text x="178" y="108" textAnchor="start" className="fill-foreground" style={lblMuted}>h = {fmt(d.h)}</text>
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
          <text x="178" y="100" textAnchor="start" className="fill-foreground" style={lblMuted}>h = {fmt(d.h)}</text>
        </g>
      )}
      {shape === 'prism' && (
        <g>
          <polygon points="145,45 145,145 245,145" {...dashed} />
          <polygon points="90,70 90,170 190,170" {...solid} />
          <line x1="90" y1="70" x2="145" y2="45" {...line} />
          <line x1="90" y1="170" x2="145" y2="145" {...line} />
          <line x1="190" y1="170" x2="245" y2="145" {...line} />
          <text x="140" y="188" textAnchor="middle" className="fill-foreground" style={lbl}>b = {fmt(d.b)}</text>
          <text x="80" y="124" textAnchor="end" className="fill-foreground" style={lbl}>h = {fmt(d.h)}</text>
          <text x="109" y="49" textAnchor="end" className="fill-foreground" style={lbl}>l = {fmt(d.l)}</text>
        </g>
      )}
      {shape === 'ellipsoid' && (
        <g>
          <ellipse cx="170" cy="110" rx="100" ry="58" {...solid} />
          <ellipse cx="170" cy="110" rx="34" ry="58" {...dashed} />
          <line x1="70" y1="110" x2="270" y2="110" {...dashed} />
          <line x1="170" y1="52" x2="170" y2="168" {...dashed} />
          <circle cx="170" cy="110" r="3" fill={INK} />
          <text x="240" y="101" textAnchor="middle" className="fill-foreground" style={lbl}>a = {fmt(d.a)}</text>
          <text x="178" y="76" textAnchor="start" className="fill-foreground" style={lbl}>b = {fmt(d.b)}</text>
          <text x="212" y="128" textAnchor="start" className="fill-foreground" style={lbl}>c = {fmt(d.c)}</text>
        </g>
      )}
    </svg>
  );
}

interface Props { faqs: { q: string; a: string }[] }

export default function VolumeCalculatorClient({ faqs }: Props) {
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
    if (!ok) return { invalid: true as const, volume: NaN };
    return { invalid: false as const, volume: cfg.compute(dims) };
  }, [cfg, dims]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Volume Calculator"
      seoTitle="Volume Calculator"
      seoDescription="Volume for cube, box, cylinder, cone, sphere, pyramid, prism, or ellipsoid with the formula and your numbers shown."
      icon={Package}
      statusNote="100% on-device"
      tagline="Eight 3D shapes — enter the dimensions, see the volume and the exact formula."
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
                <label className={labelCls} htmlFor="vc-shape">Shape</label>
                <Select value={shape} onValueChange={(v) => setShape(v as ShapeKey)}>
                  <SelectTrigger id="vc-shape" className={`${inputCls} w-full`} aria-label="Choose a 3D shape">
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
                    <label className={labelCls} htmlFor={`vc-${f.k}`}>{f.label}</label>
                    <NumberInput id={`vc-${f.k}`} type="number" inputMode="decimal" step="any" min={0} value={dims[f.k] || ''} onChange={(e) => setDim(f.k, parseNum(e.target.value))} className={inputCls} placeholder={String(f.def)} />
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
                  {/* Primary volume display */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{cfg.name} Volume</div>
                    <div className="mt-1 text-3xl font-bold font-mono text-signal leading-none sm:text-4xl">{fmt(res.volume, 4)}</div>
                    <div className="mt-1.5 text-[10px] font-semibold text-muted-foreground">CUBIC UNITS (u³)</div>
                  </div>

                  {/* Formula with numbers plugged in */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-center font-mono text-[12px] sm:text-[13px] font-semibold text-foreground tabular-nums">
                    {cfg.plugged(dims, res.volume)}
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-2 text-center font-mono text-[12px] font-bold text-muted-foreground">
                    {cfg.formula}
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    The answer is in <span className="font-bold text-foreground">cubic units</span> of whatever you typed — centimeters in give <span className="font-bold text-signal">cm³</span> out, inches in give in³. Convert all dimensions to one unit before entering them.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — schematic outline + formula card */}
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
              Schematic outline — labels track your inputs live, so the marked dimensions always match the fields on the left.
            </p>
          </div>
        </div>
      }
    />
  );
}
