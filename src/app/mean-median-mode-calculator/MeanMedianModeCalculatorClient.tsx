'use client';

import { useMemo, useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { ChartLabel, CompareBars, CHART_PRIMARY, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { BarChart3, Sigma, Scale, ListOrdered } from '@/components/shared/sprite-icons';

/**
 * Mean, Median, Mode, Range Calculator — pure JS on any pasted number list.
 *
 *   mean   = Σx / n                     median = middle of sorted list
 *            (even n → average of the middle pair)
 *   mode   = most frequent value(s); multimodal if tied; "no mode" when all
 *            frequencies are 1
 *   range  = max − min                  IQR = Q3 − Q1
 *   Q1/Q3  = median of the lower/upper half (exclusive method: the overall
 *            median is excluded from both halves when n is odd)
 *
 * Guards: blank input, > 5,000 values, and non-numeric tokens → flagged;
 * non-finite sums collapse to "—" rather than wrong numbers.
 */

const MAX_VALUES = 5000;
const CHIP_CAP = 40;
const CHART_CAP = 20;

function fmt(n: number, dp = 6): string {
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (Number.isInteger(n) && abs < 1e15) return n.toLocaleString('en-US');
  if (abs !== 0 && (abs < 1e-6 || abs >= 1e15)) return n.toExponential(4);
  return n.toFixed(dp).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

function medianOf(arr: number[]): number {
  if (arr.length === 0) return NaN;
  const mid = Math.floor(arr.length / 2);
  return arr.length % 2 === 1 ? arr[mid] : (arr[mid - 1] + arr[mid]) / 2;
}

type StatsResult =
  | { ok: false; kind: 'empty' | 'tooMany'; badToken: string | null; count: number }
  | {
      ok: true;
      sorted: number[];
      count: number;
      sum: number;
      mean: number;
      median: number;
      modes: number[];
      maxFreq: number;
      noMode: boolean;
      modeLabel: string;
      min: number;
      max: number;
      range: number;
      q1: number;
      q3: number;
      iqr: number;
      note: string;
    };

interface Props {
  faqs: { q: string; a: string }[];
}

export default function MeanMedianModeCalculatorClient({ faqs }: Props) {
  const [text, setText] = useState('12, 15, 11, 18, 12, 20, 15, 12, 9');

  const stats = useMemo<StatsResult>(() => {
    const tokens = text.trim().split(/[\s,;]+/).filter(Boolean);
    if (tokens.length === 0) return { ok: false, kind: 'empty', badToken: null, count: 0 };
    if (tokens.length > MAX_VALUES) return { ok: false, kind: 'tooMany', badToken: null, count: tokens.length };
    const values: number[] = [];
    let badToken: string | null = null;
    for (const tk of tokens) {
      const v = Number(tk);
      if (!Number.isFinite(v)) {
        badToken = tk;
        break;
      }
      values.push(v);
    }
    if (badToken !== null) return { ok: false, kind: 'empty', badToken, count: values.length };

    const sorted = [...values].sort((a, b) => a - b);
    const n = sorted.length;
    const sum = values.reduce((s, v) => s + v, 0);
    const mean = sum / n;
    const median = medianOf(sorted);

    const freq = new Map<number, number>();
    for (const v of values) freq.set(v, (freq.get(v) ?? 0) + 1);
    let maxFreq = 0;
    for (const c of freq.values()) maxFreq = Math.max(maxFreq, c);
    const modes = [...freq.entries()]
      .filter(([, c]) => c === maxFreq)
      .map(([v]) => v)
      .sort((a, b) => a - b);
    const noMode = maxFreq <= 1;
    const modeLabel = noMode
      ? 'No mode'
      : modes.length === 1
        ? fmt(modes[0])
        : `${modes.slice(0, 3).map((m) => fmt(m)).join(', ')}${modes.length > 3 ? '…' : ''} (multimodal)`;

    const min = sorted[0];
    const max = sorted[n - 1];
    const range = max - min;

    const mid = Math.floor(n / 2);
    const lower = sorted.slice(0, mid);
    const upper = sorted.slice(n % 2 === 0 ? mid : mid + 1);
    const q1 = lower.length > 0 ? medianOf(lower) : sorted[0];
    const q3 = upper.length > 0 ? medianOf(upper) : sorted[n - 1];
    const iqr = q3 - q1;

    const skew =
      !Number.isFinite(mean) || !Number.isFinite(median)
        ? ''
        : Math.abs(mean - median) > 0.1 * Math.max(Math.abs(median), 1)
          ? mean > median
            ? ` The mean (${fmt(mean)}) sits above the median (${fmt(median)}) — the distribution is right-skewed, so the median is the sturdier "typical value" here.`
            : ` The mean (${fmt(mean)}) sits below the median (${fmt(median)}) — the distribution is left-skewed, so the median is the sturdier "typical value" here.`
          : ` The mean and median are close (${fmt(mean)} vs ${fmt(median)}) — the distribution is roughly symmetric.`;

    const note =
      `Q1 and Q3 are the medians of the lower and upper halves (exclusive method — the overall median is excluded when n is odd). ` +
      `IQR = Q3 − Q1 = ${fmt(q3)} − ${fmt(q1)} = ${fmt(iqr)}.${skew}`;

    return { ok: true, sorted, count: n, sum, mean, median, modes, maxFreq, noMode, modeLabel, min, max, range, q1, q3, iqr, note };
  }, [text]);

  const chartRows = stats.ok
    ? stats.sorted.slice(0, CHART_CAP).map((v, i) => ({
        label: `#${i + 1}`,
        value: v,
        formatted: fmt(v),
        color: v === stats.min || v === stats.max ? CHART_SIGNAL : CHART_PRIMARY,
      }))
    : [];

  const inputCls = 'h-11 text-sm';
  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';
  const statCard = 'rounded-lg border border-border/40 bg-muted/30 px-3 py-3';
  const statLabel = 'text-[9px] font-semibold uppercase tracking-wider text-muted-foreground';
  const statValue = 'mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Mean, Median, Mode, Range Calculator"
      seoTitle="Mean, Median, Mode, Range Calculator"
      seoDescription="Mean, median, mode(s), range, min, max, quartiles, and IQR for any pasted list of numbers."
      icon={BarChart3}
      statusNote="100% on-device"
      tagline="Mean, median, mode, range, and quartiles for any pasted list of numbers."
      features={[
        {
          icon: BarChart3,
          title: 'Five-Number Summary',
          desc: 'Min, Q1, median, Q3, max plus range and IQR — the box-plot essentials from one pasted list, using the median-of-halves quartile method.',
        },
        {
          icon: Sigma,
          title: 'Mean With Exact Guards',
          desc: 'Count, sum, and mean update on every keystroke; malformed tokens are flagged by value instead of silently producing NaN.',
        },
        {
          icon: Scale,
          title: 'Multimodal-Aware Mode',
          desc: 'Detects a single mode, several tied modes ("12, 15 (multimodal)"), or honestly reports "no mode" when all values occur once.',
        },
        {
          icon: ListOrdered,
          title: 'Sorted View + Chart',
          desc: 'The sorted data set renders as chips (first 40) and the first 20 values plot as bars with min and max highlighted.',
        },
      ]}
      faqs={faqs}
      howItWorks={[
        {
          icon: ListOrdered,
          title: '1. Paste Your Numbers',
          desc: 'Separate with commas, spaces, semicolons, or line breaks — mixed separators are fine, up to 5,000 values.',
        },
        {
          icon: BarChart3,
          title: '2. Watch the Stats Compute',
          desc: 'Everything updates live: mean, median, mode(s), range, quartiles, and IQR, with non-numeric tokens flagged in red.',
        },
        {
          icon: Scale,
          title: '3. Interpret the Spread',
          desc: 'Compare mean vs median for skew, use the IQR for the middle-50% spread, and scan the sorted chips to see clusters.',
        },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — input + stats */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Data set input */}
              <div>
                <label className={labelCls} htmlFor="stats-data">Data Set (comma, space, or semicolon separated)</label>
                <Input
                  id="stats-data"
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className={inputCls + ' font-mono'}
                  aria-describedby="stats-data-hint"
                />
                <p id="stats-data-hint" className="mt-1 text-[9px] text-muted-foreground/70">
                  mixed separators OK — up to {MAX_VALUES.toLocaleString('en-US')} values
                </p>
              </div>

              {/* Empty / invalid states */}
              {stats && !stats.ok && stats.kind === 'tooMany' && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">
                    {stats.count.toLocaleString('en-US')} values pasted — keep it under {MAX_VALUES.toLocaleString('en-US')}.
                  </p>
                </div>
              )}
              {stats && !stats.ok && stats.badToken !== null && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">
                    Not a number: &quot;{stats.badToken}&quot; — fix or remove it.
                  </p>
                </div>
              )}
              {stats && !stats.ok && stats.badToken === null && stats.kind !== 'tooMany' && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <BarChart3 className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" />
                  <p className="text-sm text-muted-foreground">Paste or type numbers above to see the full statistics summary.</p>
                </div>
              )}

              {/* Stats */}
              {stats && stats.ok && (
                <>
                  {/* Stat grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className={statCard}>
                      <div className={statLabel}>Mean</div>
                      <div className={statValue + ' text-signal'}>{fmt(stats.mean)}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Median</div>
                      <div className={statValue}>{fmt(stats.median)}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Mode{!stats.noMode && stats.modes.length > 1 ? 's' : ''}</div>
                      <div className="mt-0.5 break-all text-sm sm:text-base font-bold text-foreground">{stats.modeLabel}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Min</div>
                      <div className={statValue}>{fmt(stats.min)}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Max</div>
                      <div className={statValue}>{fmt(stats.max)}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Range</div>
                      <div className={statValue}>{fmt(stats.range)}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Count (n)</div>
                      <div className={statValue}>{stats.count.toLocaleString('en-US')}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Sum</div>
                      <div className={statValue}>{fmt(stats.sum)}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Q1 (25%)</div>
                      <div className={statValue}>{fmt(stats.q1)}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Q3 (75%)</div>
                      <div className={statValue}>{fmt(stats.q3)}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>IQR (Q3 − Q1)</div>
                      <div className={statValue + ' text-signal'}>{fmt(stats.iqr)}</div>
                    </div>
                    <div className={statCard}>
                      <div className={statLabel}>Highest Frequency</div>
                      <div className={statValue}>{stats.noMode ? '1× each' : `${stats.maxFreq.toLocaleString('en-US')}×`}</div>
                    </div>
                  </div>

                  {/* Sorted data chips */}
                  <div className="border-t border-border pt-4">
                    <div className="mb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Sorted Data {stats.count > CHIP_CAP ? `(first ${CHIP_CAP} of ${stats.count.toLocaleString('en-US')})` : `(${stats.count})`}
                    </div>
                    <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1">
                      {stats.sorted.slice(0, CHIP_CAP).map((v, i) => (
                        <span
                          key={i}
                          className="rounded-md border border-border/60 bg-muted/40 px-2 py-1 font-mono text-xs font-semibold tabular-nums text-foreground"
                        >
                          {fmt(v)}
                        </span>
                      ))}
                      {stats.count > CHIP_CAP && (
                        <span className="rounded-md border border-dashed border-border/60 px-2 py-1 font-mono text-xs text-muted-foreground">
                          +{(stats.count - CHIP_CAP).toLocaleString('en-US')} more
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {stats.note}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — sorted value bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {stats.ok ? (
                <CompareBars
                  ariaLabel={`First ${Math.min(stats.count, CHART_CAP)} values in ascending order, from ${fmt(stats.min)} to ${fmt(stats.max)}`}
                  rows={chartRows}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                  Enter a valid data set to plot its values in ascending order.
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Bars show the first {CHART_CAP} values in ascending order — minimum and maximum highlighted
              {stats.ok && stats.sorted.some((v) => v < 0) ? '. Negative values show zero-width bars' : ''}.
            </p>
          </div>
        </div>
      }
    />
  );
}
