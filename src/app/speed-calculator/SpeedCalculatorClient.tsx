'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { Zap, Gauge, Clock, MapPin } from '@/components/shared/sprite-icons';

/**
 * Speed Calculator — constant-speed triangle, solved in meters and seconds.
 *   speed    v = d ÷ t
 *   distance d = v × t
 *   time     t = d ÷ v
 * Units: km/mi/m → m (1 mi = 1609.344 m); km/h, mph, m/s, kn → m/s
 * (1 kn = 1852 m per hour); time entered as h + min + s.
 */

const DIST_UNITS = {
  km: { label: 'km', toM: 1000 },
  mi: { label: 'mi', toM: 1609.344 },
  m: { label: 'm', toM: 1 },
} as const;

const SPEED_UNITS = {
  kmh: { label: 'km/h', toMs: 1 / 3.6 },
  mph: { label: 'mph', toMs: 1 / 2.2369362921 },
  ms: { label: 'm/s', toMs: 1 },
  kn: { label: 'kn', toMs: 1852 / 3600 },
} as const;

type SolveMode = 'speed' | 'distance' | 'time';

interface Props { faqs: { q: string; a: string }[] }

function fmtNum(n: number, d = 2): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
}

function fmtHMS(totalSeconds: number): string {
  if (!isFinite(totalSeconds) || totalSeconds < 0) return '—';
  const t = Math.round(totalSeconds);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return `${h} h ${m} min ${s} s`;
}

const HOW_IT_WORKS = [
  { icon: MapPin, title: '1. Choose the Unknown', desc: 'Select Speed, Distance, or Time as the value you want solved — the other two fields become the inputs.' },
  { icon: Gauge, title: '2. Fill the Other Two', desc: 'Enter distance with its unit (km, mi, m) and the duration as hours, minutes, and seconds — or a speed in km/h, mph, m/s, or knots.' },
  { icon: Clock, title: '3. Read Every Unit', desc: 'The answer appears live, with speeds shown as km/h, mph, m/s, and knots simultaneously — no separate conversion step.' },
];

export default function SpeedCalculatorClient({ faqs }: Props) {
  const [solve, setSolve] = useState<SolveMode>('speed');
  const [dist, setDist] = useState<number>(100);
  const [distUnit, setDistUnit] = useState<keyof typeof DIST_UNITS>('km');
  const [hours, setHours] = useState<number>(1);
  const [minutes, setMinutes] = useState<number>(30);
  const [seconds, setSeconds] = useState<number>(0);
  const [speed, setSpeed] = useState<number>(60);
  const [speedUnit, setSpeedUnit] = useState<keyof typeof SPEED_UNITS>('kmh');

  const calc = useMemo(() => {
    const dM = (isFinite(dist) ? dist : 0) * DIST_UNITS[distUnit].toM;
    const tS = (isFinite(hours) ? hours : 0) * 3600 + (isFinite(minutes) ? minutes : 0) * 60 + (isFinite(seconds) ? seconds : 0);
    const vMs = (isFinite(speed) ? speed : 0) * SPEED_UNITS[speedUnit].toMs;

    // Solve in base units (meters, seconds).
    const vResult = solve === 'speed' ? (tS > 0 ? dM / tS : NaN) : vMs;
    const dResult = solve === 'distance' ? (vMs > 0 && tS > 0 ? vMs * tS : NaN) : dM;
    const tResult = solve === 'time' ? (vMs > 0 && dM > 0 ? dM / vMs : NaN) : tS;

    const speeds = {
      kmh: vResult * 3.6,
      mph: vResult * 2.2369362921,
      ms: vResult,
      kn: (vResult * 3600) / 1852,
    };
    const distances = {
      km: dResult / 1000,
      mi: dResult / 1609.344,
      m: dResult,
    };
    const times = {
      h: tResult / 3600,
      min: tResult / 60,
      s: tResult,
      hms: fmtHMS(tResult),
    };

    const invalid: string | null =
      (solve === 'speed' && dM < 0) ? 'Distance cannot be negative — enter a positive distance to solve for speed.'
      : (solve === 'speed' && tS <= 0) ? 'Time must be greater than zero to solve for speed — enter hours, minutes, or seconds.'
      : (solve === 'distance' && (vMs <= 0 || tS <= 0)) ? 'Speed and time must both be greater than zero to solve for distance.'
      : (solve === 'time' && (vMs <= 0 || dM <= 0)) ? 'Distance and speed must both be greater than zero to solve for time.'
      : null;

    return { solve, vResult, dResult, tResult, speeds, distances, times, invalid };
  }, [solve, dist, distUnit, hours, minutes, seconds, speed, speedUnit]);

  const num = (v: number, setter: (n: number) => void, props: Record<string, unknown>) => (
    <NumberInput
      type="number" inputMode="decimal" min={0}
      value={isFinite(v) && v !== 0 ? v : ''}
      onChange={(e) => setter(e.target.value === '' ? 0 : parseFloat(e.target.value))}
      className="h-11 text-sm"
      {...props}
    />
  );

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Speed Calculator"
      seoTitle="Speed Calculator"
      seoDescription="Solve speed, distance, or time from the other two, with every result shown in km/h, mph, m/s, and knots simultaneously."
      icon={Zap}
      statusNote="100% on-device"
      tagline="The speed–distance–time triangle, solved live in road, science, and marine units."
      features={[
        { icon: Zap, title: 'Three-Way Solver', desc: 'Pick what to solve for — speed, distance, or time — and the remaining two inputs drive the answer instantly, with no Calculate button to press.' },
        { icon: Gauge, title: 'All Four Speed Units', desc: 'Every speed result lands in km/h, mph, m/s, and knots at once — road signs, physics problems, and nautical charts agree without manual conversion.' },
        { icon: Clock, title: 'h / min / s Time Input', desc: 'Type hours, minutes, and seconds in separate fields, so a 1 h 30 m drive and a 58.9-second 400 m split both enter naturally.' },
        { icon: MapPin, title: 'km, mi, or m Distances', desc: 'Metric and imperial distances swap with one select — 1 mi = 1609.344 m and 1 km = 1000 m are handled exactly, never rounded to 0.6.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Solve-for mode */}
              <div>
                <label htmlFor="sc-solve" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Solve For</label>
                <Select value={solve} onValueChange={(v) => setSolve((v === 'distance' || v === 'time' ? v : 'speed') as SolveMode)}>
                  <SelectTrigger id="sc-solve" className="h-11 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="speed">Speed — from distance &amp; time</SelectItem>
                    <SelectItem value="distance">Distance — from speed &amp; time</SelectItem>
                    <SelectItem value="time">Time — from distance &amp; speed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Distance input (hidden when solving for distance) */}
              {solve !== 'distance' && (
                <div>
                  <label htmlFor="sc-dist" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Distance</label>
                  <div className="grid grid-cols-[1fr_7.5rem] gap-2">
                    {num(dist, setDist, { id: 'sc-dist', step: '0.1', placeholder: '100' })}
                    <Select value={distUnit} onValueChange={(v) => setDistUnit((v === 'mi' || v === 'm' ? v : 'km') as keyof typeof DIST_UNITS)}>
                      <SelectTrigger id="sc-dist-unit" aria-label="Distance unit" className="h-11 w-full text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="km">km</SelectItem>
                        <SelectItem value="mi">mi</SelectItem>
                        <SelectItem value="m">m</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* Speed input (hidden when solving for speed) */}
              {solve !== 'speed' && (
                <div>
                  <label htmlFor="sc-speed" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Speed</label>
                  <div className="grid grid-cols-[1fr_7.5rem] gap-2">
                    {num(speed, setSpeed, { id: 'sc-speed', step: '0.1', placeholder: '60' })}
                    <Select value={speedUnit} onValueChange={(v) => setSpeedUnit((v === 'mph' || v === 'ms' || v === 'kn' ? v : 'kmh') as keyof typeof SPEED_UNITS)}>
                      <SelectTrigger id="sc-speed-unit" aria-label="Speed unit" className="h-11 w-full text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="kmh">km/h</SelectItem>
                        <SelectItem value="mph">mph</SelectItem>
                        <SelectItem value="ms">m/s</SelectItem>
                        <SelectItem value="kn">kn</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* Time input (hidden when solving for time) */}
              {solve !== 'time' && (
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Time</span>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label htmlFor="sc-h" className="sr-only">Hours</label>
                      {num(hours, setHours, { id: 'sc-h', step: '1', placeholder: '1 h' })}
                      <div className="mt-1 text-center text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/60">hours</div>
                    </div>
                    <div>
                      <label htmlFor="sc-m" className="sr-only">Minutes</label>
                      {num(minutes, setMinutes, { id: 'sc-m', step: '1', placeholder: '30 min' })}
                      <div className="mt-1 text-center text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/60">minutes</div>
                    </div>
                    <div>
                      <label htmlFor="sc-s" className="sr-only">Seconds</label>
                      {num(seconds, setSeconds, { id: 'sc-s', step: '1', placeholder: '0 s' })}
                      <div className="mt-1 text-center text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/60">seconds</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Results */}
              {calc.invalid ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-sm font-medium text-red-500">{calc.invalid}</p>
                </div>
              ) : solve === 'speed' ? (
                <>
                  <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4 sm:grid-cols-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Kilometers / Hour</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtNum(calc.speeds.kmh)}</div>
                      <div className="text-[9px] text-muted-foreground/70">road standard</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Miles / Hour</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.speeds.mph)}</div>
                      <div className="text-[9px] text-muted-foreground/70">US / UK</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Meters / Second</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.speeds.ms)}</div>
                      <div className="text-[9px] text-muted-foreground/70">SI unit</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Knots</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.speeds.kn)}</div>
                      <div className="text-[9px] text-muted-foreground/70">marine / aviation</div>
                    </div>
                  </div>
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Covering <span className="font-bold text-foreground">{fmtNum(calc.distances.km)} km</span> in{' '}
                    <span className="font-bold text-foreground">{fmtHMS(calc.times.s)}</span> averages{' '}
                    <span className="font-bold text-signal">{fmtNum(calc.speeds.kmh)} km/h</span> — that pace held constant for one hour moves you {fmtNum(calc.speeds.kmh)} km.
                  </p>
                </>
              ) : solve === 'distance' ? (
                <>
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Kilometers</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtNum(calc.distances.km)}</div>
                      <div className="text-[9px] text-muted-foreground/70">metric</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Miles</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.distances.mi)}</div>
                      <div className="text-[9px] text-muted-foreground/70">imperial</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Meters</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.distances.m, 1)}</div>
                      <div className="text-[9px] text-muted-foreground/70">SI base</div>
                    </div>
                  </div>
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Holding <span className="font-bold text-foreground">{fmtNum(calc.speeds.kmh)} km/h</span> for{' '}
                    <span className="font-bold text-foreground">{fmtHMS(calc.times.s)}</span> covers{' '}
                    <span className="font-bold text-signal">{fmtNum(calc.distances[distUnit])} {distUnit}</span> — the distance scale linearly with both speed and time.
                  </p>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Decimal Hours</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtNum(calc.times.h, 3)} h</div>
                      <div className="text-[9px] text-muted-foreground/70">for spreadsheets</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Minutes</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.times.min, 1)} min</div>
                      <div className="text-[9px] text-muted-foreground/70">pace planning</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Seconds</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(calc.times.s, 0)} s</div>
                      <div className="text-[9px] text-muted-foreground/70">race timing</div>
                    </div>
                  </div>
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    At <span className="font-bold text-foreground">{fmtNum(calc.speeds.kmh)} km/h</span>, the{' '}
                    <span className="font-bold text-foreground">{fmtNum(calc.distances.km)} km</span> trip takes{' '}
                    <span className="font-bold text-signal">{calc.times.hms}</span> — halve the speed and the time doubles.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live bar chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {solve === 'speed' ? (
                <CompareBars
                  ariaLabel={`Bar chart of the solved speed in four units: ${fmtNum(calc.speeds.kmh)} km/h, ${fmtNum(calc.speeds.mph)} mph, ${fmtNum(calc.speeds.ms)} meters per second, and ${fmtNum(calc.speeds.kn)} knots`}
                  rows={[
                    { label: 'km/h', value: isFinite(calc.speeds.kmh) ? calc.speeds.kmh : 0, formatted: fmtNum(calc.speeds.kmh), color: CHART_SIGNAL },
                    { label: 'mph', value: isFinite(calc.speeds.mph) ? calc.speeds.mph : 0, formatted: fmtNum(calc.speeds.mph), color: CHART_INK },
                    { label: 'm/s', value: isFinite(calc.speeds.ms) ? calc.speeds.ms : 0, formatted: fmtNum(calc.speeds.ms), color: CHART_PRIMARY },
                    { label: 'knots', value: isFinite(calc.speeds.kn) ? calc.speeds.kn : 0, formatted: fmtNum(calc.speeds.kn), color: CHART_MUTED },
                  ]}
                />
              ) : solve === 'distance' ? (
                <CompareBars
                  ariaLabel={`Bar chart of the solved distance in three units: ${fmtNum(calc.distances.km)} kilometers, ${fmtNum(calc.distances.mi)} miles, and ${fmtNum(calc.distances.m, 0)} meters`}
                  rows={[
                    { label: 'km', value: isFinite(calc.distances.km) ? calc.distances.km : 0, formatted: `${fmtNum(calc.distances.km)} km`, color: CHART_SIGNAL },
                    { label: 'mi', value: isFinite(calc.distances.mi) ? calc.distances.mi : 0, formatted: `${fmtNum(calc.distances.mi)} mi`, color: CHART_INK },
                    { label: 'm', value: isFinite(calc.distances.m) ? calc.distances.m : 0, formatted: `${fmtNum(calc.distances.m, 0)} m`, color: CHART_PRIMARY },
                  ]}
                />
              ) : (
                <CompareBars
                  ariaLabel={`Bar chart of the solved time expressed as ${fmtNum(calc.times.h, 3)} hours, ${fmtNum(calc.times.min, 1)} minutes, and ${fmtNum(calc.times.s, 0)} seconds`}
                  rows={[
                    { label: 'hours', value: isFinite(calc.times.h) ? calc.times.h : 0, formatted: `${fmtNum(calc.times.h, 3)} h`, color: CHART_SIGNAL },
                    { label: 'minutes', value: isFinite(calc.times.min) ? calc.times.min : 0, formatted: `${fmtNum(calc.times.min, 1)} min`, color: CHART_INK },
                    { label: 'seconds', value: isFinite(calc.times.s) ? calc.times.s : 0, formatted: `${fmtNum(calc.times.s, 0)} s`, color: CHART_PRIMARY },
                  ]}
                />
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the bars express the same single result in each unit system, so relative magnitudes between km/h, mph, m/s, and knots are always visible.
            </p>
          </div>
        </div>
      }
    />
  );
}
