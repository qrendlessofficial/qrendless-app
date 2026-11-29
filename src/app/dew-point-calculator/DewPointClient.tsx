'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Droplets, Thermometer, Cloud, Gauge } from '@/components/shared/sprite-icons';

/**
 * Dew Point Calculator — Magnus formula with Alduchov–Eskridge constants, pure JS:
 *   γ = ln(RH/100) + (a·T)/(b+T),  dew point = b·γ/(a−γ)   with a = 17.62, b = 243.12
 * Comfort bands (°C): <10 dry / 10–13 very comfortable / 13–16 comfortable /
 * 16–18 OK / 18–21 humid / 21–24 very humid / >24 oppressive.
 * °F inputs are converted to °C before the math and back for display.
 */

interface Props { faqs: { q: string; a: string }[] }

type Unit = 'C' | 'F';

const round1 = (n: number) => Math.round(n * 10) / 10;

const toDispC = (c: number, showF: boolean) => (showF ? c * 1.8 + 32 : c);
const fmtTemp = (c: number, showF: boolean) =>
  isFinite(c) ? `${toDispC(c, showF).toFixed(1)}°${showF ? 'F' : 'C'}` : '—';
const fmtDelta = (cDiff: number, showF: boolean) =>
  isFinite(cDiff) ? `${(showF ? cDiff * 1.8 : cDiff).toFixed(1)}°` : '—';

const B_DRY = 'border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-400';
const B_GREAT = 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400';
const B_COMFY = 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400';
const B_OK = 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400';
const B_HUMID = 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400';
const B_VHUMID = 'border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-400';
const B_OPPRESS = 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400';

const HOW_IT_WORKS = [
  { icon: Thermometer, title: '1. Enter Air Temperature', desc: 'The current ambient temperature in °C or °F — outdoors use the shaded reading for best accuracy.' },
  { icon: Droplets, title: '2. Add Relative Humidity', desc: 'RH% from a weather station or hygrometer; the Magnus math runs in °C internally either way.' },
  { icon: Gauge, title: '3. Read the Comfort Band', desc: 'The dew point lands in a dry-through-oppressive band, and the bars show how 40–95% RH would change it.' },
];

export default function DewPointClient({ faqs }: Props) {
  const [unit, setUnit] = useState<Unit>('C');
  const [temp, setTemp] = useState<number>(24); // value in the CURRENT unit
  const [rh, setRh] = useState<number>(65);

  const switchUnit = (u: Unit) => {
    if (u === unit) return;
    setUnit(u);
    setTemp((t) => round1(u === 'F' ? t * 1.8 + 32 : ((t - 32) * 5) / 9));
  };

  const calc = useMemo(() => {
    const tC = unit === 'C' ? temp : ((temp - 32) * 5) / 9;
    const hasT = isFinite(tC) && tC > -243.12;
    const hasRh = isFinite(rh) && rh > 0 && rh <= 100;

    const gamma = hasT && hasRh ? Math.log(rh / 100) + (17.62 * tC) / (243.12 + tC) : NaN;
    const dpC = isFinite(gamma) && 17.62 - gamma !== 0 ? (243.12 * gamma) / (17.62 - gamma) : NaN;

    let band: { label: string; cls: string } | null = null;
    if (isFinite(dpC)) {
      if (dpC < 10) band = { label: 'Dry', cls: B_DRY };
      else if (dpC < 13) band = { label: 'Very Comfortable', cls: B_GREAT };
      else if (dpC < 16) band = { label: 'Comfortable', cls: B_COMFY };
      else if (dpC < 18) band = { label: 'OK', cls: B_OK };
      else if (dpC < 21) band = { label: 'Humid', cls: B_HUMID };
      else if (dpC < 24) band = { label: 'Very Humid', cls: B_VHUMID };
      else band = { label: 'Oppressive', cls: B_OPPRESS };
    }

    return { tC, dpC, hasT, hasRh, band };
  }, [unit, temp, rh]);

  const showF = unit === 'F';

  // Comparison chart — dew point at RH 40/60/80/95 for the current temperature.
  // Bar length uses the positive temp−dew-point spread (always ≥ 0 physically),
  // while the formatted labels give the actual dew point at each humidity.
  const chartRows = useMemo(() => {
    const dpAt = (rhV: number) => {
      const t = calc.tC;
      if (!isFinite(t)) return NaN;
      const g = Math.log(rhV / 100) + (17.62 * t) / (243.12 + t);
      return (243.12 * g) / (17.62 - g);
    };
    return [40, 60, 80, 95].map((rhV) => {
      const dp = dpAt(rhV);
      return {
        label: `${rhV}% RH`,
        value: isFinite(dp) ? Math.max(0, calc.tC - dp) : 0,
        formatted: fmtTemp(dp, showF),
        color: Math.abs(rhV - rh) < 0.5 ? CHART_SIGNAL : CHART_INK,
      };
    });
  }, [calc, showF, rh]);

  const dpDisplay = fmtTemp(calc.dpC, showF);
  const spreadDisplay = fmtDelta(isFinite(calc.dpC) ? calc.tC - calc.dpC : NaN, showF);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Dew Point Calculator"
      seoTitle="Dew Point Calculator"
      seoDescription="Magnus-equation dew point with comfort bands and humidity comparison bars."
      icon={Droplets}
      statusNote="100% on-device"
      tagline="The moisture measure meteorologists actually trust."
      features={[
        { icon: Droplets, title: 'Magnus Equation', desc: 'Uses the Alduchov–Eskridge Magnus fit (a = 17.62, b = 243.12) — the same formulation weather services rely on, accurate to a few tenths of a degree from −40 °C to +50 °C.' },
        { icon: Thermometer, title: '°C ↔ °F Toggle', desc: 'Default °C like a meteo report, one tap to °F. Temperature converts in place and every band, bar, and spread re-renders in the chosen scale.' },
        { icon: Cloud, title: 'Seven Comfort Bands', desc: 'Dry, very comfortable, comfortable, OK, humid, very humid, oppressive — a finer ladder than most dew point charts, mapped directly from the °C value.' },
        { icon: Gauge, title: 'Spread & Fog Hint', desc: 'Shows the temperature − dew point spread too: when it drops under 3 °C, fog, dew, or condensation becomes likely — handy for greenhouses and cameras.' },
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
                    variant={unit === 'C' ? 'default' : 'secondary'}
                    className="h-9 text-xs font-semibold"
                    onClick={() => switchUnit('C')}
                  >°C</Button>
                  <Button
                    type="button"
                    variant={unit === 'F' ? 'default' : 'secondary'}
                    className="h-9 text-xs font-semibold"
                    onClick={() => switchUnit('F')}
                  >°F</Button>
                </div>
              </div>

              {/* Air temperature */}
              <div>
                <label htmlFor="dp-temp" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Air Temperature ({showF ? '°F' : '°C'})
                </label>
                <NumberInput
                  id="dp-temp"
                  type="number" inputMode="decimal" step="0.5"
                  value={temp}
                  onChange={(e) => setTemp(round1(parseFloat(e.target.value) || 0))}
                  className="h-11 text-sm"
                  placeholder={showF ? '75' : '24'}
                />
              </div>

              {/* Relative humidity */}
              <div>
                <label htmlFor="dp-rh" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Relative Humidity (%)
                </label>
                <NumberInput
                  id="dp-rh"
                  type="number" inputMode="decimal" step="1" min={0}
                  value={rh}
                  onChange={(e) => setRh(Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))}
                  className="h-11 text-sm"
                  placeholder="65"
                />
              </div>

              {/* Live stat cards */}
              <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Dew Point</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{dpDisplay}</div>
                  {calc.band ? (
                    <span className={`mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${calc.band.cls}`}>
                      {calc.band.label}
                    </span>
                  ) : (
                    <div className="text-[9px] text-muted-foreground/70">no valid input</div>
                  )}
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Spread</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{spreadDisplay}</div>
                  <div className="text-[9px] text-muted-foreground/70">temp − dew point</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Air Temperature</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtTemp(calc.tC, showF)}</div>
                  <div className="text-[9px] text-muted-foreground/70">at {rh}% RH</div>
                </div>
              </div>

              {/* Guards + notes */}
              {!calc.hasRh ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-700 dark:text-red-400">
                  Relative humidity must be greater than 0% and at most 100% — enter a value in range to compute the dew point.
                </div>
              ) : (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  Air at <span className="font-bold text-foreground">{fmtTemp(calc.tC, showF)}</span> and{' '}
                  <span className="font-bold text-foreground">{rh}% RH</span> must cool to{' '}
                  <span className="font-bold text-signal">{dpDisplay}</span> to reach saturation — a{' '}
                  <span className="font-bold text-foreground">{spreadDisplay}</span> spread
                  {isFinite(calc.dpC) && calc.tC - calc.dpC < 3 ? ', close enough for fog or dew to form.' : ' — plenty of headroom before condensation.'}
                </p>
              )}
            </div>
          </div>

          {/* RIGHT — live comparison chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Dew Point by Humidity</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel={`Dew point at 40, 60, 80 and 95 percent relative humidity for air temperature ${fmtTemp(calc.tC, showF)}`}
                rows={chartRows}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Labels give the actual dew point at each RH; bar length is the temperature−dew-point spread, so shorter bars mean air closer to saturation. Your current RH is highlighted.
            </p>
          </div>
        </div>
      }
    />
  );
}
