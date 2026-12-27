'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { CompareBars, ChartLabel, CHART_PRIMARY, CHART_SIGNAL, CHART_MUTED } from '@/components/shared/ToolCharts';
import { SlidersHorizontal, Sigma, Scale, BarChart3 } from '@/components/shared/sprite-icons';

/**
 * Confidence Interval Calculator — pure JS, no libraries.
 *
 * Mean:        CI = x̄ ± crit × σ/√n            (se = σ/√n)
 * Proportion:  Wald:   CI = p̂ ± z√(p̂(1−p̂)/n)
 *              Wilson: center = (p̂ + z²/2n)/(1 + z²/n),
 *                      half = z/(1 + z²/n) × √(p̂(1−p̂)/n + z²/(4n²))
 *
 * Critical values:
 *   z: 90% → 1.6449, 95% → 1.96, 99% → 2.5758 (fixed constants).
 *   t: exact standard t-table values for df 1–30 plus 40/60/120;
 *      for other df the Wilson–Hilferty normal-power expansion
 *      (Abramowitz–Stegun 26.7.5, a Cornish–Fisher form) is used:
 *      t ≈ z + (z³+z)/4ν + (5z⁵+16z³+3z)/96ν² + (3z⁷+19z⁵+17z³−15z)/384ν³
 *      (|error| ≲ 0.05% for ν ≥ 31; documented in the FAQ).
 */

const LABEL = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

/** Two-sided confidence levels → z quantiles (per spec constants). */
const Z_QUANTILES = [1.6449, 1.96, 2.5758] as const; // index 0/1/2 → 90/95/99%
const Z_BY_CONF = { '90': 1.6449, '95': 1.96, '99': 2.5758 } as const;
type Conf = keyof typeof Z_BY_CONF;
const CONF_ORDER: Conf[] = ['90', '95', '99'];

/**
 * Exact Student-t quantiles for two-sided 90 / 95 / 99% CIs (standard t-table),
 * indexed by degrees of freedom: rows 1–30, 40, 60, 120.
 */
const T_TABLE: Record<number, [number, number, number]> = {
  1: [6.314, 12.706, 63.657],
  2: [2.92, 4.303, 9.925],
  3: [2.353, 3.182, 5.841],
  4: [2.132, 2.776, 4.604],
  5: [2.015, 2.571, 4.032],
  6: [1.943, 2.447, 3.707],
  7: [1.895, 2.365, 3.499],
  8: [1.86, 2.306, 3.355],
  9: [1.833, 2.262, 3.25],
  10: [1.812, 2.228, 3.169],
  11: [1.796, 2.201, 3.106],
  12: [1.782, 2.179, 3.055],
  13: [1.771, 2.16, 3.012],
  14: [1.761, 2.145, 2.977],
  15: [1.753, 2.131, 2.947],
  16: [1.746, 2.12, 2.921],
  17: [1.74, 2.11, 2.898],
  18: [1.734, 2.101, 2.878],
  19: [1.729, 2.093, 2.861],
  20: [1.725, 2.086, 2.845],
  21: [1.721, 2.08, 2.831],
  22: [1.717, 2.074, 2.819],
  23: [1.713, 2.069, 2.807],
  24: [1.711, 2.064, 2.797],
  25: [1.708, 2.06, 2.787],
  26: [1.706, 2.056, 2.779],
  27: [1.703, 2.052, 2.771],
  28: [1.701, 2.048, 2.763],
  29: [1.699, 2.045, 2.756],
  30: [1.697, 2.042, 2.75],
  40: [1.684, 2.021, 2.704],
  60: [1.671, 2.0, 2.66],
  120: [1.658, 1.98, 2.617],
};

/** t quantile for df ≥ 1 at the given confidence index (0 = 90%, 1 = 95%, 2 = 99%). */
function tQuantile(df: number, confIdx: number): number {
  const exact = T_TABLE[df];
  if (exact) return exact[confIdx];
  // Wilson–Hilferty normal-power expansion (A-S 26.7.5) for untabulated df.
  const z = Z_QUANTILES[confIdx];
  const z2 = z * z;
  const z3 = z2 * z;
  const z5 = z3 * z2;
  const z7 = z5 * z2;
  return (
    z +
    (z3 + z) / (4 * df) +
    (5 * z5 + 16 * z3 + 3 * z) / (96 * df * df) +
    (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * df * df * df)
  );
}

/** Parse a decimal input; blank or malformed → NaN. */
function parseNum(s: string): number {
  if (s.trim() === '') return NaN;
  return Number(s);
}

function parseInteger(s: string): number {
  const t = s.trim();
  if (!/^-?\d+$/.test(t)) return NaN;
  return parseInt(t, 10);
}

function fmtNum(n: number, dp = 4): string {
  if (isNaN(n) || !isFinite(n)) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: dp }).format(n);
}

/** CI figure formatting: 4 decimals under 10, else 2. */
function fmtCI(n: number): string {
  return fmtNum(n, Math.abs(n) < 10 ? 4 : 2);
}

type Result =
  | {
      ok: true;
      lo: number;
      hi: number;
      center: number;
      margin: number;
      crit: number;
      critLabel: string;
      se: number;
      isProportion: boolean;
      note: string;
    }
  | { ok: false; reason: string };

export default function ConfidenceIntervalClient({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [mode, setMode] = useState<'mean' | 'proportion'>('mean');
  const [conf, setConf] = useState<Conf>('95');
  const [dist, setDist] = useState<'z' | 't'>('z');
  const [method, setMethod] = useState<'wald' | 'wilson'>('wald');

  const [xBarStr, setXBarStr] = useState('50');
  const [sdStr, setSdStr] = useState('8');
  const [nMeanStr, setNMeanStr] = useState('64');
  const [pStr, setPStr] = useState('0.6');
  const [nPropStr, setNPropStr] = useState('400');

  const result = useMemo<Result>(() => {
    const confIdx = CONF_ORDER.indexOf(conf);
    const z = Z_BY_CONF[conf];
    if (mode === 'mean') {
      const xBar = parseNum(xBarStr);
      const sd = parseNum(sdStr);
      const n = parseInteger(nMeanStr);
      if (Number.isNaN(xBar) || Number.isNaN(sd)) return { ok: false, reason: 'Sample mean and std dev must be valid numbers.' };
      if (Number.isNaN(n) || n < 1) return { ok: false, reason: 'Sample size n must be a whole number of at least 1.' };
      if (sd < 0) return { ok: false, reason: 'Std dev cannot be negative.' };
      let crit = z;
      let critLabel = `z = ${z.toFixed(4)} (${conf}%)`;
      if (dist === 't') {
        const df = n - 1;
        if (df < 1) return { ok: false, reason: 'The t distribution needs at least 2 observations (df = n − 1).' };
        crit = tQuantile(df, confIdx);
        critLabel = `t = ${fmtNum(crit, 4)} (df = ${df}, ${conf}%)`;
      }
      const se = sd / Math.sqrt(n);
      const margin = crit * se;
      return {
        ok: true,
        lo: xBar - margin,
        hi: xBar + margin,
        center: xBar,
        margin,
        crit,
        critLabel,
        se,
        isProportion: false,
        note: `CI = x̄ ± ${fmtNum(crit, 4)} × ${fmtNum(sd, 2)}/√${n} = ${fmtNum(xBar, 2)} ± ${fmtCI(margin)}`,
      };
    }
    // Proportion mode — z-based.
    const p = parseNum(pStr);
    const n = parseInteger(nPropStr);
    if (Number.isNaN(p)) return { ok: false, reason: 'Proportion p̂ must be a valid number between 0 and 1.' };
    if (p < 0 || p > 1) return { ok: false, reason: 'Proportion p̂ must be between 0 and 1.' };
    if (Number.isNaN(n) || n < 1) return { ok: false, reason: 'Sample size n must be a whole number of at least 1.' };
    if (method === 'wald') {
      const se = Math.sqrt((p * (1 - p)) / n);
      const margin = z * se;
      return {
        ok: true,
        lo: p - margin,
        hi: p + margin,
        center: p,
        margin,
        crit: z,
        critLabel: `z = ${z.toFixed(4)} (${conf}%)`,
        se,
        isProportion: true,
        note: `Wald: CI = p̂ ± z√(p̂(1−p̂)/n) = ${fmtNum(p, 4)} ± ${fmtNum(margin, 4)} — switch to Wilson for small n or p̂ near 0/1.`,
      };
    }
    // Wilson score interval.
    const z2 = z * z;
    const denom = 1 + z2 / n;
    const center = (p + z2 / (2 * n)) / denom;
    const half = (z / denom) * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n));
    return {
      ok: true,
      lo: center - half,
      hi: center + half,
      center,
      margin: half,
      crit: z,
      critLabel: `z = ${z.toFixed(4)} (${conf}%)`,
      se: Math.sqrt((p * (1 - p)) / n),
      isProportion: true,
      note: `Wilson score: always inside [0, 1] with better small-sample coverage than Wald.`,
    };
  }, [mode, conf, dist, method, xBarStr, sdStr, nMeanStr, pStr, nPropStr]);

  const fmtFig = (v: number) => (result.ok && result.isProportion ? `${(v * 100).toFixed(2)}%` : fmtCI(v));

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Confidence Interval Calculator"
      seoTitle="Confidence Interval Calculator"
      seoDescription="Compute a confidence interval for a mean or proportion with z or t critical values, margin of error, standard error, and an optional Wilson score interval. 100% in-browser."
      icon={SlidersHorizontal}
      statusNote="100% on-device"
      tagline="Estimate ± margin of error, from sample statistics to a range you can defend."
      features={[
        { icon: SlidersHorizontal, title: 'Mean & Proportion Modes', desc: 'One form for x̄ ± z·σ/√n on measured data, another for p̂ ± z√(p̂(1−p̂)/n) on counts — defaults 50 ± 1.96·8/√64 and 60% of 400 show a result immediately.' },
        { icon: Sigma, title: 'z or t Critical Values', desc: 'Switch between fixed z quantiles (1.6449 / 1.96 / 2.5758) and Student-t with df = n − 1 — exact t-table values through df 30, Wilson–Hilferty expansion beyond.' },
        { icon: Scale, title: 'Wilson Score Option', desc: 'For proportions near 0 or 1, or tiny samples, the Wilson score interval stays inside [0, 1] where the Wald interval can overshoot.' },
        { icon: BarChart3, title: 'Interval Visualized', desc: 'Lower bound, estimate, and upper bound render as live comparison bars so you can see the margin of error breathing as inputs change.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: SlidersHorizontal, title: '1. Pick the Mode', desc: 'Choose Mean (sample mean, std dev, n) or Proportion (p̂ and n), then set the confidence level: 90%, 95%, or 99%.' },
        { icon: Sigma, title: '2. Choose z or t', desc: 'Mean mode offers a z/t toggle — use t when σ comes from the sample itself; proportion mode offers Wald vs Wilson.' },
        { icon: Scale, title: '3. Read the Range', desc: 'The interval, margin of error, critical value, and standard error update live — e.g. 50 ± 1.96·8/√64 gives 48.04 to 51.96.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ci-mode" className={LABEL}>Mode</label>
                  <Select value={mode} onValueChange={(v) => setMode(v as 'mean' | 'proportion')}>
                    <SelectTrigger id="ci-mode" className="h-11 w-full text-sm" aria-label="Interval mode">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mean">Mean</SelectItem>
                      <SelectItem value="proportion">Proportion</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label htmlFor="ci-conf" className={LABEL}>Confidence</label>
                  <Select value={conf} onValueChange={(v) => setConf(v as Conf)}>
                    <SelectTrigger id="ci-conf" className="h-11 w-full text-sm" aria-label="Confidence level">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="90">90%</SelectItem>
                      <SelectItem value="95">95%</SelectItem>
                      <SelectItem value="99">99%</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {mode === 'mean' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="ci-xbar" className={LABEL}>Sample Mean x̄</label>
                      <NumberInput id="ci-xbar" type="number" inputMode="decimal" step="0.01" value={xBarStr} onChange={(e) => setXBarStr(e.target.value)} className="h-11 text-sm" placeholder="50" />
                    </div>
                    <div>
                      <label htmlFor="ci-sd" className={LABEL}>Std Dev σ or s</label>
                      <NumberInput id="ci-sd" type="number" inputMode="decimal" step="0.01" min={0} value={sdStr} onChange={(e) => setSdStr(e.target.value)} className="h-11 text-sm" placeholder="8" />
                    </div>
                    <div>
                      <label htmlFor="ci-nmean" className={LABEL}>Sample Size n</label>
                      <NumberInput id="ci-nmean" type="number" inputMode="numeric" min={1} step={1} value={nMeanStr} onChange={(e) => setNMeanStr(e.target.value)} className="h-11 text-sm" placeholder="64" />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="ci-dist" className={LABEL}>Critical Value</label>
                    <Select value={dist} onValueChange={(v) => setDist(v as 'z' | 't')}>
                      <SelectTrigger id="ci-dist" className="h-11 w-full text-sm" aria-label="Distribution">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="z">z (σ known)</SelectItem>
                        <SelectItem value="t">t (s from sample, df = n − 1)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="ci-p" className={LABEL}>Proportion p̂ (0–1)</label>
                      <NumberInput id="ci-p" type="number" inputMode="decimal" step="0.01" min={0} max={1} value={pStr} onChange={(e) => setPStr(e.target.value)} className="h-11 text-sm" placeholder="0.6" />
                    </div>
                    <div>
                      <label htmlFor="ci-nprop" className={LABEL}>Sample Size n</label>
                      <NumberInput id="ci-nprop" type="number" inputMode="numeric" min={1} step={1} value={nPropStr} onChange={(e) => setNPropStr(e.target.value)} className="h-11 text-sm" placeholder="400" />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="ci-method" className={LABEL}>Interval Method</label>
                    <Select value={method} onValueChange={(v) => setMethod(v as 'wald' | 'wilson')}>
                      <SelectTrigger id="ci-method" className="h-11 w-full text-sm" aria-label="Interval method">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="wald">Wald (normal approximation)</SelectItem>
                        <SelectItem value="wilson">Wilson score (better for small n)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}

              {!result.ok && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">{result.reason}</p>
                </div>
              )}

              {result.ok && (
                <>
                  {/* Primary interval display */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{conf}% Confidence Interval</div>
                    <div className="mt-1 font-mono text-2xl font-bold text-signal tabular-nums sm:text-3xl">
                      {fmtFig(result.lo)} <span className="text-muted-foreground/50">–</span> {fmtFig(result.hi)}
                    </div>
                    <div className="mt-1.5 text-[11px] text-muted-foreground">
                      estimate {fmtFig(result.center)} ± margin {fmtFig(result.margin)}
                    </div>
                  </div>

                  {/* Margin / crit / SE cards */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Margin of Error</div>
                      <div className="mt-0.5 text-[15px] font-bold text-foreground tabular-nums sm:text-lg">±{fmtFig(result.margin)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Critical Value</div>
                      <div className="mt-0.5 break-all text-[13px] font-bold text-foreground tabular-nums sm:text-[15px]">{result.critLabel}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Standard Error</div>
                      <div className="mt-0.5 text-[15px] font-bold text-foreground tabular-nums sm:text-lg">{result.isProportion ? fmtNum(result.se, 5) : fmtCI(result.se)}</div>
                    </div>
                  </div>

                  {/* Working note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    <span className="font-bold text-foreground">{result.note}</span>
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live interval bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {result.ok ? (
                <CompareBars
                  ariaLabel={`Interval bounds: lower ${fmtFig(result.lo)}, estimate ${fmtFig(result.center)}, upper ${fmtFig(result.hi)}`}
                  rows={[
                    { label: 'Lower', value: result.lo, formatted: fmtFig(result.lo), color: CHART_MUTED },
                    { label: result.isProportion ? 'p̂' : 'Estimate', value: result.center, formatted: fmtFig(result.center), color: CHART_SIGNAL },
                    { label: 'Upper', value: result.hi, formatted: fmtFig(result.hi), color: CHART_PRIMARY },
                  ]}
                />
              ) : (
                <p className="text-center text-[11px] leading-relaxed text-muted-foreground/70">Fix the highlighted input to plot the interval bounds.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the bars span the lower bound, the point estimate, and the upper bound of the interval.
            </p>
          </div>
        </div>
      }
    />
  );
}
