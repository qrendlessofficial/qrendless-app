'use client';

import { useState, useMemo, useCallback } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  BarChart3, Sigma, Shield, Copy, Check, Trash2, TrendingUp, Activity,
  Hash, Calculator,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { ChartLabel, ColumnChart, CHART_SIGNAL } from '@/components/shared/ToolCharts';

/**
 * Statistics Calculator — 100% browser-based, pure JS Math.
 * Input: textarea with numbers separated by comma / space / newline.
 * Output: count (n), sum, mean, median, mode (multimodal-aware), min, max, range,
 *         variance (population + sample), standard deviation (population + sample),
 *         sum of squares. Numbers are sorted and displayed.
 */

function parseNumbers(s: string): number[] {
  if (!s.trim()) return [];
  // split on any combination of whitespace, comma, semicolon
  const tokens = s.split(/[\s,;]+/).map((t) => t.trim()).filter((t) => t.length > 0);
  const nums: number[] = [];
  for (const t of tokens) {
    const n = Number(t);
    if (isFinite(n)) nums.push(n);
  }
  return nums;
}

interface Stats {
  n: number;
  sum: number;
  mean: number;
  median: number;
  modes: number[]; // empty if no mode (all values unique)
  isMultimodal: boolean;
  min: number;
  max: number;
  range: number;
  popVariance: number;
  sampVariance: number | null; // null when n < 2
  popStdDev: number;
  sampStdDev: number | null;
  sumOfSquares: number;
  sorted: number[];
}

function computeStats(nums: number[]): Stats | null {
  const n = nums.length;
  if (n === 0) return null;
  const sorted = [...nums].sort((a, b) => a - b);
  const sum = nums.reduce((a, b) => a + b, 0);
  const mean = sum / n;

  const median = n % 2 === 1
    ? sorted[(n - 1) / 2]
    : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;

  // Mode: count occurrences, find max count, collect all keys with that count
  const counts = new Map<number, number>();
  for (const x of nums) counts.set(x, (counts.get(x) ?? 0) + 1);
  let maxCount = 0;
  for (const c of counts.values()) if (c > maxCount) maxCount = c;
  const modes: number[] = [];
  if (maxCount > 1) {
    for (const [k, c] of counts) if (c === maxCount) modes.push(k);
    modes.sort((a, b) => a - b);
  }
  const isMultimodal = modes.length > 1;

  const min = sorted[0];
  const max = sorted[n - 1];
  const range = max - min;

  const sumOfSquares = nums.reduce((a, b) => a + b * b, 0);
  const sumSqDev = nums.reduce((a, b) => a + (b - mean) ** 2, 0);
  const popVariance = sumSqDev / n;
  const sampVariance = n > 1 ? sumSqDev / (n - 1) : null;
  const popStdDev = Math.sqrt(popVariance);
  const sampStdDev = sampVariance !== null ? Math.sqrt(sampVariance) : null;

  return {
    n, sum, mean, median, modes, isMultimodal,
    min, max, range, popVariance, sampVariance,
    popStdDev, sampStdDev, sumOfSquares, sorted,
  };
}

function fmt(n: number | null | undefined, dp = 6): string {
  if (n === null || n === undefined) return '—';
  if (!isFinite(n)) return '—';
  if (Number.isInteger(n) && Math.abs(n) < 1e15) return n.toString();
  const abs = Math.abs(n);
  if (abs !== 0 && (abs < 1e-4 || abs >= 1e15)) return n.toExponential(6);
  const s = n.toFixed(dp);
  return s.replace(/\.?0+$/, ''); // strip trailing zeros & dangling dot
}

const HOW_IT_WORKS = [
  { icon: Hash, title: '1. Enter Your Data', desc: 'Type or paste a list of numbers — separated by commas, spaces, or new lines.' },
  { icon: Calculator, title: '2. Auto-Compute', desc: 'The calculator instantly computes mean, median, mode, range, variance, std dev.' },
  { icon: BarChart3, title: '3. See All Stats', desc: 'View all descriptive statistics — count, sum, mean, median, mode, variance and standard deviation — in one place.' },
];

export default function StatisticsCalculatorClient() {
  const [raw, setRaw] = useState('4, 8, 15, 16, 23, 42');
  const [copied, setCopied] = useState(false);

  const nums = useMemo(() => parseNumbers(raw), [raw]);
  const stats = useMemo(() => computeStats(nums), [nums]);

  // Presentation-only: bin the dataset into 6 equal-width buckets between min
  // and max for the live histogram (labels are the bin centers).
  const histogramRows = (() => {
    if (!stats || stats.n < 2) return [];
    const binCount = 6;
    const lo = stats.min;
    const hi = stats.max;
    if (hi === lo) return [];
    const width = (hi - lo) / binCount;
    const counts = new Array<number>(binCount).fill(0);
    for (const v of stats.sorted) {
      let idx = Math.floor((v - lo) / width);
      if (idx >= binCount) idx = binCount - 1; // include the max in the last bin
      if (idx < 0) idx = 0;
      counts[idx]++;
    }
    return counts.map((cnt, i) => ({
      label: fmt(lo + (i + 0.5) * width, 2),
      value: cnt,
      formatted: `${cnt}`,
      color: CHART_SIGNAL,
    }));
  })();

  const handleCopy = useCallback(async () => {
    if (!stats) return;
    const text = `n=${stats.n}, mean=${fmt(stats.mean)}, median=${fmt(stats.median)}, std=${fmt(stats.popStdDev)}`;
    const ok = await safeCopyToClipboard(text);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [stats]);

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
      demoImage={
        <ToolDemoImage
          src="/images/calculator-tools/statistics-calculator.webp"
          alt="Free online statistics calculator computing mean, median, mode, range, variance, and standard deviation"
        />
      }
      title="Statistics Calculator"
      seoTitle="Statistics Calculator"
      seoDescription="Calculate descriptive statistics online: count, sum, mean, median, mode, min, max, range, variance, standard deviation (population + sample), and sum of squares. Multi-modal aware."
      icon={Calculator}
      statusNote="100% on-device"
      tagline="Mean, median, mode, range, variance and standard deviation."
      inlineNav={<ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/statistics-calculator/" family="Calculators" />}
      features={[
        { icon: BarChart3, title: 'Descriptive Stats', desc: 'Count (n), sum, mean, median, mode, min, max, range, variance, standard deviation, and sum of squares — all computed from your list in one shot.' },
        { icon: Activity, title: 'Multimodal Mode', desc: 'Mode shows every value that ties for highest frequency. If your dataset has two modes (bimodal) or more, all of them are listed. If every value is unique, "no mode" is shown.' },
        { icon: Sigma, title: 'Pop. & Sample Variance', desc: 'Both population (÷n) and sample (÷n−1) variance and standard deviation are shown, so the tool works for both complete-population and inferential-sample use cases.' },
        { icon: Shield, title: '100% Private', desc: 'Your numbers stay in your browser. No data is uploaded to a server, no signup required, and there is no daily limit.' },
      ]}
      faqs={[
        { q: 'How do I enter numbers?', a: 'Separate numbers with any combination of commas, spaces, semicolons, or newlines. For example: "4, 8, 15, 16, 23, 42" or one per line. The calculator parses each token individually.' },
        { q: 'What is the difference between population and sample variance?', a: 'Population variance divides the sum of squared deviations by n (the full count). Sample variance divides by n−1 (Bessel\'s correction) to give an unbiased estimate from a sample. The calculator shows both.' },
        { q: 'How is the median calculated for an even count?', a: 'For an odd number of values, the median is the middle value after sorting. For an even count, the median is the average of the two middle values — e.g. for [1,2,3,4] the median is (2+3)/2 = 2.5.' },
        { q: 'What happens when there are multiple modes?', a: 'If two or more values share the highest frequency, all of them are shown as modes. The dataset is then "multimodal". If every value appears exactly once (all unique), there is no mode and the calculator shows "No mode (all values unique)".' },
        { q: 'What is "sum of squares"?', a: 'Sum of squares is the sum of the squares of each value (Σx²). It is distinct from the sum of squared deviations (Σ(x−mean)²), which is used to compute variance. Both are intermediate quantities that other statistics build on.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — input + live stats */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Numbers</label>
                  <button
                    type="button"
                    onClick={() => setRaw('')}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground hover:text-foreground"
                    aria-label="Clear input"
                  >
                    <Trash2 className="h-3 w-3" /> Clear
                  </button>
                </div>
                <Textarea
                  value={raw}
                  onChange={(e) => setRaw(e.target.value)}
                  placeholder="Enter numbers separated by commas, spaces, or newlines — e.g. 4, 8, 15, 16, 23, 42"
                  className="min-h-[100px] font-mono text-sm"
                  aria-label="Numbers input"
                />
                <p className="text-[10px] text-muted-foreground/70 mt-1">
                  {nums.length} valid number{nums.length === 1 ? '' : 's'} parsed.
                </p>
              </div>

              {/* Results */}
              <div className="border-t border-border pt-4 space-y-4">
                {stats ? (
                  <>
                    {/* Headline (mean) */}
                    <div className="flex items-stretch gap-2">
                      <div className="flex-1 min-w-0 rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                          <TrendingUp className="h-3 w-3" /> Mean (Average)
                        </div>
                        <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums break-all">{fmt(stats.mean)}</div>
                      </div>
                      <Button onClick={handleCopy} variant="default" className="shrink-0 h-auto px-3" aria-label="Copy summary">
                        {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>

                    {/* Stats grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <Stat label="Count (n)" value={String(stats.n)} />
                      <Stat label="Sum (Σx)" value={fmt(stats.sum)} />
                      <Stat label="Mean (x̄)" value={fmt(stats.mean)} />
                      <Stat label="Median" value={fmt(stats.median)} />
                      <Stat label="Min" value={fmt(stats.min)} />
                      <Stat label="Max" value={fmt(stats.max)} />
                      <Stat label="Range" value={fmt(stats.range)} />
                      <Stat label="Sum of Squares (Σx²)" value={fmt(stats.sumOfSquares)} />
                      <Stat label="Mode" value={stats.modes.length === 0 ? 'No mode' : stats.modes.map((m) => fmt(m)).join(', ')} small />
                    </div>

                    {/* Variance + Std Dev */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2.5">
                        <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider">Population</div>
                        <div className="space-y-1">
                          <Row label="Variance (σ²)" value={fmt(stats.popVariance)} />
                          <Row label="Std Dev (σ)" value={fmt(stats.popStdDev)} />
                        </div>
                      </div>
                      <div className="rounded-lg border border-border/40 bg-muted/20 px-3 py-2.5">
                        <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider">Sample</div>
                        <div className="space-y-1">
                          <Row label="Variance (s²)" value={stats.sampVariance === null ? 'N/A (n<2)' : fmt(stats.sampVariance)} />
                          <Row label="Std Dev (s)" value={stats.sampStdDev === null ? 'N/A (n<2)' : fmt(stats.sampStdDev)} />
                        </div>
                      </div>
                    </div>

                    {/* Sorted list */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Sorted (ascending)</label>
                        <span className="text-[10px] text-muted-foreground/70">{stats.sorted.length} value{stats.sorted.length === 1 ? '' : 's'}</span>
                      </div>
                      <div className="max-h-40 overflow-y-auto pr-1 rounded-lg border border-border/40 bg-muted/10 px-3 py-2.5">
                        <div className="font-mono text-xs text-foreground break-words leading-relaxed">
                          {stats.sorted.map((v) => fmt(v)).join(', ')}
                        </div>
                      </div>
                    </div>

                    {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}

                    {/* Note */}
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      <span className="font-bold text-foreground">{stats.n}</span> numbers parsed — mean{' '}
                      <span className="font-bold text-signal">{fmt(stats.mean)}</span>, median{' '}
                      <span className="font-bold text-foreground">{fmt(stats.median)}</span>, population σ{' '}
                      <span className="font-bold text-foreground">{fmt(stats.popStdDev)}</span>. The histogram on the right groups them into 6 equal-width bins.
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">Enter at least one valid number to see statistics.</p>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT — live histogram */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
            {histogramRows.length > 0 ? (
              <ColumnChart
                rows={histogramRows}
                ariaLabel="Live histogram of the entered dataset, grouped into equal-width bins"
              />
            ) : (
              <div className="rounded-lg border border-dashed border-border/60 px-4 py-8 text-center text-xs text-muted-foreground">
                Enter at least 2 different numbers to see the live histogram.
              </div>
            )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — each column counts the values falling in one equal-width bin between the min and the max (labels are bin centers).
            </p>
          </div>
        </div>
      }
    howItWorks={HOW_IT_WORKS}
          />
  );
}

function Stat({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="rounded-lg border border-border/40 bg-muted/20 px-2.5 py-2">
      <div className="text-[9px] text-muted-foreground uppercase tracking-wider">{label}</div>
      <div className={`font-mono font-bold text-foreground break-words ${small ? 'text-[11px]' : 'text-base'}`}>{value}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-[10px] text-muted-foreground">{label}</span>
      <span className="font-mono text-sm font-semibold text-foreground">{value}</span>
    </div>
  );
}
