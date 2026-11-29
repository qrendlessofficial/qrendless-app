'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { DonutChart, ChartLabel, CHART_PRIMARY, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Gauge, Sigma, Scale, BarChart3 } from '@/components/shared/sprite-icons';

/**
 * Z-score Calculator — pure JS, no libraries.
 *
 * z = (x − μ) / σ          (guarded: σ must be > 0)
 * Φ(z) = ½(1 + erf(z/√2))
 *
 * erf is the Abramowitz–Stegun 7.1.26 rational approximation:
 *   erf(x) ≈ 1 − (a1·t + a2·t² + a3·t³ + a4·t⁴ + a5·t⁵)·e^(−x²),
 *   t = 1/(1 + 0.3275911·|x|),
 *   a1 = 0.254829592, a2 = −0.284496736, a3 = 1.421413741,
 *   a4 = −1.453152027, a5 = 1.061405429.   Max abs error < 1.5e-7.
 *
 * P(X < x) = Φ(z);  P(X > x) = 1 − Φ(z);  P(−z < X < z) = 2Φ(|z|) − 1.
 */

const LABEL = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

/** Abramowitz–Stegun 7.1.26 error function (|ε| ≤ 1.5 × 10⁻⁷ for all real x). */
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  // Horner form of a1·t + a2·t² + a3·t³ + a4·t⁴ + a5·t⁵
  const poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  return sign * (1 - poly * Math.exp(-ax * ax));
}

/** Standard normal CDF via Φ(z) = ½(1 + erf(z/√2)). */
function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

/** Parse a decimal input; blank or malformed → NaN. */
function parseNum(s: string): number {
  if (s.trim() === '') return NaN;
  return Number(s);
}

function fmtPct(p: number, dp = 2): string {
  if (isNaN(p) || !isFinite(p)) return '—';
  return `${(p * 100).toFixed(dp)}%`;
}

function fmtNum(n: number, dp = 4): string {
  if (isNaN(n) || !isFinite(n)) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: dp }).format(n);
}

type Result =
  | { ok: true; x: number; mu: number; sd: number; z: number; below: number; above: number; within: number }
  | { ok: false; reason: string };

export default function ZScoreClient({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [xStr, setXStr] = useState('85');
  const [muStr, setMuStr] = useState('75');
  const [sdStr, setSdStr] = useState('10');

  const result = useMemo<Result>(() => {
    const x = parseNum(xStr);
    const mu = parseNum(muStr);
    const sd = parseNum(sdStr);
    if (Number.isNaN(x) || Number.isNaN(mu) || Number.isNaN(sd)) {
      return { ok: false, reason: 'All three fields need valid numbers.' };
    }
    if (sd <= 0) {
      return { ok: false, reason: 'Standard deviation σ must be greater than 0 — it sets the width of the distribution.' };
    }
    const z = (x - mu) / sd;
    const below = normalCdf(z);
    const above = 1 - below;
    const within = 2 * normalCdf(Math.abs(z)) - 1;
    return { ok: true, x, mu, sd, z, below, above, within };
  }, [xStr, muStr, sdStr]);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Z-score Calculator"
      seoTitle="Z-score Calculator"
      seoDescription="Turn a raw score into a z-score and read the exact normal probabilities below, above, and around it — computed on your device with the Abramowitz-Stegun approximation."
      icon={Gauge}
      statusNote="100% on-device"
      tagline="How many standard deviations is your score from the mean — and what does that mean in probability?"
      features={[
        { icon: Gauge, title: 'Instant Standard Score', desc: 'z = (x − μ)/σ updates on every keystroke — 85 on a μ 75 / σ 10 test gives z = 1.00, one full deviation above average.' },
        { icon: Sigma, title: 'Table-Grade Probabilities', desc: 'Φ(z) comes from the Abramowitz–Stegun 7.1.26 erf approximation (error under 1.5 × 10⁻⁷), matching printed normal tables to 4+ decimals.' },
        { icon: Scale, title: 'Below, Above, Within', desc: 'Read P(X < x), P(X > x), and the P(−z < X < z) middle band at once — e.g. z = 1 gives 84.13% below, 15.87% above, 68.27% within.' },
        { icon: BarChart3, title: 'Live Probability Donut', desc: 'A donut splits the distribution into the share below your score and the share above it, resizing as you type.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Sigma, title: '1. Enter x, Mean, and σ', desc: 'Type the raw score (default 85), the distribution mean μ (75), and the standard deviation σ (10). σ must be positive.' },
        { icon: Gauge, title: '2. Read Your z', desc: 'The z-score appears instantly — positive means above the mean, negative below, zero exactly on it.' },
        { icon: Scale, title: '3. Use the Probabilities', desc: 'The percentile below, the tail above, and the middle band tell you how typical or extreme the score is.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="z-x" className={LABEL}>Raw Score x</label>
                  <NumberInput
                    id="z-x" type="number" inputMode="decimal" step="0.01"
                    value={xStr}
                    onChange={(e) => setXStr(e.target.value)}
                    className="h-11 text-sm"
                    placeholder="85"
                  />
                </div>
                <div>
                  <label htmlFor="z-mu" className={LABEL}>Mean μ</label>
                  <NumberInput
                    id="z-mu" type="number" inputMode="decimal" step="0.01"
                    value={muStr}
                    onChange={(e) => setMuStr(e.target.value)}
                    className="h-11 text-sm"
                    placeholder="75"
                  />
                </div>
                <div>
                  <label htmlFor="z-sd" className={LABEL}>Std Dev σ</label>
                  <NumberInput
                    id="z-sd" type="number" inputMode="decimal" step="0.01" min={0}
                    value={sdStr}
                    onChange={(e) => setSdStr(e.target.value)}
                    className="h-11 text-sm"
                    placeholder="10"
                  />
                </div>
              </div>

              {!result.ok && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">{result.reason}</p>
                </div>
              )}

              {result.ok && (
                <>
                  {/* Primary z display */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Z-score</div>
                    <div className="mt-1 font-mono text-4xl font-bold text-signal tabular-nums">{result.z.toFixed(4)}</div>
                    <div className="mt-1.5 font-mono text-[11px] text-muted-foreground">
                      z = ({result.x} − {result.mu}) ÷ {result.sd} = {fmtNum((result.x - result.mu) / result.sd, 4)} standard deviations {result.z >= 0 ? 'above' : 'below'} the mean
                    </div>
                  </div>

                  {/* Probability stat cards */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">P(X &lt; x)</div>
                      <div className="mt-0.5 text-[15px] font-bold text-foreground tabular-nums sm:text-lg">{fmtPct(result.below)}</div>
                      <div className="text-[9px] text-muted-foreground/70">below the score</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">P(X &gt; x)</div>
                      <div className="mt-0.5 text-[15px] font-bold text-foreground tabular-nums sm:text-lg">{fmtPct(result.above)}</div>
                      <div className="text-[9px] text-muted-foreground/70">above the score</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">P(−z &lt; X &lt; z)</div>
                      <div className="mt-0.5 text-[15px] font-bold text-foreground tabular-nums sm:text-lg">{fmtPct(result.within)}</div>
                      <div className="text-[9px] text-muted-foreground/70">middle band</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    A score of <span className="font-bold text-foreground">{result.x}</span> sits{' '}
                    <span className="font-bold text-signal">{Math.abs(result.z).toFixed(2)}σ</span>{' '}
                    {result.z >= 0 ? 'above' : 'below'} the mean of {result.mu} — about{' '}
                    <span className="font-bold text-foreground">{fmtPct(result.below)}</span> of the distribution scores lower, and it lands inside the central{' '}
                    <span className="font-bold text-foreground">{fmtPct(result.within)}</span> band.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live donut */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {result.ok ? (
                <DonutChart
                  ariaLabel={`Donut chart: ${fmtPct(result.below)} of a normal distribution lies below x and ${fmtPct(result.above)} lies above`}
                  segments={[
                    { label: 'Below x', value: result.below, formatted: fmtPct(result.below), color: CHART_PRIMARY },
                    { label: 'Above x', value: result.above, formatted: fmtPct(result.above), color: CHART_SIGNAL },
                  ]}
                  centerLabel="P(X < x)"
                  centerValue={fmtPct(result.below, 1)}
                />
              ) : (
                <p className="text-center text-[11px] leading-relaxed text-muted-foreground/70">Enter a valid score, mean, and positive σ to split the distribution.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the ring splits the whole normal distribution between the part below your score and the tail above it.
            </p>
          </div>
        </div>
      }
    />
  );
}
