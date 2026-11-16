'use client';

/**
 * ToolCharts — shared, dependency-free SVG charts for calculator tools.
 *
 * Blueprint Bench design language:
 *   - ink segments  : var(--foreground)  (primary share)
 *   - signal orange : var(--signal)      (secondary / cost share)
 *   - indigo brand  : var(--primary)     (tertiary series)
 *   - muted         : var(--muted-foreground)
 *
 * Every chart is 100% presentational: values are derived from the tool's own
 * existing useMemo() results — NO business logic lives here, NO network, NO
 * storage. Charts re-render live as the user edits inputs.
 *
 * All components are aria-labelled and render crisp at any DPI (pure SVG/DOM).
 */

export const CHART_INK = 'var(--foreground)';
export const CHART_SIGNAL = 'var(--signal)';
export const CHART_PRIMARY = 'var(--primary)';
export const CHART_MUTED = 'var(--muted-foreground)';
export const CHART_TRACK = 'color-mix(in oklab, var(--muted-foreground) 14%, transparent)';

export type ChartSegment = {
  label: string;
  value: number;
  formatted: string;
  color: string;
};

/* ─────────────────────────────────────────────────────────────────────────
 * Micro-label — shared mono caption used as the chart card heading.
 * ───────────────────────────────────────────────────────────────────────── */
export function ChartLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
      {children}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 * DonutChart — live share-of-total donut with center figure + legend.
 * Matches the reference design: ink ring + signal highlight, mono center.
 * ───────────────────────────────────────────────────────────────────────── */
export function DonutChart({
  segments,
  centerLabel,
  centerValue,
  size = 176,
  strokeWidth = 22,
  ariaLabel,
}: {
  segments: ChartSegment[];
  centerLabel: string;
  centerValue: string;
  size?: number;
  strokeWidth?: number;
  ariaLabel: string;
}) {
  const safe = segments.map((s) => ({ ...s, value: Math.max(0, s.value) }));
  const total = safe.reduce((sum, s) => sum + s.value, 0);
  const hasData = total > 0;
  const r = (size - strokeWidth) / 2;
  const C = 2 * Math.PI * r;
  const cx = size / 2;

  // Pure prefix-sum derivation — dash lengths then cumulative offsets (no render mutation).
  const arcs = hasData
    ? safe
        .map((s) => (s.value / total) * C)
        .map((dash, i, dashes) => ({
          ...safe[i],
          dash,
          dashOffset: -dashes.slice(0, i).reduce((a, b) => a + b, 0),
        }))
    : [];

  return (
    <div className="flex flex-col items-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={ariaLabel}
        className="max-w-full"
      >
        <circle cx={cx} cy={cx} r={r} fill="none" stroke={CHART_TRACK} strokeWidth={strokeWidth} />
        {arcs.map((a) => (
          <circle
            key={a.label}
            cx={cx}
            cy={cx}
            r={r}
            fill="none"
            stroke={a.color}
            strokeWidth={strokeWidth}
            strokeDasharray={`${Math.max(0, a.dash - (a.dash > 0 ? 1.5 : 0))} ${C}`}
            strokeDashoffset={a.dashOffset}
            strokeLinecap="butt"
            transform={`rotate(-90 ${cx} ${cx})`}
            style={{ transition: 'stroke-dasharray 300ms ease, stroke-dashoffset 300ms ease' }}
          />
        ))}
        <text x="50%" y="42%" textAnchor="middle" className="fill-muted-foreground" style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.18em' }}>
          <tspan style={{ fontFamily: 'var(--font-mono)' }}>{centerLabel.toUpperCase()}</tspan>
        </text>
        <text x="50%" y="61%" textAnchor="middle" className="fill-foreground" style={{ fontSize: Math.round(size * 0.17), fontWeight: 800 }}>
          {centerValue}
        </text>
      </svg>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
        {safe.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} aria-hidden="true" />
            <span className="font-medium text-foreground">{s.label}</span>
            <span className="break-all font-mono tabular-nums">{s.formatted}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 * CompareBars — live horizontal magnitude comparison (A vs B vs …).
 * ───────────────────────────────────────────────────────────────────────── */
export function CompareBars({ rows, ariaLabel }: { rows: ChartSegment[]; ariaLabel: string }) {
  const safe = rows.map((r) => ({ ...r, value: Math.max(0, r.value) }));
  const max = Math.max(...safe.map((r) => r.value), 1e-9);
  return (
    <div className="space-y-3.5" role="img" aria-label={ariaLabel}>
      {safe.map((r) => {
        const pct = Math.max(r.value > 0 ? 2.5 : 0, (r.value / max) * 100);
        return (
          <div key={r.label}>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{r.label}</span>
              <span className="min-w-0 break-all text-right font-mono text-[12px] font-bold tabular-nums text-foreground">{r.formatted}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full" style={{ backgroundColor: CHART_TRACK }}>
              <div
                className="h-full rounded-full"
                style={{ width: `${pct}%`, backgroundColor: r.color, transition: 'width 300ms ease' }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 * GrowthLineChart — live balance-over-time line + soft area fill.
 * points: y values sampled evenly across the x axis.
 * ───────────────────────────────────────────────────────────────────────── */
export function GrowthLineChart({
  points,
  color = CHART_SIGNAL,
  height = 190,
  formatY,
  xLabels,
  ariaLabel,
  baselineZero = true,
}: {
  points: number[];
  color?: string;
  height?: number;
  formatY: (n: number) => string;
  xLabels?: string[];
  ariaLabel: string;
  /** when true the y axis starts at 0 (money); false = auto min (temperature-like). */
  baselineZero?: boolean;
}) {
  const W = 320;
  const H = height;
  const padX = 4;
  const padTop = 10;
  const padBottom = 22;

  const valid = points.filter((p) => isFinite(p));
  const hasData = valid.length >= 2;
  const minV = baselineZero ? 0 : Math.min(...valid);
  const maxV = Math.max(...valid, baselineZero ? 1e-9 : minV + 1e-9);
  const span = maxV - minV || 1;

  const xy = (arr: number[]): [number, number][] =>
    arr.map((v, i) => [
      padX + (i / Math.max(1, arr.length - 1)) * (W - padX * 2),
      padTop + (1 - (v - minV) / span) * (H - padTop - padBottom),
    ]);

  const pts = hasData ? xy(valid) : [];
  const linePath = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaPath = hasData
    ? `${linePath} L${pts[pts.length - 1][0].toFixed(1)},${H - padBottom} L${pts[0][0].toFixed(1)},${H - padBottom} Z`
    : '';

  const first = valid.length ? formatY(valid[0]) : '';
  const last = valid.length ? formatY(valid[valid.length - 1]) : '';

  return (
    <div role="img" aria-label={ariaLabel}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" preserveAspectRatio="none" style={{ maxHeight: height + 8 }}>
        {[0.25, 0.5, 0.75].map((g) => (
          <line
            key={g}
            x1={padX}
            x2={W - padX}
            y1={padTop + g * (H - padTop - padBottom)}
            y2={padTop + g * (H - padTop - padBottom)}
            stroke={CHART_TRACK}
            strokeWidth="1"
          />
        ))}
        {hasData && <path d={areaPath} fill={color} opacity="0.13" />}
        {hasData && <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
        {hasData && (
          <>
            <circle cx={pts[0][0]} cy={pts[0][1]} r="3.5" fill={CHART_INK} />
            <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="4" fill={color} stroke={CHART_INK} strokeWidth="1.5" />
          </>
        )}
      </svg>
      <div className="mt-1.5 flex items-baseline justify-between gap-2 font-mono text-[10px] font-bold text-muted-foreground">
        <span className="min-w-0 break-all">{xLabels?.[0] ?? first}</span>
        <span className="min-w-0 break-all text-center font-mono text-[11px] text-foreground">{hasData ? `${formatY(minV === 0 ? 0 : minV)} → ${last}` : ''}</span>
        <span className="min-w-0 break-all text-right">{xLabels?.[1] ?? ''}</span>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 * ColumnChart — live vertical columns (per-day hours, per-category values).
 * ───────────────────────────────────────────────────────────────────────── */
export function ColumnChart({
  rows,
  height = 150,
  ariaLabel,
}: {
  rows: ChartSegment[];
  height?: number;
  ariaLabel: string;
}) {
  const safe = rows.map((r) => ({ ...r, value: Math.max(0, r.value) }));
  const max = Math.max(...safe.map((r) => r.value), 1e-9);
  const hasData = safe.some((r) => r.value > 0);

  return (
    <div role="img" aria-label={ariaLabel}>
      <div className="flex items-end gap-1.5" style={{ height }}>
        {safe.map((r) => {
          const pct = Math.max(r.value > 0 ? 3 : 0, (r.value / max) * 100);
          return (
            <div key={r.label} className="flex h-full flex-1 flex-col justify-end" title={`${r.label}: ${r.formatted}`}>
              <div
                className="w-full rounded-t-md"
                style={{ height: `${pct}%`, backgroundColor: r.color, transition: 'height 300ms ease', minHeight: r.value > 0 ? 3 : 0 }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-1.5">
        {safe.map((r) => (
          <div key={r.label} className="flex-1 truncate text-center font-mono text-[9px] font-bold uppercase text-muted-foreground">
            {r.label}
          </div>
        ))}
      </div>
      {!hasData && (
        <div className="mt-2 text-center font-mono text-[10px] text-muted-foreground">No data yet</div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
 * GaugeScale — zoned horizontal scale with live value marker (BMI etc.).
 * ───────────────────────────────────────────────────────────────────────── */
export function GaugeScale({
  min,
  max,
  value,
  zones,
  formatValue,
  ariaLabel,
}: {
  min: number;
  max: number;
  value: number;
  zones: { to: number; color: string; label: string }[];
  formatValue: (n: number) => string;
  ariaLabel: string;
}) {
  const clamped = Math.min(max, Math.max(min, isFinite(value) ? value : min));
  const span = max - min || 1;
  const markerPct = ((clamped - min) / span) * 100;

  // Pure derivation — no outer-variable reassignment during render (React compiler safe).
  const zoneSegments = zones.map((z, i) => {
    const zoneStart = i === 0 ? min : Math.min(max, zones[i - 1].to);
    const widthPct = ((Math.min(max, z.to) - zoneStart) / span) * 100;
    return { ...z, widthPct, start: zoneStart };
  });

  return (
    <div role="img" aria-label={ariaLabel}>
      <div className="relative pt-6">
        <div
          className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
          style={{ left: `${Math.min(97, Math.max(3, markerPct))}%`, transition: 'left 300ms ease' }}
        >
          <span className="rounded-md bg-foreground px-2 py-0.5 font-mono text-[11px] font-bold text-background tabular-nums">
            {formatValue(clamped)}
          </span>
          <span className="mt-0.5 block h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-foreground" aria-hidden="true" />
        </div>
        <div className="flex h-3 overflow-hidden rounded-full">
          {zoneSegments.map((z) => (
            <div key={z.label} style={{ width: `${z.widthPct}%`, backgroundColor: z.color }} title={z.label} />
          ))}
        </div>
      </div>
      <div className="mt-2 flex justify-between font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
        {zones.map((z) => (
          <span key={z.label}>{z.label}</span>
        ))}
      </div>
      <div className="mt-1 flex justify-between font-mono text-[9px] text-muted-foreground/70">
        <span>{formatValue(min)}</span>
        <span>{formatValue(max)}</span>
      </div>
    </div>
  );
}
