'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Sun, Thermometer, Droplets, Gauge } from '@/components/shared/sprite-icons';

/**
 * Heat Index Calculator — NWS Rothfusz regression (°F/RH%), pure JS:
 *   HI = −42.379 + 2.04901523T + 10.14333127RH − 0.22475541TR
 *        − 6.83783e−3T² − 5.481717e−2RH² + 1.22874e−3T²RH
 *        + 8.5282e−4TRH² − 1.99e−6T²RH²
 * Standard adjustments: RH < 13% & T 80–112 °F subtract
 * ((13−RH)/4)·√((17−|T−95|)/17); RH > 85% & T 80–87 °F add
 * ((RH−85)/10)·((87−T)/5). Bands: <80 normal / 80–90 caution /
 * 90–103 extreme caution / 103–124 danger / ≥125 extreme danger.
 */

interface Props { faqs: { q: string; a: string }[] }

type Unit = 'F' | 'C';

const round1 = (n: number) => Math.round(n * 10) / 10;

const toDisp = (f: number, showC: boolean) => (showC ? (f - 32) * (5 / 9) : f);
const fmtTemp = (f: number, showC: boolean) =>
  isFinite(f) ? `${toDisp(f, showC).toFixed(1)}°${showC ? 'C' : 'F'}` : '—';
const fmtDelta = (fDiff: number, showC: boolean) =>
  isFinite(fDiff) ? `${(showC ? fDiff * (5 / 9) : fDiff).toFixed(1)}°` : '—';

const B_NORMAL = 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400';
const B_CAUTION = 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400';
const B_EXTREME = 'border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-400';
const B_DANGER = 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400';
const B_EXTREME_D = 'border-red-500/40 bg-red-500/20 text-red-700 dark:text-red-300';

const HOW_IT_WORKS = [
  { icon: Thermometer, title: '1. Enter Air Temperature', desc: 'Use the shaded thermometer reading in °F or °C — not a sunny pavement or car-dashboard number.' },
  { icon: Droplets, title: '2. Set Relative Humidity', desc: 'Enter RH% from a weather app or home hygrometer; 0–100% is accepted, 40%+ keeps the result official.' },
  { icon: Gauge, title: '3. Read the Risk Band', desc: 'The apparent temperature and a caution-to-extreme-danger chip update live, plus bars comparing RH 40–100%.' },
];

export default function HeatIndexClient({ faqs }: Props) {
  const [unit, setUnit] = useState<Unit>('F');
  const [temp, setTemp] = useState<number>(95); // value in the CURRENT unit
  const [rh, setRh] = useState<number>(60);

  const switchUnit = (u: Unit) => {
    if (u === unit) return;
    setUnit(u);
    setTemp((t) => round1(u === 'C' ? ((t - 32) * 5) / 9 : (t * 9) / 5 + 32));
  };

  const calc = useMemo(() => {
    const tF = unit === 'F' ? temp : temp * 1.8 + 32;
    const hasTemp = isFinite(tF);
    const hasRh = isFinite(rh) && rh > 0 && rh <= 100;
    const validRange = hasTemp && hasRh && tF >= 80 && rh >= 40;

    let hiF = NaN;
    let adj = 0;
    let adjKind: 'dry' | 'humid' | null = null;
    if (hasTemp && hasRh) {
      hiF =
        -42.379 +
        2.04901523 * tF +
        10.14333127 * rh -
        0.22475541 * tF * rh -
        0.00683783 * tF * tF -
        0.05481717 * rh * rh +
        0.00122874 * tF * tF * rh +
        0.00085282 * tF * rh * rh -
        0.00000199 * tF * tF * rh * rh;
      if (rh < 13 && tF >= 80 && tF <= 112) {
        adj = ((13 - rh) / 4) * Math.sqrt((17 - Math.abs(tF - 95)) / 17);
        hiF -= adj;
        adjKind = 'dry';
      } else if (rh > 85 && tF >= 80 && tF <= 87) {
        adj = -((rh - 85) / 10) * ((87 - tF) / 5);
        hiF -= adj;
        adjKind = 'humid';
      }
    }

    let band: { label: string; cls: string } | null = null;
    if (isFinite(hiF)) {
      if (hiF < 80) band = { label: 'Normal', cls: B_NORMAL };
      else if (hiF < 90) band = { label: 'Caution', cls: B_CAUTION };
      else if (hiF < 103) band = { label: 'Extreme Caution', cls: B_EXTREME };
      else if (hiF < 125) band = { label: 'Danger', cls: B_DANGER };
      else band = { label: 'Extreme Danger', cls: B_EXTREME_D };
    }

    return { tF, hiF, adjKind, hasTemp, hasRh, validRange, band };
  }, [unit, temp, rh]);

  const showC = unit === 'C';

  // Comparison chart — heat index at RH 40/60/80/100 for the current temperature.
  const chartRows = useMemo(() => {
    const hiAt = (rhV: number) => {
      const t = calc.tF;
      if (!isFinite(t)) return NaN;
      return (
        -42.379 +
        2.04901523 * t +
        10.14333127 * rhV -
        0.22475541 * t * rhV -
        0.00683783 * t * t -
        0.05481717 * rhV * rhV +
        0.00122874 * t * t * rhV +
        0.00085282 * t * rhV * rhV -
        0.00000199 * t * t * rhV * rhV
      );
    };
    return [40, 60, 80, 100].map((rhV) => ({
      label: `${rhV}% RH`,
      value: isFinite(hiAt(rhV)) ? Math.max(0, hiAt(rhV)) : 0,
      formatted: fmtTemp(hiAt(rhV), showC),
      color: Math.abs(rhV - rh) < 0.5 ? CHART_SIGNAL : CHART_INK,
    }));
  }, [calc, showC, rh]);

  const hiDisplay = fmtTemp(calc.hiF, showC);
  const riseDisplay = fmtDelta(isFinite(calc.hiF) ? calc.hiF - calc.tF : NaN, showC);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Heat Index Calculator"
      seoTitle="Heat Index Calculator"
      seoDescription="NWS Rothfusz heat index with humidity comparison bars and heat-risk bands."
      icon={Sun}
      statusNote="100% on-device"
      tagline="How hot it really feels when humidity piles on."
      features={[
        { icon: Sun, title: 'Full Rothfusz Regression', desc: 'All nine regression terms plus both official NWS corrections — the dry-air subtraction below 13% RH and the high-humidity addition above 85% RH — not a simplified lookup table.' },
        { icon: Thermometer, title: '°F ↔ °C Toggle', desc: 'Enter temperature in either scale; the math always runs in °F on the official scale and converts the answer back for display, including the risk-band cutoffs.' },
        { icon: Droplets, title: 'Humidity Sweep Bars', desc: 'See the heat index at 40%, 60%, 80%, and 100% RH for your temperature at once — a 95 °F day spans roughly 99 °F to 161 °F apparent across that range.' },
        { icon: Gauge, title: 'Five Risk Bands', desc: 'Normal through extreme-danger chips mirror NWS heat advisories, so you can line the result up with practice, work-rest, and outdoor-event rules at a glance.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Unit toggle */}
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Units</div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={unit === 'F' ? 'default' : 'secondary'}
                    className="h-9 text-xs font-semibold"
                    onClick={() => switchUnit('F')}
                  >°F</Button>
                  <Button
                    type="button"
                    variant={unit === 'C' ? 'default' : 'secondary'}
                    className="h-9 text-xs font-semibold"
                    onClick={() => switchUnit('C')}
                  >°C</Button>
                </div>
              </div>

              {/* Air temperature */}
              <div>
                <label htmlFor="hi-temp" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Air Temperature ({showC ? '°C' : '°F'})
                </label>
                <NumberInput
                  id="hi-temp"
                  type="number" inputMode="decimal" step="0.5"
                  value={temp}
                  onChange={(e) => setTemp(round1(parseFloat(e.target.value) || 0))}
                  className="h-11 text-sm"
                  placeholder={showC ? '35' : '95'}
                />
              </div>

              {/* Relative humidity */}
              <div>
                <label htmlFor="hi-rh" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Relative Humidity (%)
                </label>
                <NumberInput
                  id="hi-rh"
                  type="number" inputMode="decimal" step="1" min={0}
                  value={rh}
                  onChange={(e) => setRh(Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))}
                  className="h-11 text-sm"
                  placeholder="60"
                />
              </div>

              {/* Live stat cards */}
              <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Heat Index</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{hiDisplay}</div>
                  {calc.band ? (
                    <span className={`mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${calc.band.cls}`}>
                      {calc.band.label}
                    </span>
                  ) : (
                    <div className="text-[9px] text-muted-foreground/70">no valid input</div>
                  )}
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Apparent Rise</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{riseDisplay}</div>
                  <div className="text-[9px] text-muted-foreground/70">above air temp</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Air Temperature</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtTemp(calc.tF, showC)}</div>
                  <div className="text-[9px] text-muted-foreground/70">shaded reading</div>
                </div>
              </div>

              {/* Guards + notes */}
              {!calc.hasRh ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-700 dark:text-red-400">
                  Relative humidity must be between 0% and 100% — enter a value in range to compute the heat index.
                </div>
              ) : !calc.validRange ? (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-[12px] leading-relaxed text-amber-700 dark:text-amber-400">
                  The NWS Rothfusz regression is officially applied at 80 °F (27 °C) and above with 40%+ RH — the value shown is a reference extrapolation outside that range.
                </div>
              ) : (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  At <span className="font-bold text-foreground">{temp}°{showC ? 'C' : 'F'}</span> and{' '}
                  <span className="font-bold text-foreground">{rh}% RH</span>, the air feels{' '}
                  <span className="font-bold text-signal">{hiDisplay}</span> — <span className="font-bold text-foreground">{riseDisplay}</span> hotter than the thermometer reads
                  {calc.adjKind === 'dry' ? ' (NWS dry-air correction applied).' : calc.adjKind === 'humid' ? ' (NWS high-humidity correction applied).' : '.'}
                  {' '}The heat index assumes shade and light wind — direct sun can add up to 15°.
                </p>
              )}
            </div>
          </div>

          {/* RIGHT — live comparison chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Heat Index by Humidity</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={`Heat index at 40, 60, 80 and 100 percent relative humidity for air temperature ${fmtTemp(calc.tF, showC)}`}
                rows={chartRows}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Apparent temperature at 40–100% RH for the same {fmtTemp(calc.tF, showC)} air — moisture, not just heat, drives heat illness. Your current RH is highlighted.
            </p>
          </div>
        </div>
      }
    />
  );
}
