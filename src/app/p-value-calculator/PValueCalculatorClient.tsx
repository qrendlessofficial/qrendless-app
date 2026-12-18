'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, CHART_INK, CHART_SIGNAL, CHART_MUTED, CHART_TRACK } from '@/components/shared/ToolCharts';
import { FlaskConical, Sigma, LineChart, PercentCircle, SlidersHorizontal, Info } from '@/components/shared/sprite-icons';

/**
 * P-Value Calculator — exact right-tail probabilities for z, t, and chi-square.
 *
 * Math (pure client-side, no deps):
 *   Normal     : Phi(z) via Abramowitz-Stegun 7.1.26 erf approximation (|err| < 1.5e-7).
 *   Student t  : p = I_x(df/2, 1/2) with x = df/(df + t²), where I_x is the
 *                regularized incomplete beta computed with a Lentz modified
 *                continued fraction + Lanczos log-gamma. Exact, not an approximation.
 *   Chi-square : right-tail p = 1 − P(df/2, χ²/2), where P is the regularized
 *                lower incomplete gamma (series when x < a+1, Lentz continued
 *                fraction otherwise — the standard Numerical Recipes split).
 */

type TestKind = 'z' | 't' | 'chi2';
type TailKind = 'two' | 'right' | 'left';

/* ── special functions ─────────────────────────────────────────────────── */

/** Abramowitz-Stegun 7.1.26 erf, double precision, |error| < 1.5e-7. */
function erf(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) *
      Math.exp(-x * x);
  return x >= 0 ? y : -y;
}

/** Standard normal CDF. */
function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

/** Natural log of the gamma function — Lanczos g=7, 9 coefficients. */
function lnGamma(x: number): number {
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);
  const xm = x - 1;
  let a = c[0];
  const t = xm + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (xm + i);
  return 0.5 * Math.log(2 * Math.PI) + (xm + 0.5) * Math.log(t) - t + Math.log(a);
}

/** Lentz modified continued fraction for the incomplete beta (NR 6.4 betacf). */
function betacf(a: number, b: number, x: number): number {
  const MAXIT = 300, EPS = 3e-14, FPMIN = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

/** Regularized lower incomplete beta I_x(a,b). */
function regLowerBeta(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const lbt =
    lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x);
  const bt = Math.exp(lbt);
  if (x < (a + 1) / (a + b + 2)) return (bt * betacf(a, b, x)) / a;
  return 1 - (bt * betacf(b, a, 1 - x)) / b;
}

/** P(T ≥ t)·2 — the two-tailed t p-value, via I_x(df/2, 1/2), x = df/(df+t²). */
function tTwoTailedP(t: number, df: number): number {
  return regLowerBeta(df / 2, 0.5, df / (df + t * t));
}

/** Upper incomplete gamma Q(a,x) — Lentz continued fraction (NR 6.2 gcf). */
function gammaUpperCf(a: number, x: number): number {
  const MAXIT = 300, EPS = 3e-14, FPMIN = 1e-300;
  let b = x + 1 - a;
  let c = 1 / FPMIN;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= MAXIT; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = b + an / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h;
}

/** Lower incomplete gamma P(a,x) — series form (NR 6.1 gser), x < a+1. */
function gammaLowerSeries(a: number, x: number): number {
  let sum = 1 / a;
  let del = sum;
  let ap = a;
  for (let n = 1; n <= 300; n++) {
    ap++;
    del *= x / ap;
    sum += del;
    if (Math.abs(del) < Math.abs(sum) * 3e-14) break;
  }
  return sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
}

/** Regularized lower incomplete gamma P(a,x) — standard series/CF split. */
function gammaLowerP(a: number, x: number): number {
  if (x <= 0) return 0;
  if (x < a + 1) return gammaLowerSeries(a, x);
  return 1 - gammaUpperCf(a, x);
}

/** Chi-square right-tail p-value. */
function chiSquareRightTailP(x2: number, df: number): number {
  return 1 - gammaLowerP(df / 2, x2 / 2);
}

/* ── densities for the chart ───────────────────────────────────────────── */

const SQRT_2PI = Math.sqrt(2 * Math.PI);

function normalPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / SQRT_2PI;
}

function tPdf(x: number, df: number): number {
  const norm =
    Math.exp(lnGamma((df + 1) / 2) - lnGamma(df / 2)) / Math.sqrt(df * Math.PI);
  return norm * Math.pow(1 + (x * x) / df, -(df + 1) / 2);
}

function chi2Pdf(x: number, df: number): number {
  if (x <= 0) return df === 2 ? 0.5 : 0; // df=1 diverges at 0; handled by the y-cap + clip
  const a = df / 2;
  return Math.exp((a - 1) * Math.log(x) - x / 2 - lnGamma(a) - a * Math.LN2);
}

/* ── formatting helpers ────────────────────────────────────────────────── */

/** p-value display: 4–6 significant digits, exponent style when tiny, 1e-16 floor. */
function fmtP(p: number): string {
  if (!Number.isFinite(p)) return '—';
  if (p < 1e-16) return '< 1e-16';
  if (p < 1e-4) return p.toExponential(2); // e.g. 3.10e-5
  return String(parseFloat(p.toPrecision(6)));
}

/** Compact statistic display for chips/cells. */
function fmtStat(v: number): string {
  if (!Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e6 || a < 1e-4)) return v.toExponential(2);
  return String(parseFloat(v.toPrecision(6)));
}

/** Nice axis ticks (1/2/5 × 10^k steps). */
function niceTicks(min: number, max: number): number[] {
  const span = max - min;
  if (!(span > 0) || !Number.isFinite(span)) return [];
  const raw = span / 6.5;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10) * mag;
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-9; v += step) {
    const clean = Math.abs(v) < step * 1e-9 ? 0 : parseFloat(v.toPrecision(10));
    ticks.push(clean);
    if (ticks.length > 14) break;
  }
  return ticks;
}

function tickLabel(v: number, min: number, max: number): string {
  const dec = Math.max(0, Math.min(6, Math.ceil(-Math.log10((max - min) / 6.5))));
  const s = v.toFixed(dec);
  // dec can be 0 (axis span ≥ 6.5), producing integer strings like "20" —
  // only strip trailing zeros when there is a decimal point, or "20" → "2".
  return (s.includes('.') ? s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') : s) || '0';
}

/* ── chart geometry ────────────────────────────────────────────────────── */

const W = 560;
const H = 300;
const PX0 = 16;
const PX1 = 544;
const PTOP = 34;
const PBOT = 254;
const SAMPLES = 280;

interface ChartData {
  curvePath: string;
  shadePaths: string[];
  ticks: { x: number; label: string }[];
  dots: { x: number; y: number }[];
  chip: { x: number; label: string };
  axisLabel: string;
  tailPhrase: string;
}

function xToPx(x: number, xMin: number, xMax: number): number {
  return PX0 + ((x - xMin) / (xMax - xMin)) * (PX1 - PX0);
}

function buildChartData(
  test: TestKind,
  s: number,
  df: number,
  tail: TailKind,
): ChartData {
  const axisLabel = test === 'chi2' ? 'χ²' : test;
  const pdf = (x: number): number =>
    test === 'z' ? normalPdf(x) : test === 't' ? tPdf(x, df) : chi2Pdf(x, df);

  // visible domain
  let xMin: number, xMax: number;
  if (test === 'chi2') {
    const mode = df >= 3 ? df - 2 : 0.5;
    const hi0 = Math.max(6, mode + 4.6 * Math.sqrt(2 * df));
    xMax = s > hi0 * 0.82 ? s * 1.15 + 1 : hi0;
    xMin = 0;
  } else {
    const half = Math.min(60, Math.max(3.8, Math.abs(s) * 1.25 + 0.5));
    xMin = -half;
    xMax = half;
  }

  // y cap (with headroom); chi2 df=1 spike is clipped by the plot clip-path
  const peak =
    test === 'z'
      ? normalPdf(0)
      : test === 't'
        ? tPdf(0, df)
        : df >= 3
          ? chi2Pdf(df - 2, df)
          : df === 2
            ? 0.5
            : 1.9;
  const yMax = peak * 1.14;
  const yToPx = (d: number): number => PBOT - (d / yMax) * (PBOT - PTOP);

  // curve polyline (chi2 starts at a hair above 0 so the df=1 spike renders)
  const xStart = test === 'chi2' ? 1e-6 : xMin;
  const dx = (xMax - xStart) / (SAMPLES - 1);
  let curvePath = '';
  for (let i = 0; i < SAMPLES; i++) {
    const x = xStart + i * dx;
    const px = xToPx(x, xMin, xMax).toFixed(2);
    const py = yToPx(pdf(x)).toFixed(2);
    curvePath += (i === 0 ? 'M' : 'L') + px + ',' + py + ' ';
  }

  // shaded p-value regions
  const regions: [number, number][] =
    test === 'chi2'
      ? [[s, xMax]]
      : tail === 'two'
        ? [[xMin, -Math.abs(s)], [Math.abs(s), xMax]]
        : tail === 'right'
          ? [[s, xMax]]
          : [[xMin, s]];

  const shadePaths = regions
    .filter(([a, b]) => b > a)
    .map(([a, b]) => {
      let d = '';
      const steps = 90;
      for (let i = 0; i <= steps; i++) {
        const x = a + ((b - a) * i) / steps;
        const px = xToPx(x, xMin, xMax).toFixed(2);
        const py = yToPx(pdf(x)).toFixed(2);
        d += (i === 0 ? 'M' : 'L') + px + ',' + py + ' ';
      }
      return d + `L${xToPx(b, xMin, xMax).toFixed(2)},${PBOT} L${xToPx(a, xMin, xMax).toFixed(2)},${PBOT} Z`;
    });

  // x ticks
  const ticks = niceTicks(xMin, xMax).map((t) => ({
    x: Math.min(PX1 - 6, Math.max(PX0 + 6, xToPx(t, xMin, xMax))),
    label: tickLabel(t, xMin, xMax),
  }));

  // statistic markers
  const dotXs =
    test === 'chi2'
      ? [s]
      : tail === 'two'
        ? Math.abs(s) === 0
          ? [0]
          : [-Math.abs(s), Math.abs(s)]
        : [s];
  const dots = dotXs.map((x) => ({
    x: xToPx(x, xMin, xMax),
    y: Math.min(PBOT - 2, Math.max(PTOP + 2, yToPx(pdf(x)))),
  }));

  const chipLabel =
    test === 'chi2'
      ? `χ² = ${fmtStat(s)}`
      : tail === 'two'
        ? Math.abs(s) === 0
          ? `${axisLabel} = 0`
          : `${axisLabel} = ±${fmtStat(Math.abs(s))}`
        : `${axisLabel} = ${fmtStat(s)}`;
  const chipAnchor =
    test === 'chi2' || tail !== 'two'
      ? dots[0]?.x ?? (PX0 + PX1) / 2
      : s >= 0
        ? dots[dots.length - 1]?.x ?? (PX0 + PX1) / 2
        : dots[0]?.x ?? (PX0 + PX1) / 2;
  const chip = { x: Math.min(PX1 - 36, Math.max(PX0 + 36, chipAnchor)), label: chipLabel };

  const absS = fmtStat(Math.abs(s));
  const tailPhrase =
    test === 'chi2'
      ? `area beyond ${fmtStat(s)}`
      : tail === 'two'
        ? `both tails beyond ±${absS}`
        : tail === 'right'
          ? `area beyond ${fmtStat(s)}`
          : `area below ${fmtStat(s)}`;

  return { curvePath, shadePaths, ticks, dots, chip, axisLabel, tailPhrase };
}

/* ── component ─────────────────────────────────────────────────────────── */

interface Props {
  faqs: { q: string; a: string }[];
}

export default function PValueCalculatorClient({ faqs }: Props) {
  const [test, setTest] = useState<TestKind>('z');
  const [statStr, setStatStr] = useState<string>('1.96');
  const [dfStr, setDfStr] = useState<string>('10');
  const [tail, setTail] = useState<TailKind>('two');
  const [alphaStr, setAlphaStr] = useState<string>('0.05');

  const calc = useMemo(() => {
    const s = parseFloat(statStr.trim());
    if (isNaN(s) || !Number.isFinite(s)) {
      return { ok: false, p: NaN, s: NaN, df: NaN, err: 'Enter a finite numeric test statistic.' };
    }
    if (test !== 'z') {
      const df = parseFloat(dfStr.trim());
      if (isNaN(df) || !Number.isFinite(df)) {
        return { ok: false, p: NaN, s, df: NaN, err: 'Degrees of freedom must be a finite number of 1 or more.' };
      }
      if (df < 1) {
        return { ok: false, p: NaN, s, df, err: 'Degrees of freedom must be at least 1.' };
      }
      if (test === 'chi2' && s < 0) {
        return { ok: false, p: NaN, s, df, err: 'A chi-square statistic is a sum of squared terms and cannot be negative.' };
      }
      let pT: number;
      if (test === 't') {
        const two = tTwoTailedP(s, df);
        // One-tailed p must respect the sign of t: P(T ≥ t) for a right-tailed
        // test is two/2 only when t ≥ 0; a negative t puts the large area on
        // the right (and vice versa). Matches the shaded region on the chart.
        const half = two / 2;
        pT = tail === 'two'
          ? two
          : tail === 'right'
            ? (s >= 0 ? half : 1 - half)
            : (s >= 0 ? 1 - half : half);
      } else {
        pT = chiSquareRightTailP(s, df);
      }
      const pClamped = Math.min(1, Math.max(0, pT));
      return { ok: true, p: pClamped, s, df, err: '' };
    }
    // z-test
    const two = 2 * (1 - normalCdf(Math.abs(s)));
    const p =
      tail === 'two' ? two : tail === 'right' ? 1 - normalCdf(s) : normalCdf(s);
    const pClamped = Math.min(1, Math.max(0, p));
    return { ok: true, p: pClamped, s, df: NaN, err: '' };
  }, [test, statStr, dfStr, tail]);

  const alpha = parseFloat(alphaStr);
  const showDf = test !== 'z';
  const chart = useMemo(
    () => (calc.ok ? buildChartData(test, calc.s, calc.df, test === 'chi2' ? 'right' : tail) : null),
    [calc, test, tail],
  );

  const tailName = test === 'chi2' ? 'right-tailed' : tail === 'two' ? 'two-tailed' : tail === 'right' ? 'right-tailed' : 'left-tailed';
  const reject = calc.ok && calc.p <= alpha;
  const pStr = calc.ok ? fmtP(calc.p) : '—';

  const tailPhraseShort =
    test === 'chi2'
      ? `in the tail beyond ${fmtStat(calc.s)}`
      : tail === 'two'
        ? `in both tails beyond ±${fmtStat(Math.abs(calc.s))}`
        : tail === 'right'
          ? `in the tail beyond ${fmtStat(calc.s)}`
          : `in the tail below ${fmtStat(calc.s)}`;

  const ariaLabel = chart
    ? `${test === 'z' ? 'Standard normal' : test === 't' ? 'Student t' : 'Chi-square'} distribution curve with the p-value region shaded — ${chart.tailPhrase}; the shaded area equals the ${tailName} p-value ${pStr}.`
    : 'Distribution curve preview — enter a valid statistic to draw the curve.';

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="P-Value Calculator"
      seoTitle="P-Value Calculator"
      seoDescription="Exact p-values from z, t, or chi-square statistics — tails shaded on a live distribution curve."
      icon={FlaskConical}
      statusNote="100% on-device"
      tagline="Exact p-values from z, t, or chi-square statistics — with the tail area shaded live on the distribution curve."
      features={[
        { icon: FlaskConical, title: 'Z, t, and Chi-Square', desc: 'Drop in the statistic you already computed — a z score, a t value with its degrees of freedom, or a χ² figure — and the matching curve and tail math switch over instantly.' },
        { icon: Sigma, title: 'Exact Special Functions', desc: 'The t and chi-square p-values come from the regularized incomplete beta and gamma functions evaluated by continued fraction — the same route statistical software takes, not a coarse table lookup.' },
        { icon: LineChart, title: 'Shaded Tail Chart', desc: 'Every result is drawn on its own distribution curve with the p-value region shaded, so you can see how much area your statistic actually carves out of the tails.' },
        { icon: PercentCircle, title: 'Verdict at Your Alpha', desc: 'Pick α = 0.10, 0.05, or 0.01 and the verdict cell states reject or fail to reject in plain language, next to the raw p-value shown to six significant digits.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: SlidersHorizontal, title: '1. Pick the Test', desc: 'Select z, t, or chi-square to match how your statistic was computed. Tail direction is yours to set for z and t; chi-square is always right-tailed.' },
        { icon: Sigma, title: '2. Enter the Statistic', desc: 'Type the statistic value and, for t and chi-square, the degrees of freedom. Everything recomputes as you type — there is no submit button.' },
        { icon: PercentCircle, title: '3. Read p and the Verdict', desc: 'Compare the shaded area against your chosen alpha: the verdict cell states whether the result clears the bar for rejecting the null hypothesis.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Test selector */}
              <div>
                <label htmlFor="pvc-test" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Test</label>
                <Select value={test} onValueChange={(v) => setTest(v as TestKind)}>
                  <SelectTrigger id="pvc-test" className="h-11 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="z">Z-test (statistic z)</SelectItem>
                    <SelectItem value="t">t-test (statistic t + df)</SelectItem>
                    <SelectItem value="chi2">Chi-square test (statistic χ² + df)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className={`grid grid-cols-1 gap-3 ${showDf ? 'sm:grid-cols-2' : ''}`}>
                {/* Statistic input */}
                <div>
                  <label htmlFor="pvc-stat" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Statistic ({test === 'chi2' ? 'χ²' : test})
                  </label>
                  <NumberInput
                    id="pvc-stat" type="number" inputMode="decimal" step="any"
                    value={statStr}
                    onChange={(e) => setStatStr(e.target.value)}
                    className="h-11 text-sm"
                    placeholder={test === 'z' ? '1.96' : test === 't' ? '2.00' : '3.84'}
                  />
                </div>
                {/* df input */}
                {showDf && (
                  <div>
                    <label htmlFor="pvc-df" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Degrees of freedom</label>
                    <NumberInput
                      id="pvc-df" type="number" inputMode="decimal" step="any" min={1}
                      value={dfStr}
                      onChange={(e) => setDfStr(e.target.value)}
                      className="h-11 text-sm"
                      placeholder="10"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Tail selector */}
                <div>
                  <label htmlFor="pvc-tail" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Tails</label>
                  {test === 'chi2' ? (
                    <div className="flex h-11 items-center rounded-md border border-input bg-muted/40 px-3 text-sm text-muted-foreground" aria-label="Chi-square tests are always right-tailed">
                      Right-tailed (fixed)
                    </div>
                  ) : (
                    <Select value={tail} onValueChange={(v) => setTail(v as TailKind)}>
                      <SelectTrigger id="pvc-tail" className="h-11 w-full text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="two">Two-tailed</SelectItem>
                        <SelectItem value="right">Right-tailed (H₁: greater)</SelectItem>
                        <SelectItem value="left">Left-tailed (H₁: less)</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>
                {/* Alpha selector */}
                <div>
                  <label htmlFor="pvc-alpha" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Significance level α</label>
                  <Select value={alphaStr} onValueChange={(v) => setAlphaStr(v)}>
                    <SelectTrigger id="pvc-alpha" className="h-11 w-full text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0.10">α = 0.10</SelectItem>
                      <SelectItem value="0.05">α = 0.05</SelectItem>
                      <SelectItem value="0.01">α = 0.01</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {!calc.ok ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="flex items-start gap-2 text-[13px] font-semibold text-red-500">
                    <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    {calc.err || 'Enter a statistic to compute a p-value.'}
                  </p>
                </div>
              ) : (
                <>
                  {/* Results strip */}
                  <div className={`grid grid-cols-2 gap-2.5 border-t border-border pt-4 ${showDf ? 'sm:grid-cols-3 lg:grid-cols-5' : 'sm:grid-cols-4'}`}>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Statistic</div>
                      <div className="mt-0.5 break-words text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtStat(calc.s)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{test === 'chi2' ? 'χ² value' : `${test} statistic`}</div>
                    </div>
                    {showDf && (
                      <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                        <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">df</div>
                        <div className="mt-0.5 break-words text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtStat(calc.df)}</div>
                        <div className="text-[9px] text-muted-foreground/70">degrees of freedom</div>
                      </div>
                    )}
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Tails</div>
                      <div className="mt-0.5 break-words text-[15px] sm:text-lg font-bold text-foreground capitalize">{tailName}</div>
                      <div className="text-[9px] text-muted-foreground/70">alternative hypothesis</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">p-value</div>
                      <div className="mt-0.5 break-words text-[15px] sm:text-lg font-bold text-signal tabular-nums">{pStr}</div>
                      <div className="text-[9px] text-muted-foreground/70">shaded curve area</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Verdict</div>
                      <div className={`mt-0.5 break-words text-[15px] sm:text-lg font-bold ${reject ? 'text-signal' : 'text-foreground'}`}>{reject ? 'Reject H₀' : 'Fail to reject H₀'}</div>
                      <div className="text-[9px] text-muted-foreground/70">at α = {alphaStr}</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    A {test === 'chi2' ? 'χ²' : test} statistic of{' '}
                    <span className="font-bold text-foreground">{fmtStat(calc.s)}</span>
                    {showDf && <> on <span className="font-bold text-foreground">{fmtStat(calc.df)}</span> degrees of freedom</>} against a{' '}
                    <span className="font-bold text-foreground">{tailName}</span> alternative leaves{' '}
                    <span className="font-bold text-signal">{pStr}</span> of the curve {tailPhraseShort}. At α ={' '}
                    <span className="font-bold text-foreground">{alphaStr}</span> the p-value{' '}
                    {reject ? 'falls at or below the threshold, so the verdict is' : 'sits above the threshold, so the verdict is'}{' '}
                    <span className="font-bold text-foreground">{reject ? 'reject H₀' : 'fail to reject H₀'}</span> —{' '}
                    {reject ? 'data this extreme would be genuinely surprising if the null hypothesis were true.' : 'data like yours are compatible with what the null hypothesis predicts.'}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — distribution chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Distribution &amp; Shaded p-value</ChartLabel>
            {chart ? (
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  className="h-auto w-full"
                  role="img"
                  aria-label={ariaLabel}
                >
                  <defs>
                    <clipPath id="pvc-plot-clip">
                      <rect x={PX0} y={PTOP} width={PX1 - PX0} height={PBOT - PTOP} />
                    </clipPath>
                  </defs>

                  {/* horizontal gridlines */}
                  {[0.25, 0.5, 0.75].map((g) => (
                    <line
                      key={g}
                      x1={PX0}
                      x2={PX1}
                      y1={PTOP + g * (PBOT - PTOP)}
                      y2={PTOP + g * (PBOT - PTOP)}
                      stroke={CHART_TRACK}
                      strokeWidth="1"
                    />
                  ))}

                  {/* shaded p-value region + density curve */}
                  <g clipPath="url(#pvc-plot-clip)">
                    {chart.shadePaths.map((d, i) => (
                      <path key={i} d={d} fill={CHART_SIGNAL} opacity="0.32" />
                    ))}
                    <path d={chart.curvePath} fill="none" stroke={CHART_INK} strokeWidth="2.25" strokeLinejoin="round" />
                  </g>

                  {/* baseline + ticks */}
                  <line x1={PX0} x2={PX1} y1={PBOT} y2={PBOT} stroke={CHART_MUTED} strokeWidth="1.25" />
                  {chart.ticks.map((t) => (
                    <g key={t.label + t.x}>
                      <line x1={t.x} x2={t.x} y1={PBOT} y2={PBOT + 5} stroke={CHART_MUTED} strokeWidth="1" opacity="0.6" />
                      <text
                        x={t.x}
                        y={PBOT + 17}
                        textAnchor="middle"
                        className="fill-muted-foreground"
                        style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, fontWeight: 600 }}
                      >
                        {t.label}
                      </text>
                    </g>
                  ))}

                  {/* statistic marker */}
                  {chart.dots.map((d, i) => (
                    <line
                      key={`m${i}`}
                      x1={d.x}
                      x2={d.x}
                      y1={PTOP + 12}
                      y2={PBOT}
                      stroke={CHART_MUTED}
                      strokeWidth="1.25"
                      strokeDasharray="4 4"
                      opacity="0.85"
                    />
                  ))}
                  {chart.dots.map((d, i) => (
                    <circle key={`d${i}`} cx={d.x} cy={d.y} r="4" fill={CHART_SIGNAL} stroke={CHART_INK} strokeWidth="1.5" />
                  ))}
                  <text
                    x={chart.chip.x}
                    y="20"
                    textAnchor="middle"
                    className="fill-foreground"
                    style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, paintOrder: 'stroke', stroke: 'var(--background)', strokeWidth: 3.5 }}
                  >
                    {chart.chip.label}
                  </text>
                </svg>

                {/* legend */}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border pt-3 text-[11px] leading-relaxed text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-4 rounded-sm" style={{ backgroundColor: CHART_SIGNAL, opacity: 0.35 }} aria-hidden="true" />
                    shaded = p-value region ({chart.tailPhrase})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4" style={{ backgroundColor: CHART_INK }} aria-hidden="true" />
                    {test === 'z' ? 'standard normal' : test === 't' ? `t density (df = ${fmtStat(calc.df)})` : `χ² density (df = ${fmtStat(calc.df)})`}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center py-10">
                <div className="flex items-center gap-2.5 rounded-lg border border-border/40 bg-muted/30 px-4 py-3 text-[12px] text-muted-foreground">
                  <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Enter a valid statistic{showDf ? ' and degrees of freedom' : ''} to draw the curve.
                </div>
              </div>
            )}
          </div>
        </div>
      }
    />
  );
}
