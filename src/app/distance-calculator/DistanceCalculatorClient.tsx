'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED, CHART_TRACK } from '@/components/shared/ToolCharts';
import { MapPin, Ruler, Sigma, Shapes } from '@/components/shared/sprite-icons';

/**
 * Distance Calculator — Euclidean distance between two points.
 *
 * 2D: d = √((x2−x1)² + (y2−y1)²)          → (1,2)→(4,6): √(9+16) = 5
 * 3D: d = √((x2−x1)² + (y2−y1)² + (z2−z1)²) → (1,2,3)→(4,6,10): √(9+16+49) = √74 ≈ 8.6023
 * Midpoint averages each axis: ((x1+x2)/2, (y1+y2)/2[, (z1+z2)/2]).
 */

interface Props { faqs: { q: string; a: string }[] }

type Pt = { x: number; y: number };

type Res =
  | { kind: 'empty' }
  | { kind: 'invalid' }
  | { kind: 'ok'; d: number; worked: string[]; mid: string; dx: number; dy: number; dz: number | null; p1: Pt; p2: Pt };

const fmt = (v: number, frac = 4): string =>
  Number.isFinite(v) ? new Intl.NumberFormat('en-US', { maximumFractionDigits: frac }).format(v) : '—';

const num = (s: string): number | null => {
  const t = s.trim();
  if (t === '') return null;
  const v = Number(t);
  return Number.isFinite(v) ? v : NaN;
};

function niceStep(raw: number): number {
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  for (const m of [1, 2, 5, 10]) if (m * pow >= raw) return m * pow;
  return 10 * pow;
}

const FEATURES = [
  { icon: MapPin, title: '2D and 3D in One Tool', desc: 'Flip between planar and spatial coordinates without re-entering anything — the z-fields appear only when you switch to 3D mode.' },
  { icon: Ruler, title: 'Exact Pythagorean Math', desc: 'Straight from the textbook: √(Δx² + Δy²) or √(Δx² + Δy² + Δz²). The defaults land on clean answers — 5 and √74 ≈ 8.6023 — so you can verify the wiring at a glance.' },
  { icon: Shapes, title: 'Midpoint Included', desc: 'Every result pairs the distance with the midpoint of the segment, which is exactly what bisecting a line, centering a label, or placing a marker between two coordinates needs.' },
  { icon: Sigma, title: 'Formula Worked Out', desc: 'The steps panel substitutes your values term by term — √((4−1)² + (6−2)²) = √(9 + 16) = √25 = 5 — so you can copy the derivation, not just the answer.' },
];

const HOW_IT_WORKS = [
  { icon: MapPin, title: '1. Pick 2D or 3D', desc: 'Working on a map, floor plan, or graph? Use 2D. Adding height, depth, or a third sensor axis? Switch to 3D and the z-fields appear.' },
  { icon: Ruler, title: '2. Enter Both Points', desc: 'Type each coordinate pair (or triple). Results update live as you type — try changing 6 to 2 on the second point and watch the distance become 3.' },
  { icon: Sigma, title: '3. Read Distance & Midpoint', desc: 'Get the distance big, the substituted formula step by step, the midpoint coordinates, and — in 2D mode — the segment drawn on a labeled grid.' },
];

export default function DistanceCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<'2d' | '3d'>('2d');
  const [x1s, setX1s] = useState('1');
  const [y1s, setY1s] = useState('2');
  const [z1s, setZ1s] = useState('3');
  const [x2s, setX2s] = useState('4');
  const [y2s, setY2s] = useState('6');
  const [z2s, setZ2s] = useState('10');

  const res = useMemo<Res>(() => {
    const x1 = num(x1s), y1 = num(y1s), x2 = num(x2s), y2 = num(y2s);
    const z1 = mode === '3d' ? num(z1s) : null;
    const z2 = mode === '3d' ? num(z2s) : null;
    const needed = mode === '3d' ? [x1, y1, z1, x2, y2, z2] : [x1, y1, x2, y2];
    if (needed.every((v) => v === null)) return { kind: 'empty' };
    if (needed.some((v) => v === null || Number.isNaN(v))) return { kind: 'invalid' };

    const dx = (x2 as number) - (x1 as number);
    const dy = (y2 as number) - (y1 as number);
    const dz = mode === '3d' ? (z2 as number) - (z1 as number) : null;
    const sumSquares = dx * dx + dy * dy + (dz ?? 0) * (dz ?? 0);
    const d = Math.sqrt(sumSquares);

    const sq = (v: number) => (v < 0 ? `(${fmt(v)})²` : `${fmt(v)}²`);
    const worked =
      mode === '3d'
        ? [
            'd = √((x₂−x₁)² + (y₂−y₁)² + (z₂−z₁)²)',
            `d = √(${sq(dx)} + ${sq(dy)} + ${sq(dz as number)})`,
            `d = √(${fmt(dx * dx)} + ${fmt(dy * dy)} + ${fmt((dz as number) * (dz as number))})`,
            `d = √${fmt(sumSquares)}`,
            `d ≈ ${fmt(d)}`,
          ]
        : [
            'd = √((x₂−x₁)² + (y₂−y₁)²)',
            `d = √(${sq(dx)} + ${sq(dy)})`,
            `d = √(${fmt(dx * dx)} + ${fmt(dy * dy)})`,
            `d = √${fmt(sumSquares)}`,
            `d = ${fmt(d)}`,
          ];

    const mid =
      mode === '3d'
        ? `(${fmt(((x1 as number) + (x2 as number)) / 2)}, ${fmt(((y1 as number) + (y2 as number)) / 2)}, ${fmt(((z1 as number) + (z2 as number)) / 2)})`
        : `(${fmt(((x1 as number) + (x2 as number)) / 2)}, ${fmt(((y1 as number) + (y2 as number)) / 2)})`;

    return {
      kind: 'ok',
      d,
      worked,
      mid,
      dx,
      dy,
      dz,
      p1: { x: x1 as number, y: y1 as number },
      p2: { x: x2 as number, y: y2 as number },
    };
  }, [mode, x1s, y1s, z1s, x2s, y2s, z2s]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  // ——— 2D plot geometry (square area, equal spans → segment undistorted) ———
  const plot = useMemo(() => {
    if (res.kind !== 'ok') return null;
    const cx = (res.p1.x + res.p2.x) / 2;
    const cy = (res.p1.y + res.p2.y) / 2;
    const half = Math.max(Math.abs(res.p2.x - res.p1.x), Math.abs(res.p2.y - res.p1.y), 2) * 0.75 + 0.5;
    const xmin = cx - half, xmax = cx + half, ymin = cy - half, ymax = cy + half;
    const PX = 44, PY = 12, PW = 264, PH = 264;
    const X = (v: number) => PX + ((v - xmin) / (xmax - xmin)) * PW;
    const Y = (v: number) => PY + PH - ((v - ymin) / (ymax - ymin)) * PH;
    const step = niceStep((xmax - xmin) / 5);
    const xTicks: number[] = [];
    for (let v = Math.ceil(xmin / step) * step; v <= xmax + 1e-9; v += step) xTicks.push(v);
    const yTicks: number[] = [];
    for (let v = Math.ceil(ymin / step) * step; v <= ymax + 1e-9; v += step) yTicks.push(v);
    return { PX, PY, PW, PH, X, Y, xTicks, yTicks };
  }, [res]);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Distance Calculator"
      seoTitle="Distance Calculator"
      seoDescription="Straight-line distance between two points in 2D or 3D, with the worked formula and midpoint."
      icon={MapPin}
      statusNote="100% on-device"
      tagline="Euclidean distance between two points — 2D or 3D — with worked steps and the midpoint."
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
                <label htmlFor="dist-mode" className={labelCls}>Dimension</label>
                <Select value={mode} onValueChange={(v) => setMode(v as '2d' | '3d')}>
                  <SelectTrigger id="dist-mode" className="h-11 text-sm" aria-label="Distance dimension">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2d">2D — (x, y)</SelectItem>
                    <SelectItem value="3d">3D — (x, y, z)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Inputs */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="dist-x1" className={labelCls}>x₁</label>
                  <NumberInput id="dist-x1" type="number" inputMode="decimal" step="any" className={inputCls} value={x1s} onChange={(e) => setX1s(e.target.value)} aria-label="Point 1 x coordinate" />
                </div>
                <div>
                  <label htmlFor="dist-y1" className={labelCls}>y₁</label>
                  <NumberInput id="dist-y1" type="number" inputMode="decimal" step="any" className={inputCls} value={y1s} onChange={(e) => setY1s(e.target.value)} aria-label="Point 1 y coordinate" />
                </div>
                {mode === '3d' && (
                  <div>
                    <label htmlFor="dist-z1" className={labelCls}>z₁</label>
                    <NumberInput id="dist-z1" type="number" inputMode="decimal" step="any" className={inputCls} value={z1s} onChange={(e) => setZ1s(e.target.value)} aria-label="Point 1 z coordinate" />
                  </div>
                )}
                <div>
                  <label htmlFor="dist-x2" className={labelCls}>x₂</label>
                  <NumberInput id="dist-x2" type="number" inputMode="decimal" step="any" className={inputCls} value={x2s} onChange={(e) => setX2s(e.target.value)} aria-label="Point 2 x coordinate" />
                </div>
                <div>
                  <label htmlFor="dist-y2" className={labelCls}>y₂</label>
                  <NumberInput id="dist-y2" type="number" inputMode="decimal" step="any" className={inputCls} value={y2s} onChange={(e) => setY2s(e.target.value)} aria-label="Point 2 y coordinate" />
                </div>
                {mode === '3d' && (
                  <div>
                    <label htmlFor="dist-z2" className={labelCls}>z₂</label>
                    <NumberInput id="dist-z2" type="number" inputMode="decimal" step="any" className={inputCls} value={z2s} onChange={(e) => setZ2s(e.target.value)} aria-label="Point 2 z coordinate" />
                  </div>
                )}
              </div>

              {/* Empty / invalid */}
              {res.kind === 'empty' && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <MapPin className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter both points to measure the distance between them.</p>
                </div>
              )}
              {res.kind === 'invalid' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Every coordinate must be a valid number.</p>
                </div>
              )}

              {/* OK */}
              {res.kind === 'ok' && (
                <>
                  {/* Primary distance */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Distance</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none">{fmt(res.d)}</div>
                    <div className="mt-2 font-mono text-[12px] sm:text-sm font-bold text-foreground">{res.worked[res.worked.length - 2]} — exact form shown in the steps panel</div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Δx</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{fmt(res.dx)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Δy</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{fmt(res.dy)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Δz</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{res.dz === null ? '—' : fmt(res.dz)}</div>
                    </div>
                  </div>

                  {/* Midpoint note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Midpoint: <span className="font-mono font-bold text-foreground">{res.mid}</span> — each axis averaged between the two endpoints. This is the straight-line (Euclidean) distance, not a travel-route length.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — formula card + 2D plot */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Formula & Plot</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 py-2">
              {res.kind === 'ok' ? (
                <>
                  {/* Worked formula card */}
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                    {res.worked.map((line, i) => (
                      <div
                        key={i}
                        className={`font-mono text-[12px] leading-6 ${i === 0 ? 'text-muted-foreground' : i === res.worked.length - 1 ? 'font-bold text-signal' : 'font-bold text-foreground'}`}
                      >
                        {line}
                      </div>
                    ))}
                  </div>

                  {/* 2D segment plot */}
                  {mode === '2d' && plot ? (
                    <svg viewBox="0 0 320 312" className="mx-auto h-auto w-full max-w-[400px]" role="img" aria-label={`Grid plot of the segment from (${fmt(res.p1.x)}, ${fmt(res.p1.y)}) to (${fmt(res.p2.x)}, ${fmt(res.p2.y)}) with length ${fmt(res.d)}`}>
                      {plot.xTicks.map((v) => (
                        <g key={`gx-${v}`}>
                          <line x1={plot.X(v)} y1={plot.PY} x2={plot.X(v)} y2={plot.PY + plot.PH} stroke={CHART_TRACK} strokeWidth={1} />
                          <text x={plot.X(v)} y={plot.PY + plot.PH + 14} fontSize={8.5} fill={CHART_MUTED} textAnchor="middle" fontFamily="ui-monospace, monospace">{fmt(v, 2)}</text>
                        </g>
                      ))}
                      {plot.yTicks.map((v) => (
                        <g key={`gy-${v}`}>
                          <line x1={plot.PX} y1={plot.Y(v)} x2={plot.PX + plot.PW} y2={plot.Y(v)} stroke={CHART_TRACK} strokeWidth={1} />
                          <text x={plot.PX - 6} y={plot.Y(v) + 3} fontSize={8.5} fill={CHART_MUTED} textAnchor="end" fontFamily="ui-monospace, monospace">{fmt(v, 2)}</text>
                        </g>
                      ))}
                      {plot.yTicks.some((v) => v === 0) && (
                        <line x1={plot.PX} y1={plot.Y(0)} x2={plot.PX + plot.PW} y2={plot.Y(0)} stroke={CHART_MUTED} strokeWidth={1.2} />
                      )}

                      {/* Segment + midpoint */}
                      <line x1={plot.X(res.p1.x)} y1={plot.Y(res.p1.y)} x2={plot.X(res.p2.x)} y2={plot.Y(res.p2.y)} stroke={CHART_SIGNAL} strokeWidth={2.4} strokeLinecap="round" />
                      <circle
                        cx={(plot.X(res.p1.x) + plot.X(res.p2.x)) / 2}
                        cy={(plot.Y(res.p1.y) + plot.Y(res.p2.y)) / 2}
                        r={3.2} fill="var(--card)" stroke={CHART_MUTED} strokeWidth={1.5}
                      />
                      <text
                        x={(plot.X(res.p1.x) + plot.X(res.p2.x)) / 2}
                        y={(plot.Y(res.p1.y) + plot.Y(res.p2.y)) / 2 + (plot.Y(res.p2.y) <= plot.Y(res.p1.y) ? -9 : 15)}
                        fontSize={9.5} fill={CHART_INK} fontWeight="bold" textAnchor="middle" fontFamily="ui-monospace, monospace"
                      >
                        d = {fmt(res.d)}
                      </text>

                      {/* Endpoints */}
                      {[res.p1, res.p2].map((p, i) => (
                        <g key={`pt-${i}`}>
                          <circle cx={plot.X(p.x)} cy={plot.Y(p.y)} r={4.5} fill={CHART_PRIMARY} stroke="var(--card)" strokeWidth={1.5} />
                          <text
                            x={plot.X(p.x) + (plot.X(p.x) > plot.PX + plot.PW / 2 ? -8 : 8)}
                            y={plot.Y(p.y) + (plot.Y(p.y) > plot.PY + plot.PH / 2 ? -8 : 12)}
                            fontSize={9.5} fill={CHART_INK} fontWeight="bold" textAnchor={plot.X(p.x) > plot.PX + plot.PW / 2 ? 'end' : 'start'}
                            fontFamily="ui-monospace, monospace"
                          >
                            ({fmt(p.x)}, {fmt(p.y)})
                          </text>
                        </g>
                      ))}
                    </svg>
                  ) : (
                    <p className="rounded-lg border border-border/60 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      The grid plot is two-dimensional — switch to 2D mode to see your segment drawn with both endpoints and the midpoint marked. The z-difference is fully included in the formula above.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                  Enter both points to see the Pythagorean steps substituted with your values, plus the segment plot in 2D mode.
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — every step of √(Δx² + Δy² + Δz²) is re-derived from your own coordinates.
            </p>
          </div>
        </div>
      }
    />
  );
}
