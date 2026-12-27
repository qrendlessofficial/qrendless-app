'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Cloud, Thermometer, Gauge, Scale } from '@/components/shared/sprite-icons';

/**
 * Wind Chill Calculator — official NWS/OSC equation (in effect since 2001), pure JS:
 *   WC(°F) = 35.74 + 0.6215·T − 35.75·V^0.16 + 0.4275·T·V^0.16
 * Valid for T ≤ 50 °F and V ≥ 3 mph; °C/km-h inputs are converted before use.
 * Frostbite tiers per NWS guidance: 0 to −19 caution, −19 to −35 ≈ 30 min,
 * −35 to −60 ≈ 10 min, below −60 ≈ 5 min (−28 °F ≈ 15 min inside the 30-min band).
 */

interface Props { faqs: { q: string; a: string }[] }

type Unit = 'F' | 'C';

const round1 = (n: number) => Math.round(n * 10) / 10;

// Module-level display helpers (stable identity — React-compiler safe).
const toDisp = (f: number, showC: boolean) => (showC ? (f - 32) * (5 / 9) : f);
const fmtTemp = (f: number, showC: boolean) =>
  isFinite(f) ? `${toDisp(f, showC).toFixed(1)}°${showC ? 'C' : 'F'}` : '—';
const fmtDelta = (fDiff: number, showC: boolean) =>
  isFinite(fDiff) ? `${(showC ? fDiff * (5 / 9) : fDiff).toFixed(1)}°` : '—';

const TIER_NONE = 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400';
const TIER_CAUTION = 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400';
const TIER_FROST30 = 'border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-400';
const TIER_FROST10 = 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400';
const TIER_FROST5 = 'border-red-500/40 bg-red-500/20 text-red-700 dark:text-red-300';

const HOW_IT_WORKS = [
  { icon: Thermometer, title: '1. Set Units', desc: 'Pick °F/mph or °C/km-h — temperature and wind speed convert in place, no re-entry needed.' },
  { icon: Gauge, title: '2. Enter Temp + Wind', desc: 'Use the measured air temperature (not a forecast feels-like) and a steady wind speed — gusts overstate the chill.' },
  { icon: Scale, title: '3. Read Risk + Frostbite', desc: 'The feels-like value updates live with a frostbite risk chip and comparison bars at 5, 10, 20, and 30 mph.' },
];

export default function WindChillClient({ faqs }: Props) {
  const [unit, setUnit] = useState<Unit>('F');
  const [temp, setTemp] = useState<number>(30); // value in the CURRENT unit
  const [wind, setWind] = useState<number>(20); // mph in F mode, km/h in C mode

  const switchUnit = (u: Unit) => {
    if (u === unit) return;
    setUnit(u);
    setTemp((t) => round1(u === 'C' ? ((t - 32) * 5) / 9 : (t * 9) / 5 + 32));
    setWind((w) => round1(u === 'C' ? w * 1.609344 : w / 1.609344));
  };

  const calc = useMemo(() => {
    const tF = unit === 'F' ? temp : temp * 1.8 + 32;
    const vMph = unit === 'F' ? wind : wind / 1.609344;
    const hasTemp = isFinite(tF);
    const hasWind = isFinite(vMph) && vMph > 0;
    const vPow = hasWind ? Math.pow(vMph, 0.16) : NaN;
    const wcF =
      hasTemp && hasWind
        ? 35.74 + 0.6215 * tF - 35.75 * vPow + 0.4275 * tF * vPow
        : NaN;
    const windTooLow = hasWind && vMph < 3;
    const tempAboveRange = hasTemp && tF > 50;

    let tier: { label: string; cls: string } | null = null;
    if (isFinite(wcF)) {
      if (wcF > 0) tier = { label: 'No risk', cls: TIER_NONE };
      else if (wcF > -19) tier = { label: 'Caution', cls: TIER_CAUTION };
      else if (wcF > -35) tier = { label: 'Frostbite ~30 min', cls: TIER_FROST30 };
      else if (wcF > -60) tier = { label: 'Frostbite ~10 min', cls: TIER_FROST10 };
      else tier = { label: 'Frostbite ~5 min', cls: TIER_FROST5 };
    }

    return { tF, vMph, wcF, hasTemp, hasWind, windTooLow, tempAboveRange, tier };
  }, [unit, temp, wind]);

  const showC = unit === 'C';
  const windUnitLabel = showC ? 'km/h' : 'mph';

  // Comparison chart — wind chill at 5/10/20/30 mph for the current temperature.
  // Bar length uses the positive drop below calm air (CompareBars clamps negatives).
  const chartRows = useMemo(() => {
    return [5, 10, 20, 30].map((v) => {
      const p = Math.pow(v, 0.16);
      const w = 35.74 + 0.6215 * calc.tF - 35.75 * p + 0.4275 * calc.tF * p;
      return {
        label: `${v} mph`,
        value: isFinite(w) ? Math.max(0, calc.tF - w) : 0,
        formatted: fmtTemp(w, showC),
        color: Math.abs(v - calc.vMph) < 0.5 ? CHART_SIGNAL : CHART_INK,
      };
    });
  }, [calc, showC]);

  const wcDisplay = fmtTemp(calc.wcF, showC);
  const dropDisplay = fmtDelta(isFinite(calc.wcF) ? calc.tF - calc.wcF : NaN, showC);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Wind Chill Calculator"
      seoTitle="Wind Chill Calculator"
      seoDescription="Official NWS wind chill formula with frostbite risk timing and °F/°C support."
      icon={Cloud}
      statusNote="100% on-device"
      tagline="Feels-like temperature and frostbite timing from temp + wind."
      features={[
        { icon: Cloud, title: 'Official NWS Equation', desc: 'Uses the exact 2001 NWS/OSC formula — WC = 35.74 + 0.6215T − 35.75V^0.16 + 0.4275TV^0.16 — the same one behind the weather.gov wind chill chart.' },
        { icon: Thermometer, title: 'Instant °F ↔ °C', desc: 'Switch between °F with mph and °C with km/h. The air temperature and wind speed convert in place so a reading never gets lost mid-comparison.' },
        { icon: Gauge, title: 'Frostbite Risk Chip', desc: 'A live tier chip — no risk, caution, ~30 min, ~10 min, or ~5 min to frostbite — follows NWS wind-chill exposure guidance as you edit the inputs.' },
        { icon: Scale, title: '5–30 mph Comparison', desc: 'See wind chill at 5, 10, 20, and 30 mph for your temperature at once, so you know whether doubling the wind actually changes what you wear.' },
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
                  >°F / mph</Button>
                  <Button
                    type="button"
                    variant={unit === 'C' ? 'default' : 'secondary'}
                    className="h-9 text-xs font-semibold"
                    onClick={() => switchUnit('C')}
                  >°C / km/h</Button>
                </div>
              </div>

              {/* Air temperature */}
              <div>
                <label htmlFor="wc-temp" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Air Temperature ({showC ? '°C' : '°F'})
                </label>
                <NumberInput
                  id="wc-temp"
                  type="number" inputMode="decimal" step="0.5"
                  value={temp}
                  onChange={(e) => setTemp(round1(parseFloat(e.target.value) || 0))}
                  className="h-11 text-sm"
                  placeholder={showC ? '-1.0' : '30'}
                />
              </div>

              {/* Wind speed */}
              <div>
                <label htmlFor="wc-wind" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Wind Speed ({windUnitLabel})
                </label>
                <NumberInput
                  id="wc-wind"
                  type="number" inputMode="decimal" step="1" min={0}
                  value={wind}
                  onChange={(e) => setWind(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="h-11 text-sm"
                  placeholder="20"
                />
              </div>

              {/* Live stat cards */}
              <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Wind Chill</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{wcDisplay}</div>
                  {calc.tier ? (
                    <span className={`mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${calc.tier.cls}`}>
                      {calc.tier.label}
                    </span>
                  ) : (
                    <div className="text-[9px] text-muted-foreground/70">no valid input</div>
                  )}
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Colder Than Calm</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{dropDisplay}</div>
                  <div className="text-[9px] text-muted-foreground/70">vs still air</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Calm-Air Temp</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtTemp(calc.tF, showC)}</div>
                  <div className="text-[9px] text-muted-foreground/70">thermometer reading</div>
                </div>
              </div>

              {/* Range guards + notes */}
              {!calc.hasWind ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-700 dark:text-red-400">
                  Wind chill needs a wind speed above zero — the NWS formula starts at 3 mph (4.8 km/h).
                </div>
              ) : calc.windTooLow ? (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-[12px] leading-relaxed text-amber-700 dark:text-amber-400">
                  Wind chill is officially defined only for winds of 3 mph (4.8 km/h) and above — treat the value shown as an extrapolation, and rely on the calm-air temperature instead.
                </div>
              ) : calc.tempAboveRange ? (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-[12px] leading-relaxed text-amber-700 dark:text-amber-400">
                  Above 50 °F (10 °C) the official NWS wind chill table ends — the value shown is a mathematical extension; for warm weather use the heat index instead.
                </div>
              ) : (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  At <span className="font-bold text-foreground">{temp}°{showC ? 'C' : 'F'}</span> with{' '}
                  <span className="font-bold text-foreground">{wind} {windUnitLabel}</span> winds, exposed skin feels like{' '}
                  <span className="font-bold text-signal">{wcDisplay}</span> — <span className="font-bold text-foreground">{dropDisplay}</span> colder than calm air.
                  NWS frostbite guidance: ~30 min near −19 °F, ~15 min near −28 °F.
                </p>
              )}
            </div>
          </div>

          {/* RIGHT — live comparison chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Wind Chill by Wind Speed</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={`Wind chill at 5, 10, 20 and 30 mph for air temperature ${fmtTemp(calc.tF, showC)}`}
                rows={chartRows}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Labels give the actual wind chill at each speed; bar length shows how far the wind pulls the feels-like reading below the{' '}
              {fmtTemp(calc.tF, showC)} calm-air temperature. Your current wind is highlighted.
            </p>
          </div>
        </div>
      }
    />
  );
}
