'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED, CHART_TRACK } from '@/components/shared/ToolCharts';
import { TrendingUp, MapPin, Ruler, Sigma } from '@/components/shared/sprite-icons';

/**
 * Slope Calculator — slope of a straight line two ways.
 *
 * Two Points:  m = (y2 - y1) / (x2 - x1), guarded for x2 = x1 (vertical → undefined).
 * Point+Angle: m = tan(angle), guarded for ±90° (tan blows up → vertical).
 * Derived:     angle = atan(m)·180/π, distance = √(Δx² + Δy²), intercept b = y1 − m·x1
 *              (line equation y = mx + b). All math is plain JS, on-device.
 */

interface Props { faqs: { q: string; a: string }[] }

type Pt = { x: number; y: number };

type Res =
  | { kind: 'empty' }
  | { kind: 'invalid' }
  | { kind: 'vertical'; eqNote: string }
  | {
      kind: 'ok';
      m: number;
      angleDeg: number;
      distance: number | null; // null in Point + Angle mode (needs two points)
      b: number;
      p1: Pt;
      p2: Pt;
      worked: string;
    };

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

function tickLabel(v: number): string {
  return fmt(v, 2);
}

function lineEq(m: number, b: number): string {
  const mStr = m === 1 ? '' : m === -1 ? '−' : fmt(m);
  if (b === 0) return `y = ${mStr}x`;
  const bAbs = fmt(Math.abs(b));
  return b > 0 ? `y = ${mStr}x + ${bAbs}` : `y = ${mStr}x − ${bAbs}`;
}

const FEATURES = [
  { icon: TrendingUp, title: 'Two Ways In', desc: 'Enter two points and get rise over run, or a single point plus the line angle — m = tan(63.435°) ≈ 2 matches points (1, 2) → (4, 8) exactly.' },
  { icon: MapPin, title: 'Live Grid Plot', desc: 'The line is drawn on a labeled coordinate grid with both points pinned, plus the dashed rise/run triangle that shows the 6-up, 3-over story behind m = 2.' },
  { icon: Ruler, title: 'Angle & Distance', desc: 'Every result includes the incline angle atan(m) in degrees and the straight-line distance between your points — 63.435° and ≈ 6.708 for the defaults.' },
  { icon: Sigma, title: 'Exact Line Equation', desc: 'The y = mx + b form is built with b = y1 − m·x1, so points (1, 2) and (4, 8) resolve to y = 2x with zero rounding drift in the intercept.' },
];

const HOW_IT_WORKS = [
  { icon: MapPin, title: '1. Pick a Mode', desc: 'Choose "Two Points" when you know coordinates on the line, or "Point + Angle" when you know where it passes and how steep it climbs.' },
  { icon: TrendingUp, title: '2. Enter the Numbers', desc: 'Type the coordinates (or point + angle in degrees). Everything recomputes live — try x2 = x1 to see the vertical-line guard fire.' },
  { icon: Ruler, title: '3. Read Slope, Angle & Equation', desc: 'Get slope m, the incline angle, point-to-point distance, the y-intercept, and the full y = mx + b equation with the plot alongside.' },
];

export default function SlopeCalculatorClient({ faqs }: Props) {
  const [mode, setMode] = useState<'points' | 'angle'>('points');
  const [x1s, setX1s] = useState('1');
  const [y1s, setY1s] = useState('2');
  const [x2s, setX2s] = useState('4');
  const [y2s, setY2s] = useState('8');
  const [angleS, setAngleS] = useState('63.435');

  const res = useMemo<Res>(() => {
    const x1 = num(x1s);
    const y1 = num(y1s);
    if (x1 === null && y1 === null && (mode === 'angle' ? angleS.trim() === '' : x2s.trim() === '' && y2s.trim() === '')) {
      return { kind: 'empty' };
    }
    if (x1 === null || y1 === null) return x1s.trim() === '' && y1s.trim() === '' ? { kind: 'empty' } : { kind: 'invalid' };
    if (Number.isNaN(x1) || Number.isNaN(y1)) return { kind: 'invalid' };

    if (mode === 'points') {
      const x2 = num(x2s);
      const y2 = num(y2s);
      if (x2 === null || y2 === null) return { kind: 'empty' };
      if (Number.isNaN(x2) || Number.isNaN(y2)) return { kind: 'invalid' };
      const dx = x2 - x1;
      const dy = y2 - y1;
      if (dx === 0) {
        return { kind: 'vertical', eqNote: `x = ${fmt(x1)}` };
      }
      const m = dy / dx;
      const angleDeg = (Math.atan(m) * 180) / Math.PI;
      const distance = Math.hypot(dx, dy);
      const b = y1 - m * x1;
      const worked = `m = (y₂ − y₁) / (x₂ − x₁) = (${fmt(y2)} − ${fmt(y1)}) / (${fmt(x2)} − ${fmt(x1)}) = ${fmt(dy)} / ${fmt(dx)}`;
      return { kind: 'ok', m, angleDeg, distance, b, p1: { x: x1, y: y1 }, p2: { x: x2, y: y2 }, worked };
    }

    // Point + Angle mode
    const angleDeg = num(angleS);
    if (angleDeg === null) return { kind: 'empty' };
    if (Number.isNaN(angleDeg)) return { kind: 'invalid' };
    const rad = (angleDeg * Math.PI) / 180;
    if (Math.abs(angleDeg) % 180 === 90) {
      return { kind: 'vertical', eqNote: `x = ${fmt(x1)}` };
    }
    const m = Math.tan(rad);
    const b = y1 - m * x1;
    const p2: Pt = { x: x1 + 1, y: y1 + m };
    const worked = `m = tan(${fmt(angleDeg)}°) = ${fmt(m)}`;
    return { kind: 'ok', m, angleDeg, distance: null, b, p1: { x: x1, y: y1 }, p2, worked };
  }, [mode, x1s, y1s, x2s, y2s, angleS]);

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  // ——— Plot geometry (square plot area → slope is drawn undistorted) ———
  const plot = useMemo(() => {
    if (res.kind !== 'ok') return null;
    const pts = [res.p1, res.p2];
    const cx = (pts[0].x + pts[1].x) / 2;
    const cy = (pts[0].y + pts[1].y) / 2;
    const span = Math.max(Math.abs(pts[1].x - pts[0].x), Math.abs(pts[1].y - pts[0].y), 2) * 1.5;
    const half = Math.max(span / 2, 1.5);
    const xmin = cx - half, xmax = cx + half, ymin = cy - half, ymax = cy + half;
    const PX = 44, PY = 12, PW = 264, PH = 264;
    const X = (v: number) => PX + ((v - xmin) / (xmax - xmin)) * PW;
    const Y = (v: number) => PY + PH - ((v - ymin) / (ymax - ymin)) * PH;
    const xStep = niceStep((xmax - xmin) / 5);
    const yStep = niceStep((ymax - ymin) / 5);
    const xTicks: number[] = [];
    for (let v = Math.ceil(xmin / xStep) * xStep; v <= xmax + 1e-9; v += xStep) xTicks.push(v);
    const yTicks: number[] = [];
    for (let v = Math.ceil(ymin / yStep) * yStep; v <= ymax + 1e-9; v += yStep) yTicks.push(v);
    return { xmin, xmax, ymin, ymax, PX, PY, PW, PH, X, Y, xTicks, yTicks, xStep, yStep };
  }, [res]);

  const t = 1e5; // line extension parameter (clipped to the plot rect)
  const clipId = 'slope-line-clip';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Slope Calculator"
      seoTitle="Slope Calculator"
      seoDescription="Slope from two points or a point plus angle — with incline angle, distance, intercept, and a live grid plot."
      icon={TrendingUp}
      statusNote="100% on-device"
      tagline="Rise over run from two points or a point plus angle — slope, angle, distance, and the y = mx + b equation."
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
                <label htmlFor="slope-mode" className={labelCls}>Mode</label>
                <Select value={mode} onValueChange={(v) => setMode(v as 'points' | 'angle')}>
                  <SelectTrigger id="slope-mode" className="h-11 text-sm" aria-label="Slope input mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="points">Two Points</SelectItem>
                    <SelectItem value="angle">Point + Angle</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Inputs */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label htmlFor="slope-x1" className={labelCls}>x₁</label>
                  <NumberInput id="slope-x1" type="number" inputMode="decimal" step="any" className={inputCls} value={x1s} onChange={(e) => setX1s(e.target.value)} aria-label="Point 1 x coordinate" />
                </div>
                <div>
                  <label htmlFor="slope-y1" className={labelCls}>y₁</label>
                  <NumberInput id="slope-y1" type="number" inputMode="decimal" step="any" className={inputCls} value={y1s} onChange={(e) => setY1s(e.target.value)} aria-label="Point 1 y coordinate" />
                </div>
                {mode === 'points' ? (
                  <>
                    <div>
                      <label htmlFor="slope-x2" className={labelCls}>x₂</label>
                      <NumberInput id="slope-x2" type="number" inputMode="decimal" step="any" className={inputCls} value={x2s} onChange={(e) => setX2s(e.target.value)} aria-label="Point 2 x coordinate" />
                    </div>
                    <div>
                      <label htmlFor="slope-y2" className={labelCls}>y₂</label>
                      <NumberInput id="slope-y2" type="number" inputMode="decimal" step="any" className={inputCls} value={y2s} onChange={(e) => setY2s(e.target.value)} aria-label="Point 2 y coordinate" />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label htmlFor="slope-angle" className={labelCls}>Angle (°)</label>
                      <NumberInput id="slope-angle" type="number" inputMode="decimal" step="any" className={inputCls} value={angleS} onChange={(e) => setAngleS(e.target.value)} aria-label="Line angle in degrees from the positive x-axis" />
                    </div>
                    <div className="hidden sm:block" aria-hidden="true" />
                  </>
                )}
              </div>

              {/* Empty state */}
              {res.kind === 'empty' && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <TrendingUp className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Fill in every field above to compute the slope.</p>
                </div>
              )}

              {/* Invalid state */}
              {res.kind === 'invalid' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">All fields must be valid numbers.</p>
                </div>
              )}

              {/* Vertical line guard */}
              {res.kind === 'vertical' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Slope is undefined (vertical line).</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-red-500/80">
                    Every x on this line equals {res.eqNote}, so the run is 0 and m = Δy / 0 cannot be computed. The line equation is <span className="font-mono font-bold">{res.eqNote}</span> — it has no y-intercept.
                  </p>
                </div>
              )}

              {/* OK results */}
              {res.kind === 'ok' && (
                <>
                  {/* Primary slope */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Slope m</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none">{fmt(res.m)}</div>
                    <div className="mt-2 font-mono text-[12px] sm:text-sm font-bold text-foreground">{res.worked}</div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Angle from +x</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{fmt(res.angleDeg)}°</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Distance P₁→P₂</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{res.distance === null ? '—' : fmt(res.distance)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">y-intercept b</div>
                      <div className="mt-0.5 text-[15px] sm:text-lg font-bold tabular-nums text-foreground">{fmt(res.b)}</div>
                    </div>
                  </div>

                  {/* Line equation */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Line equation: <span className="font-mono font-bold text-signal">{lineEq(res.m, res.b)}</span>
                    {' '}— intercept from b = y₁ − m·x₁ = {fmt(res.p1.y)} − {fmt(res.m)} × {fmt(res.p1.x)}.
                    {res.distance === null && ' Distance needs two points, so Point + Angle mode reports an em-dash there.'}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live grid plot */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Grid Plot</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {res.kind === 'ok' && plot ? (
                <svg viewBox="0 0 320 312" className="mx-auto h-auto w-full max-w-[420px]" role="img" aria-label={`Grid plot of the line with slope ${fmt(res.m)} through (${fmt(res.p1.x)}, ${fmt(res.p1.y)}) and (${fmt(res.p2.x)}, ${fmt(res.p2.y)})`}>
                  <defs>
                    <clipPath id={clipId}>
                      <rect x={plot.PX} y={plot.PY} width={plot.PW} height={plot.PH} />
                    </clipPath>
                  </defs>

                  {/* Grid lines + tick labels */}
                  {plot.xTicks.map((v) => (
                    <g key={`gx-${v}`}>
                      <line x1={plot.X(v)} y1={plot.PY} x2={plot.X(v)} y2={plot.PY + plot.PH} stroke={CHART_TRACK} strokeWidth={1} />
                      <text x={plot.X(v)} y={plot.PY + plot.PH + 14} fontSize={8.5} fill={CHART_MUTED} textAnchor="middle" fontFamily="ui-monospace, monospace">{tickLabel(v)}</text>
                    </g>
                  ))}
                  {plot.yTicks.map((v) => (
                    <g key={`gy-${v}`}>
                      <line x1={plot.PX} y1={plot.Y(v)} x2={plot.PX + plot.PW} y2={plot.Y(v)} stroke={CHART_TRACK} strokeWidth={1} />
                      <text x={plot.PX - 6} y={plot.Y(v) + 3} fontSize={8.5} fill={CHART_MUTED} textAnchor="end" fontFamily="ui-monospace, monospace">{tickLabel(v)}</text>
                    </g>
                  ))}

                  {/* Zero axes */}
                  {plot.ymin <= 0 && plot.xmax >= 0 && (
                    <line x1={plot.X(0)} y1={plot.PY} x2={plot.X(0)} y2={plot.PY + plot.PH} stroke={CHART_MUTED} strokeWidth={1.2} />
                  )}
                  {plot.xmin <= 0 && plot.ymax >= 0 && (
                    <line x1={plot.PX} y1={plot.Y(0)} x2={plot.PX + plot.PW} y2={plot.Y(0)} stroke={CHART_MUTED} strokeWidth={1.2} />
                  )}

                  {/* Rise / run triangle (two distinct points only) */}
                  {mode === 'points' && res.p1.x !== res.p2.x && res.p1.y !== res.p2.y && (
                    <g clipPath={`url(#${clipId})`}>
                      <path
                        d={`M ${plot.X(res.p1.x)} ${plot.Y(res.p1.y)} L ${plot.X(res.p2.x)} ${plot.Y(res.p1.y)} L ${plot.X(res.p2.x)} ${plot.Y(res.p2.y)}`}
                        fill="none" stroke={CHART_MUTED} strokeWidth={1.2} strokeDasharray="4 3"
                      />
                      <text
                        x={(plot.X(res.p1.x) + plot.X(res.p2.x)) / 2}
                        y={plot.Y(res.p1.y) + (res.p2.y > res.p1.y ? 13 : -7)}
                        fontSize={9} fill={CHART_INK} textAnchor="middle" fontWeight="bold" fontFamily="ui-monospace, monospace"
                      >
                        run {fmt(res.p2.x - res.p1.x)}
                      </text>
                      <text
                        x={plot.X(res.p2.x) + (res.p2.x >= res.p1.x ? 6 : -6)}
                        y={(plot.Y(res.p1.y) + plot.Y(res.p2.y)) / 2}
                        fontSize={9} fill={CHART_INK} textAnchor={res.p2.x >= res.p1.x ? 'start' : 'end'} fontWeight="bold" fontFamily="ui-monospace, monospace"
                      >
                        rise {fmt(res.p2.y - res.p1.y)}
                      </text>
                    </g>
                  )}

                  {/* The line */}
                  <g clipPath={`url(#${clipId})`}>
                    <line
                      x1={plot.X(res.p1.x - t)} y1={plot.Y(res.p1.y - t * res.m)}
                      x2={plot.X(res.p1.x + t)} y2={plot.Y(res.p1.y + t * res.m)}
                      stroke={CHART_SIGNAL} strokeWidth={2.2} strokeLinecap="round"
                    />
                  </g>

                  {/* Points + coordinate labels */}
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
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                  {res.kind === 'vertical'
                    ? 'A vertical line cannot be drawn with a slope value — it is the set of all points with a single x-coordinate.'
                    : 'Enter the coordinates (or point + angle) to draw the line on the grid with its rise/run triangle.'}
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the dashed triangle shows the run across and the rise up, and slope = rise ÷ run.
            </p>
          </div>
        </div>
      }
    />
  );
}
