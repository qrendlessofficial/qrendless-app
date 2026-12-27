'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Crop, Sigma, Ruler, Scale } from '@/components/shared/sprite-icons';

/**
 * Area Calculator — 9 2D shapes with perimeter where computable.
 *
 *   square        A = s²                 (s=5          → 25,   P = 4s = 20)
 *   rectangle     A = l × w              (l=6, w=4     → 24,   P = 2(l+w) = 20)
 *   triangle      A = ½bh                (b=6, h=4     → 12,   P not determined)
 *   circle        A = πr²                (r=3          → 28.2743, C = 2πr)
 *   trapezoid     A = ½(a + b) × h       (5, 7, 4      → 24,   P not determined)
 *   parallelogram A = b × h              (b=6, h=4     → 24,   P not determined)
 *   rhombus       A = ½d₁d₂              (6, 8         → 24,   P = 4√((d₁/2)²+(d₂/2)²) = 20)
 *   pentagon      A = ¼√(5(5+2√5))s²     (s=5          → 43.0119, P = 5s)
 *   sector        A = (θ/360)πr²         (r=5, θ=60°   → 13.09,  P = arc + 2r)
 *
 * Guards: dimensions > 0, sector angle in (0°, 360°]. Perimeter shown only when
 * the given inputs determine it exactly — otherwise an honest dash.
 * 100% browser-based, pure JS Math — no external libraries, no network.
 */

const FEATURES = [
  { icon: Crop, title: '9 Shapes in One Place', desc: 'Square, rectangle, triangle, circle, trapezoid, parallelogram, rhombus, regular pentagon, and circle sector — pick a shape and only the fields it actually needs appear.' },
  { icon: Sigma, title: 'Formula + Your Numbers', desc: 'Every area prints its formula with your values substituted — ½ × 6 × 4 = 12 — and the pentagon uses the exact constant ¼√(5(5+2√5)) ≈ 1.72048, not a rounded shortcut.' },
  { icon: Ruler, title: 'Honest Perimeter', desc: 'Perimeter appears only where your inputs determine it exactly: 4s, 2(l+w), 2πr, the rhombus side recovered from its diagonals, 5s, and arc + 2r for sectors. Where it is not determined, you get a dash — never a guess.' },
  { icon: Scale, title: 'To-Scale Drawing', desc: 'The right panel draws the selected shape in true proportion with dashed height/diagonal guides and labeled dimensions, updating live as you type.' },
];

const HOW_IT_WORKS = [
  { icon: Crop, title: '1. Pick the Shape', desc: 'Choose from nine 2D shapes in the dropdown — the dimension inputs reconfigure to match, from one side for a square to two diagonals for a rhombus.' },
  { icon: Ruler, title: '2. Enter Dimensions', desc: 'Type lengths in any unit (sector angle in degrees). Everything must be positive, and the sector angle must stay within 0-360°.' },
  { icon: Sigma, title: '3. Read Area + Perimeter', desc: 'The area appears instantly with its formula, alongside the perimeter whenever your inputs determine it — plus a to-scale labeled drawing.' },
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

type ShapeKey = 'square' | 'rectangle' | 'triangle' | 'circle' | 'trapezoid' | 'parallelogram' | 'rhombus' | 'pentagon' | 'sector';
type Dims = Record<string, number>;

type ShapeCfg = {
  name: string;
  formula: string;
  fields: { k: string; label: string; def: number }[];
  compute: (d: Dims) => { area: number; perimeter: number | null; pLabel: string; invalid?: string };
  plugged: (d: Dims, area: number) => string;
};

const PENTAGON_K = 0.25 * Math.sqrt(5 * (5 + 2 * Math.sqrt(5))); // ¼√(5(5+2√5)) ≈ 1.72048

const SHAPE_CFG: Record<ShapeKey, ShapeCfg> = {
  square: {
    name: 'Square', formula: 'A = s²',
    fields: [{ k: 's', label: 'Side s', def: 5 }],
    compute: (d) => ({ area: d.s * d.s, perimeter: 4 * d.s, pLabel: 'Perimeter 4s' }),
    plugged: (d, a) => `A = s² = ${fmt(d.s)}² = ${fmt(a, 4)}`,
  },
  rectangle: {
    name: 'Rectangle', formula: 'A = l × w',
    fields: [
      { k: 'l', label: 'Length l', def: 6 },
      { k: 'w', label: 'Width w', def: 4 },
    ],
    compute: (d) => ({ area: d.l * d.w, perimeter: 2 * (d.l + d.w), pLabel: 'Perimeter 2(l+w)' }),
    plugged: (d, a) => `A = l × w = ${fmt(d.l)} × ${fmt(d.w)} = ${fmt(a, 4)}`,
  },
  triangle: {
    name: 'Triangle', formula: 'A = ½ × b × h',
    fields: [
      { k: 'b', label: 'Base b', def: 6 },
      { k: 'h', label: 'Height h', def: 4 },
    ],
    compute: (d) => ({ area: 0.5 * d.b * d.h, perimeter: null, pLabel: 'Perimeter' }),
    plugged: (d, a) => `A = ½ × b × h = ½ × ${fmt(d.b)} × ${fmt(d.h)} = ${fmt(a, 4)}`,
  },
  circle: {
    name: 'Circle', formula: 'A = πr²',
    fields: [{ k: 'r', label: 'Radius r', def: 3 }],
    compute: (d) => ({ area: Math.PI * d.r * d.r, perimeter: 2 * Math.PI * d.r, pLabel: 'Circumference 2πr' }),
    plugged: (d, a) => `A = πr² = π × ${fmt(d.r)}² = ${fmt(a, 4)}`,
  },
  trapezoid: {
    name: 'Trapezoid', formula: 'A = ½(a + b) × h',
    fields: [
      { k: 'a', label: 'Side a (top)', def: 5 },
      { k: 'b', label: 'Side b (bottom)', def: 7 },
      { k: 'h', label: 'Height h', def: 4 },
    ],
    compute: (d) => ({ area: 0.5 * (d.a + d.b) * d.h, perimeter: null, pLabel: 'Perimeter' }),
    plugged: (d, a) => `A = ½ × (${fmt(d.a)} + ${fmt(d.b)}) × ${fmt(d.h)} = ${fmt(a, 4)}`,
  },
  parallelogram: {
    name: 'Parallelogram', formula: 'A = b × h',
    fields: [
      { k: 'b', label: 'Base b', def: 6 },
      { k: 'h', label: 'Height h', def: 4 },
    ],
    compute: (d) => ({ area: d.b * d.h, perimeter: null, pLabel: 'Perimeter' }),
    plugged: (d, a) => `A = b × h = ${fmt(d.b)} × ${fmt(d.h)} = ${fmt(a, 4)}`,
  },
  rhombus: {
    name: 'Rhombus', formula: 'A = ½ × d₁ × d₂',
    fields: [
      { k: 'd1', label: 'Diagonal d₁', def: 6 },
      { k: 'd2', label: 'Diagonal d₂', def: 8 },
    ],
    compute: (d) => {
      const side = Math.sqrt((d.d1 / 2) * (d.d1 / 2) + (d.d2 / 2) * (d.d2 / 2));
      return { area: 0.5 * d.d1 * d.d2, perimeter: 4 * side, pLabel: 'Perimeter 4 × side' };
    },
    plugged: (d, a) => `A = ½ × d₁ × d₂ = ½ × ${fmt(d.d1)} × ${fmt(d.d2)} = ${fmt(a, 4)}`,
  },
  pentagon: {
    name: 'Regular Pentagon', formula: 'A = ¼√(5(5 + 2√5)) × s²',
    fields: [{ k: 's', label: 'Side s', def: 5 }],
    compute: (d) => ({ area: PENTAGON_K * d.s * d.s, perimeter: 5 * d.s, pLabel: 'Perimeter 5s' }),
    plugged: (d, a) => `A = ¼√(5(5 + 2√5)) × s² = ${fmt(PENTAGON_K, 5)} × ${fmt(d.s * d.s, 4)} = ${fmt(a, 4)}`,
  },
  sector: {
    name: 'Sector', formula: 'A = (θ/360) × πr²',
    fields: [
      { k: 'r', label: 'Radius r', def: 5 },
      { k: 'ang', label: 'Angle θ (degrees)', def: 60 },
    ],
    compute: (d) => {
      if (!(d.ang > 0 && d.ang <= 360)) return { area: NaN, perimeter: NaN, pLabel: 'Perimeter', invalid: 'Sector angle must be greater than 0° and at most 360°.' };
      // At exactly 360° the two radial edges coincide and the sector is a full
      // circle — its perimeter is 2πr, not arc + 2r (which would overcount by 2r).
      const full = d.ang === 360;
      return {
        area: (d.ang / 360) * Math.PI * d.r * d.r,
        perimeter: full ? 2 * Math.PI * d.r : (d.ang / 360) * 2 * Math.PI * d.r + 2 * d.r,
        pLabel: full ? 'Perimeter 2πr (full circle)' : 'Perimeter arc + 2r',
      };
    },
    plugged: (d, a) => `A = (θ/360) × πr² = (${fmt(d.ang)}/360) × π × ${fmt(d.r)}² = ${fmt(a, 4)}`,
  },
};

const DEFAULT_DIMS: Dims = Object.fromEntries(
  Object.values(SHAPE_CFG).flatMap((c) => c.fields.map((f) => [f.k, f.def]))
) as Dims;

// ——— to-scale diagram ———

const VB_W = 380, VB_H = 300, PAD = 46;

function fit(pts: [number, number][]) {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const w = Math.max(maxX - minX, 1e-9);
  const h = Math.max(maxY - minY, 1e-9);
  const s = Math.min((VB_W - 2 * PAD) / w, (VB_H - 2 * PAD) / h);
  const ox = (VB_W - w * s) / 2 - minX * s;
  const oy = (VB_H - h * s) / 2 - minY * s;
  return (x: number, y: number): [number, number] => [ox + x * s, oy + y * s];
}

function ShapeDiagram({ shape, d }: { shape: ShapeKey; d: Dims }) {
  const P = CHART_PRIMARY, S = CHART_SIGNAL, INK = CHART_INK;
  const fill = { fill: P, fillOpacity: 0.08, stroke: P, strokeWidth: 2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const guide = { stroke: S, strokeWidth: 1.5, strokeDasharray: '5 4' };
  const lbl = { fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700 } as const;
  const M = fit;
  const ok = Object.values(d).every((v) => isFinite(v) && v > 0);
  if (!ok) {
    return (
      <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
        <Crop className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">Enter positive dimensions to draw the shape.</p>
      </div>
    );
  }

  const polygonEl = (pts: [number, number][], m: (x: number, y: number) => [number, number]) =>
    pts.map(([x, y]) => { const [px, py] = m(x, y); return `${px.toFixed(1)},${py.toFixed(1)}`; }).join(' ');

  switch (shape) {
    case 'square': {
      const m = M([[0, 0], [d.s, d.s]]);
      return (
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="h-auto w-full" role="img" aria-label={`Square to scale with side ${fmt(d.s)}`}>
          <polygon points={polygonEl([[0, 0], [d.s, 0], [d.s, d.s], [0, d.s]], m)} {...fill} />
          <text x={m(d.s / 2, d.s)[0]} y={m(d.s / 2, d.s)[1] + 22} textAnchor="middle" className="fill-foreground" style={lbl}>s = {fmt(d.s)}</text>
        </svg>
      );
    }
    case 'rectangle': {
      const m = M([[0, 0], [d.l, d.w]]);
      return (
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="h-auto w-full" role="img" aria-label={`Rectangle to scale, length ${fmt(d.l)} and width ${fmt(d.w)}`}>
          <polygon points={polygonEl([[0, 0], [d.l, 0], [d.l, d.w], [0, d.w]], m)} {...fill} />
          <text x={m(d.l / 2, d.w)[0]} y={m(d.l / 2, d.w)[1] + 22} textAnchor="middle" className="fill-foreground" style={lbl}>l = {fmt(d.l)}</text>
          <text x={m(d.l, d.w / 2)[0] + 12} y={m(d.l, d.w / 2)[1] + 4} textAnchor="start" className="fill-foreground" style={lbl}>w = {fmt(d.w)}</text>
        </svg>
      );
    }
    case 'triangle': {
      const m = M([[0, 0], [d.b, d.h]]);
      return (
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="h-auto w-full" role="img" aria-label={`Triangle to scale, base ${fmt(d.b)} and height ${fmt(d.h)}`}>
          <polygon points={polygonEl([[0, d.h], [d.b, d.h], [d.b / 2, 0]], m)} {...fill} />
          <line x1={m(d.b / 2, 0)[0]} y1={m(d.b / 2, 0)[1]} x2={m(d.b / 2, d.h)[0]} y2={m(d.b / 2, d.h)[1]} {...guide} />
          <circle cx={m(d.b / 2, d.h)[0]} cy={m(d.b / 2, d.h)[1]} r={2.5} fill={INK} />
          <text x={m(d.b / 2, d.h)[0] + 8} y={m(d.b / 2, d.h)[1] / 2 + 4} textAnchor="start" className="fill-foreground" style={lbl}>h = {fmt(d.h)}</text>
          <text x={m(d.b / 2, d.h)[0]} y={m(d.b / 2, d.h)[1] + 22} textAnchor="middle" className="fill-foreground" style={lbl}>b = {fmt(d.b)}</text>
        </svg>
      );
    }
    case 'circle': {
      const m = M([[0, 0], [2 * d.r, 2 * d.r]]);
      const [cx, cy] = m(d.r, d.r);
      const R = m(d.r, d.r)[0] - m(0, d.r)[0];
      return (
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="h-auto w-full" role="img" aria-label={`Circle to scale with radius ${fmt(d.r)}`}>
          <circle cx={cx} cy={cy} r={R} {...fill} />
          <line x1={cx} y1={cy} x2={cx + R} y2={cy} stroke={INK} strokeWidth={2} />
          <circle cx={cx} cy={cy} r={3} fill={INK} />
          <text x={cx + R / 2} y={cy - 9} textAnchor="middle" className="fill-foreground" style={lbl}>r = {fmt(d.r)}</text>
        </svg>
      );
    }
    case 'trapezoid': {
      const m = M([[0, 0], [d.b, d.h]]);
      const tx1 = (d.b - d.a) / 2, tx2 = (d.b + d.a) / 2;
      return (
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="h-auto w-full" role="img" aria-label={`Trapezoid to scale, parallel sides ${fmt(d.a)} and ${fmt(d.b)}, height ${fmt(d.h)}`}>
          <polygon points={polygonEl([[0, d.h], [d.b, d.h], [tx2, 0], [tx1, 0]], m)} {...fill} />
          <line x1={m(tx2, 0)[0]} y1={m(tx2, 0)[1]} x2={m(tx2, d.h)[0]} y2={m(tx2, d.h)[1]} {...guide} />
          <circle cx={m(tx2, d.h)[0]} cy={m(tx2, d.h)[1]} r={2.5} fill={INK} />
          <text x={m(tx2, d.h)[0] + 8} y={m(tx2, d.h)[1] / 2 + 4} textAnchor="start" className="fill-foreground" style={lbl}>h = {fmt(d.h)}</text>
          <text x={m(d.b / 2, 0)[0]} y={m(d.b / 2, 0)[1] - 10} textAnchor="middle" className="fill-foreground" style={lbl}>a = {fmt(d.a)}</text>
          <text x={m(d.b / 2, d.h)[0]} y={m(d.b / 2, d.h)[1] + 22} textAnchor="middle" className="fill-foreground" style={lbl}>b = {fmt(d.b)}</text>
        </svg>
      );
    }
    case 'parallelogram': {
      const o = Math.min(0.6 * d.h, 0.5 * d.b);
      const m = M([[0, 0], [d.b + o, d.h]]);
      return (
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="h-auto w-full" role="img" aria-label={`Parallelogram to scale, base ${fmt(d.b)} and height ${fmt(d.h)}`}>
          <polygon points={polygonEl([[0, d.h], [d.b, d.h], [d.b + o, 0], [o, 0]], m)} {...fill} />
          <line x1={m(o, 0)[0]} y1={m(o, 0)[1]} x2={m(o, d.h)[0]} y2={m(o, d.h)[1]} {...guide} />
          <circle cx={m(o, d.h)[0]} cy={m(o, d.h)[1]} r={2.5} fill={INK} />
          <text x={m(o, d.h)[0] + 8} y={m(o, d.h)[1] / 2 + 4} textAnchor="start" className="fill-foreground" style={lbl}>h = {fmt(d.h)}</text>
          <text x={m(d.b / 2, d.h)[0]} y={m(d.b / 2, d.h)[1] + 22} textAnchor="middle" className="fill-foreground" style={lbl}>b = {fmt(d.b)}</text>
        </svg>
      );
    }
    case 'rhombus': {
      const m = M([[0, 0], [d.d2, d.d1]]);
      return (
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="h-auto w-full" role="img" aria-label={`Rhombus to scale with diagonals ${fmt(d.d1)} and ${fmt(d.d2)}`}>
          <polygon points={polygonEl([[d.d2 / 2, 0], [d.d2, d.d1 / 2], [d.d2 / 2, d.d1], [0, d.d1 / 2]], m)} {...fill} />
          <line x1={m(d.d2 / 2, 0)[0]} y1={m(d.d2 / 2, 0)[1]} x2={m(d.d2 / 2, d.d1)[0]} y2={m(d.d2 / 2, d.d1)[1]} {...guide} />
          <line x1={m(0, d.d1 / 2)[0]} y1={m(0, d.d1 / 2)[1]} x2={m(d.d2, d.d1 / 2)[0]} y2={m(d.d2, d.d1 / 2)[1]} {...guide} />
          <circle cx={m(d.d2 / 2, d.d1 / 2)[0]} cy={m(d.d2 / 2, d.d1 / 2)[1]} r={2.5} fill={INK} />
          <text x={m(d.d2 / 2, d.d1)[0] + 10} y={m(d.d2 / 2, d.d1)[1] - 6} textAnchor="start" className="fill-foreground" style={lbl}>d₁ = {fmt(d.d1)}</text>
          <text x={m(d.d2, d.d1 / 2)[0] + 10} y={m(d.d2, d.d1 / 2)[1] + 4} textAnchor="start" className="fill-foreground" style={lbl}>d₂ = {fmt(d.d2)}</text>
        </svg>
      );
    }
    case 'pentagon': {
      const R = d.s / (2 * Math.sin(Math.PI / 5));
      const pts: [number, number][] = [0, 1, 2, 3, 4].map((k) => {
        const ang = ((-90 + 72 * k) * Math.PI) / 180;
        return [R + R * Math.cos(ang), R + R * Math.sin(ang)] as [number, number];
      });
      const m = M([[0, 0], [2 * R, 2 * R]]);
      const bottomY = R + R * Math.sin((54 * Math.PI) / 180);
      return (
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="h-auto w-full" role="img" aria-label={`Regular pentagon to scale with side ${fmt(d.s)}`}>
          <polygon points={polygonEl(pts, m)} {...fill} />
          {pts.map(([x, y], i) => { const [px, py] = m(x, y); return <circle key={i} cx={px} cy={py} r={2.5} fill={INK} />; })}
          <text x={m(R, bottomY)[0]} y={m(R, bottomY)[1] + 22} textAnchor="middle" className="fill-foreground" style={lbl}>s = {fmt(d.s)}</text>
        </svg>
      );
    }
    case 'sector': {
      const th = d.ang;
      const half = (th / 2) * (Math.PI / 180);
      const arcPts: [number, number][] = [];
      const steps = Math.max(2, Math.ceil(th / 5));
      for (let i = 0; i <= steps; i++) {
        const a = -half + (2 * half * i) / steps;
        arcPts.push([d.r * Math.cos(a), d.r * Math.sin(a)]);
      }
      const m = M([[0, 0], ...arcPts]);
      const [cx, cy] = m(0, 0);
      const R = Math.hypot(m(d.r, 0)[0] - cx, m(d.r, 0)[1] - cy);
      const [p1x, p1y] = m(d.r * Math.cos(-half), d.r * Math.sin(-half));
      const [p2x, p2y] = m(d.r * Math.cos(half), d.r * Math.sin(half));
      const large = th > 180 ? 1 : 0;
      const dPath = `M ${cx.toFixed(1)} ${cy.toFixed(1)} L ${p1x.toFixed(1)} ${p1y.toFixed(1)} A ${R.toFixed(1)} ${R.toFixed(1)} 0 ${large} 1 ${p2x.toFixed(1)} ${p2y.toFixed(1)} Z`;
      // r label along the lower radius, θ label inside along the bisector
      const [rlx, rly] = m(0.55 * d.r * Math.cos(half), 0.55 * d.r * Math.sin(half));
      const [thx, thy] = m(0.55 * d.r, 0);
      return (
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="h-auto w-full" role="img" aria-label={`Sector of ${fmt(th)} degrees to scale with radius ${fmt(d.r)}`}>
          <path d={dPath} {...fill} />
          <line x1={cx} y1={cy} x2={p2x} y2={p2y} stroke={INK} strokeWidth={2} />
          <circle cx={cx} cy={cy} r={3} fill={INK} />
          <text x={rlx + 10} y={rly + 12} textAnchor="start" className="fill-foreground" style={lbl}>r = {fmt(d.r)}</text>
          <text x={thx} y={thy + 4} textAnchor="middle" className="fill-muted-foreground" style={lbl}>{fmt(th)}°</text>
        </svg>
      );
    }
  }
}

interface Props { faqs: { q: string; a: string }[] }

export default function AreaCalculatorClient({ faqs }: Props) {
  const [shape, setShape] = useState<ShapeKey>('square');
  const [dims, setDims] = useState<Dims>(DEFAULT_DIMS);

  const parseNum = (s: string): number => {
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };
  const setDim = (k: string, v: number) => setDims((prev) => ({ ...prev, [k]: v }));

  const cfg = SHAPE_CFG[shape];

  const res = useMemo(() => {
    const dimsOk = cfg.fields.every((f) => isFinite(dims[f.k]) && dims[f.k] > 0);
    if (!dimsOk) return { invalid: 'All dimensions must be greater than 0.', area: NaN, perimeter: null as number | null, pLabel: 'Perimeter' };
    const out = cfg.compute(dims);
    if (out.invalid) return { invalid: out.invalid, area: NaN, perimeter: null as number | null, pLabel: 'Perimeter' };
    return { invalid: null, area: out.area, perimeter: out.perimeter, pLabel: out.pLabel };
  }, [cfg, dims]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Area Calculator"
      seoTitle="Area Calculator"
      seoDescription="Area of nine 2D shapes with the formula shown and perimeter whenever your inputs determine it exactly."
      icon={Crop}
      statusNote="100% on-device"
      tagline="Nine flat shapes — area, formula with your numbers, and honest perimeters."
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
                <label className={labelCls} htmlFor="ac-shape">Shape</label>
                <Select value={shape} onValueChange={(v) => setShape(v as ShapeKey)}>
                  <SelectTrigger id="ac-shape" className={`${inputCls} w-full`} aria-label="Choose a 2D shape">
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
                    <label className={labelCls} htmlFor={`ac-${f.k}`}>{f.label}</label>
                    <NumberInput id={`ac-${f.k}`} type="number" inputMode="decimal" step="any" min={0} value={dims[f.k] || ''} onChange={(e) => setDim(f.k, parseNum(e.target.value))} className={inputCls} placeholder={String(f.def)} />
                  </div>
                ))}
              </div>

              {/* Invalid state */}
              {res.invalid && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">{res.invalid}</p>
                </div>
              )}

              {/* Result */}
              {!res.invalid && (
                <>
                  {/* Primary area display */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{cfg.name} Area</div>
                    <div className="mt-1 text-3xl font-bold font-mono text-signal leading-none sm:text-4xl">{fmt(res.area, 4)}</div>
                    <div className="mt-1.5 text-[10px] font-semibold text-muted-foreground">SQUARE UNITS (u²)</div>
                  </div>

                  {/* Formula with numbers plugged in */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-center font-mono text-[12px] sm:text-[13px] font-semibold text-foreground tabular-nums">
                    {cfg.plugged(dims, res.area)}
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-2 text-center font-mono text-[12px] font-bold text-muted-foreground">
                    {cfg.formula}
                  </div>

                  {/* Perimeter stat */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">{res.pLabel}</div>
                    {res.perimeter !== null ? (
                      <>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmt(res.perimeter, 4)}</div>
                        <div className="text-[10px] text-muted-foreground/70">linear units (u)</div>
                      </>
                    ) : (
                      <>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-muted-foreground tabular-nums">—</div>
                        <div className="text-[10px] text-muted-foreground/70">needs all side lengths — base + height alone don&apos;t fix the boundary</div>
                      </>
                    )}
                  </div>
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
                  <p className="text-sm text-muted-foreground">Fix the inputs to draw the shape.</p>
                </div>
              ) : (
                <ShapeDiagram shape={shape} d={dims} />
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Drawn to scale with dashed guides for heights, diagonals, and the sector angle — it reshapes live as you edit the fields.
            </p>
          </div>
        </div>
      }
    />
  );
}
