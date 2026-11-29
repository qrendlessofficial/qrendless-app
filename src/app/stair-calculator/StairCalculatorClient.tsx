'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Slider } from '@/components/ui/slider';
import { ChartLabel, CHART_SIGNAL, CHART_INK, CHART_TRACK } from '@/components/shared/ToolCharts';
import { MoveVertical, Ruler, HardHat, Scale } from '@/components/shared/sprite-icons';

/**
 * Stair Calculator — rise/run layout for a straight stair run.
 *
 * risers      = ceil(totalRise / riserTarget)
 * actualRiser = totalRise / risers                     (2-decimal display)
 * treads      = risers − 1
 * totalRun    = treads × treadDepth
 * stringer    = √(totalRise² + totalRun²)
 * angle       = atan(actualRiser / treadDepth) in degrees
 * comfort     = 2R + T  — comfortable between 24 and 26 in (25 ± 1)
 * IRC chip    : riser 4–7.75 in AND run ≥ 10 in        (common US residential)
 * headroom    : totalRun ≤ availableRun                (footprint check)
 */

const INCH = '\u2033'; // double-prime inch mark

interface StairCalc {
  rise: number;
  risers: number;
  actualRiser: number;
  treads: number;
  run: number;
  nosing: number;
  totalRun: number;
  stringer: number;
  angle: number;
  comfort: number;
  comfortOk: boolean;
  codeOk: boolean;
  headroomOk: boolean;
  available: number;
}

interface Props {
  faqs: { q: string; a: string }[];
}

/** Pure SVG geometry — builds the scaled stair zigzag + stringer diagonal. */
function buildStairProfile(c: StairCalc) {
  const W = 340;
  const H = 205;
  const padL = 30;
  const padR = 16;
  const padT = 26;
  const padB = 32;
  const availW = W - padL - padR;
  const availH = H - padT - padB;
  const scale = Math.min(availW / c.totalRun, availH / c.rise);
  const stepW = c.run * scale;
  const stepH = c.actualRiser * scale;

  const baseY = H - padB;
  const points: string[] = [];
  let x = padL;
  let y = baseY;
  points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  for (let i = 1; i <= c.risers; i++) {
    y -= stepH;
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    if (i <= c.treads) {
      x += stepW;
      points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
  }
  const topX = x;
  const topY = y;
  const outline = `M ${points.join(' L ')}`;
  const silhouette = `${outline} L ${topX.toFixed(1)},${baseY.toFixed(1)} Z`;
  const diagEnd = { x: padL + c.totalRun * scale, y: baseY - c.rise * scale };
  return { W, H, padL, padB, outline, silhouette, diagEnd, topX, topY, scale };
}

export default function StairCalculatorClient({ faqs }: Props) {
  const [totalRise, setTotalRise] = useState(106.5);
  const [riserTarget, setRiserTarget] = useState(7.5);
  const [treadRun, setTreadRun] = useState(10);
  const [nosing, setNosing] = useState(1);
  const [availableRun, setAvailableRun] = useState(150);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo((): StairCalc | null => {
    const R = totalRise;
    const T = riserTarget;
    const D = treadRun;
    const N = nosing;
    const A = availableRun;
    if (![R, T, D, A].every((v) => isFinite(v) && v > 0) || !isFinite(N) || N < 0) return null;
    const risers = Math.ceil(R / T);
    const actualRiser = R / risers;
    const treads = risers - 1;
    const totalRun = treads * D;
    const stringer = Math.sqrt(R * R + totalRun * totalRun);
    const angle = (Math.atan(actualRiser / D) * 180) / Math.PI;
    const comfort = 2 * actualRiser + D;
    const comfortOk = comfort >= 24 && comfort <= 26;
    const codeOk = actualRiser >= 4 && actualRiser <= 7.75 && D >= 10;
    const headroomOk = totalRun <= A;
    return { rise: R, risers, actualRiser, treads, run: D, nosing: N, totalRun, stringer, angle, comfort, comfortOk, codeOk, headroomOk, available: A };
  }, [totalRise, riserTarget, treadRun, nosing, availableRun]);

  const profile = calc ? buildStairProfile(calc) : null;

  const inputCls = 'h-11 text-sm';

  const passChip = (ok: boolean, passText = 'PASS', failText = 'FAIL') => (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
        ok
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
          : 'border-red-500/30 bg-red-500/10 text-red-500'
      }`}
    >
      {ok ? passText : failText}
    </span>
  );

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Stair Calculator"
      seoTitle="Stair Calculator"
      seoDescription="Riser count, true riser height, treads, total run, stringer length, and angle — with comfort and IRC code checks."
      icon={MoveVertical}
      statusNote="100% on-device"
      tagline="Turn floor-to-floor rise into a safe, code-aware stair layout."
      features={[
        {
          icon: MoveVertical,
          title: 'Exact Riser Layout',
          desc: 'Divides floor-to-floor rise by your target riser, rounds the count up, then recomputes the true riser height to two decimals — 106.5 inches over a 7.5 target becomes 15 risers at exactly 7.10 inches.',
        },
        {
          icon: Ruler,
          title: '2R+T Comfort Check',
          desc: 'Applies the classic comfort rule — two risers plus one tread should total 25 inches, give or take 1 — with a live pass/fail chip so you can tune the slider until the stair feels right.',
        },
        {
          icon: HardHat,
          title: 'IRC Code Chips',
          desc: 'Checks the common US residential limits at a glance: riser between 4 and 7.75 inches, tread run of at least 10 inches, and total run within the floor space you actually have.',
        },
        {
          icon: Scale,
          title: 'Scaled Profile Drawing',
          desc: 'Draws the stair zigzag to scale with rise, run, and stringer annotations — see the geometry you are committing to before cutting a single stringer.',
        },
      ]}
      faqs={faqs}
      howItWorks={[
        {
          icon: Ruler,
          title: '1. Enter the Total Rise',
          desc: 'Measure from finished floor to finished floor in inches and type it in. 106.5 inches — the default — is a typical residential story height.',
        },
        {
          icon: MoveVertical,
          title: '2. Tune the Target Riser',
          desc: 'Slide the target riser between 6 and 8 inches. The count rounds up to clear the rise and the true riser height locks in automatically.',
        },
        {
          icon: HardHat,
          title: '3. Check the Chips',
          desc: 'Comfort, code, and headroom chips flip between PASS and FAIL live, and the scaled profile shows the exact footprint the stair will consume.',
        },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="st-rise" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Total Rise (in)
                  </label>
                  <NumberInput
                    id="st-rise"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    step="0.25"
                    value={totalRise || ''}
                    onChange={(e) => setTotalRise(parseNum(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="st-run" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Tread Depth / Run (in)
                  </label>
                  <NumberInput
                    id="st-run"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    step="0.25"
                    value={treadRun || ''}
                    onChange={(e) => setTreadRun(parseNum(e.target.value))}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="st-target" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                    Target Riser Height
                  </label>
                  <span className="text-sm font-bold text-foreground tabular-nums">{riserTarget.toFixed(2)}{INCH}</span>
                </div>
                <Slider
                  id="st-target"
                  value={[riserTarget]}
                  min={6}
                  max={8}
                  step={0.25}
                  onValueChange={(v) => setRiserTarget(v[0] ?? 7.5)}
                  aria-label="Target riser height in inches"
                />
                <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1">
                  <span>6{INCH}</span>
                  <span>7{INCH}</span>
                  <span>8{INCH}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="st-nose" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Tread Nosing (in)
                  </label>
                  <NumberInput
                    id="st-nose"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.25"
                    value={nosing || ''}
                    onChange={(e) => setNosing(parseNum(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="st-avail" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                    Total Run Available (in)
                  </label>
                  <NumberInput
                    id="st-avail"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    step="1"
                    value={availableRun || ''}
                    onChange={(e) => setAvailableRun(parseNum(e.target.value))}
                    className={inputCls}
                  />
                </div>
              </div>

              {!calc && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Ruler className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter a total rise, target riser, tread depth, and available run above 0.</p>
                </div>
              )}

              {calc && (
                <>
                  {/* Stat grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Risers</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.risers}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Actual Riser</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{calc.actualRiser.toFixed(2)}{INCH}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Treads</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.treads}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Total Run</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.totalRun.toFixed(1)}{INCH}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Stringer Length</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.stringer.toFixed(1)}{INCH}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Stair Angle</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.angle.toFixed(1)}°</div>
                    </div>
                  </div>

                  {/* Check chips */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-border/40 bg-muted/30 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold text-foreground">Comfort (2R + T)</div>
                        <div className="text-[11px] text-muted-foreground">
                          2 × {calc.actualRiser.toFixed(2)} + {calc.run} = {calc.comfort.toFixed(2)}{INCH} · target 25{INCH} ± 1{INCH}
                        </div>
                      </div>
                      {passChip(calc.comfortOk)}
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-border/40 bg-muted/30 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold text-foreground">Building Code (IRC)</div>
                        <div className="text-[11px] text-muted-foreground">
                          riser 4–7.75{INCH} ({calc.actualRiser.toFixed(2)}{INCH}) · run ≥ 10{INCH} ({calc.run}{INCH})
                        </div>
                      </div>
                      {passChip(calc.codeOk)}
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-border/40 bg-muted/30 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold text-foreground">Headroom / Footprint</div>
                        <div className="text-[11px] text-muted-foreground">
                          run {calc.totalRun.toFixed(1)}{INCH} vs {calc.available.toFixed(1)}{INCH} available
                        </div>
                      </div>
                      {passChip(calc.headroomOk)}
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    <span className="font-bold text-foreground">{calc.risers} risers</span> at{' '}
                    <span className="font-bold text-signal">{calc.actualRiser.toFixed(2)}{INCH}</span> over{' '}
                    <span className="font-bold text-foreground">{calc.treads} treads</span> of {calc.run}{INCH} gives a{' '}
                    <span className="font-bold text-foreground">{calc.totalRun.toFixed(1)}{INCH} total run</span>, a{' '}
                    <span className="font-bold text-foreground">{calc.stringer.toFixed(1)}{INCH} stringer</span>, and a{' '}
                    <span className="font-bold text-foreground">{calc.angle.toFixed(1)}° angle</span>. Nosing adds{' '}
                    {calc.nosing}{INCH} of foot room per tread without changing the run.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — scaled SVG stair profile */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Stair Profile to Scale</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc && profile ? (
                <svg
                  viewBox={`0 0 ${profile.W} ${profile.H}`}
                  className="h-auto w-full"
                  role="img"
                  aria-label={`Stair profile to scale: ${calc.risers} risers of ${calc.actualRiser.toFixed(2)} inches over ${calc.treads} treads of ${calc.run} inches, total run ${calc.totalRun.toFixed(1)} inches`}
                >
                  {/* baseline */}
                  <line x1={profile.padL - 8} y1={profile.H - profile.padB} x2={profile.W - 8} y2={profile.H - profile.padB} stroke={CHART_TRACK} strokeWidth="1.5" />
                  {/* stair silhouette + outline */}
                  <path d={profile.silhouette} fill={CHART_SIGNAL} opacity="0.10" />
                  <path d={profile.outline} fill="none" stroke={CHART_SIGNAL} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                  {/* stringer diagonal */}
                  <line
                    x1={profile.padL}
                    y1={profile.H - profile.padB}
                    x2={profile.diagEnd.x}
                    y2={profile.diagEnd.y}
                    stroke={CHART_INK}
                    strokeDasharray="5 4"
                    strokeWidth="1.5"
                    opacity="0.65"
                  />
                  {/* annotation line */}
                  <text
                    x={profile.padL}
                    y={14}
                    textAnchor="start"
                    className="fill-muted-foreground"
                    style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.06em', fontFamily: 'var(--font-mono)' }}
                  >
                    {`${calc.risers} R × ${calc.actualRiser.toFixed(2)}${INCH}  ·  ${calc.treads} T × ${calc.run}${INCH}`}
                  </text>
                  {/* rise label (rotated on the left edge) */}
                  <text
                    x={profile.padL - 10}
                    y={profile.H - profile.padB - (calc.rise * profile.scale) / 2}
                    textAnchor="middle"
                    transform={`rotate(-90 ${profile.padL - 10} ${profile.H - profile.padB - (calc.rise * profile.scale) / 2})`}
                    className="fill-muted-foreground"
                    style={{ fontSize: 10, fontWeight: 700, fontFamily: 'var(--font-mono)' }}
                  >
                    {`rise ${calc.rise}${INCH}`}
                  </text>
                  {/* run label (bottom center) */}
                  <text
                    x={profile.padL + (calc.totalRun * profile.scale) / 2}
                    y={profile.H - 10}
                    textAnchor="middle"
                    className="fill-muted-foreground"
                    style={{ fontSize: 10, fontWeight: 700, fontFamily: 'var(--font-mono)' }}
                  >
                    {`run ${calc.totalRun.toFixed(1)}${INCH}`}
                  </text>
                  {/* angle label near the diagonal end */}
                  <text
                    x={profile.diagEnd.x - 4}
                    y={profile.diagEnd.y - 8}
                    textAnchor="end"
                    className="fill-foreground"
                    style={{ fontSize: 10.5, fontWeight: 800, fontFamily: 'var(--font-mono)' }}
                  >
                    {`${calc.angle.toFixed(1)}° · stringer ${calc.stringer.toFixed(1)}${INCH}`}
                  </text>
                </svg>
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                  Enter the rise and run values to draw the stair profile to scale.
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Drawn to scale from your inputs — the dashed line marks the stringer diagonal from floor to landing.
            </p>
          </div>
        </div>
      }
    />
  );
}
