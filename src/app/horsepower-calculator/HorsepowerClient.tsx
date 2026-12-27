'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Settings, Zap, Gauge, Sigma } from '@/components/shared/sprite-icons';

/**
 * Horsepower Calculator, pure JS — three physical routes to the same unit:
 *   (a) HP = torque(lb-ft) × RPM / 5252            (33,000 ft·lb/min ÷ 2π)
 *   (b) HP = force(lb) × velocity(ft/s) / 550      ≡ force × mph / 375
 *   (c) HP = kW / 0.7457                           (mechanical hp = 745.7 W)
 * Conversions: kW = hp × 0.7457 · PS = kW / 0.7355 · ft·lb/s = hp × 550.
 */

interface Props { faqs: { q: string; a: string }[] }

type Mode = 'torque' | 'force' | 'watts';

const fmtHP = (n: number) => (isFinite(n) && n > 0 ? n.toFixed(1) : '—');
const fmtKw = (n: number) => (isFinite(n) && n > 0 ? n.toFixed(1) : '—');
const fmtFtLbs = (n: number) =>
  isFinite(n) && n > 0 ? new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n) : '—';
const parseNum = (s: string): number => {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
};

const HOW_IT_WORKS = [
  { icon: Settings, title: '1. Pick a Route to Power', desc: 'Torque + RPM for engines, force + velocity for pulling problems, or watts for electric motors — all three run live at once.' },
  { icon: Zap, title: '2. Enter What You Know', desc: 'The defaults (300 lb-ft at 5,500 rpm) already resolve; swap in your own dyno, nameplate, or drawbar figures.' },
  { icon: Sigma, title: '3. Compare Units', desc: 'Read mechanical hp, metric PS, kW, and ft·lb/s side by side, with bars comparing all three methods at once.' },
];

export default function HorsepowerClient({ faqs }: Props) {
  const [mode, setMode] = useState<Mode>('torque');
  const [torque, setTorque] = useState<number>(300);
  const [rpm, setRpm] = useState<number>(5500);
  const [force, setForce] = useState<number>(800);
  const [mph, setMph] = useState<number>(60);
  const [kw, setKw] = useState<number>(150);

  const calc = useMemo(() => {
    const hpT = torque > 0 && rpm > 0 ? (torque * rpm) / 5252 : NaN;
    const vFtps = mph > 0 ? mph * 1.4666667 : NaN; // 60 mph = 88 ft/s
    const hpF = force > 0 && mph > 0 ? (force * vFtps) / 550 : NaN; // ≡ force × mph / 375
    const hpW = kw > 0 ? kw / 0.7457 : NaN;
    const active = mode === 'torque' ? hpT : mode === 'force' ? hpF : hpW;
    const kwOut = isFinite(active) ? active * 0.7457 : NaN;
    const ps = isFinite(kwOut) && kwOut > 0 ? kwOut / 0.7355 : NaN;
    const ftlbs = isFinite(active) ? active * 550 : NaN;
    return { hpT, hpF, hpW, vFtps, active, kwOut, ps, ftlbs };
  }, [mode, torque, rpm, force, mph, kw]);

  const chartRows = useMemo(() => {
    const rows = [
      { label: 'Torque × RPM', value: calc.hpT, formatted: fmtHP(calc.hpT), color: CHART_INK },
      { label: 'Force × Speed', value: calc.hpF, formatted: fmtHP(calc.hpF), color: CHART_INK },
      { label: 'Electrical (kW)', value: calc.hpW, formatted: fmtHP(calc.hpW), color: CHART_INK },
    ];
    const idx = mode === 'torque' ? 0 : mode === 'force' ? 1 : 2;
    return rows.map((r, i) => (i === idx ? { ...r, color: CHART_SIGNAL } : r));
  }, [calc, mode]);

  const modeHelp =
    mode === 'torque'
      ? 'HP = torque × RPM ÷ 5,252 — horsepower and lb-ft are always numerically equal at 5,252 rpm, where dyno curves cross.'
      : mode === 'force'
        ? 'HP = force × speed(ft/s) ÷ 550, identical to force × mph ÷ 375 (60 mph = 88 ft/s) — the drawbar/tractive formula.'
        : 'HP = kW ÷ 0.7457 and metric PS = kW ÷ 0.7355 — PS reads about 1.4% higher than mechanical hp for the same machine.';

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Horsepower Calculator"
      seoTitle="Horsepower Calculator"
      seoDescription="Horsepower from torque×RPM, force×speed, or kW — with PS, kW, and ft-lb/s conversions."
      icon={Settings}
      statusNote="100% on-device"
      tagline="Horsepower from torque, tractive force, or electrical power."
      features={[
        { icon: Settings, title: 'Three Physics Routes', desc: 'Torque × RPM ÷ 5252 for engines, force × velocity ÷ 550 for drawbar and winch loads, and kW ÷ 0.7457 for electric nameplates — every route computed live, side by side.' },
        { icon: Zap, title: 'Unit Cross-Check', desc: 'Shows hp, metric PS, kW, and ft·lb/s at once — a 201.2 hp result is also 203.9 PS, 150.0 kW, and 110,634 ft·lb/s, so spec sheets translate instantly.' },
        { icon: Gauge, title: '5,252 rpm Crossover', desc: 'The torque method surfaces the famous dyno identity: below 5,252 rpm lb-ft beats hp, above it hp wins — useful sanity check for any dyno sheet you read.' },
        { icon: Sigma, title: 'Realistic Defaults', desc: 'Loads with a 300 lb-ft / 5,500 rpm V8 (314.2 hp), an 800 lb pull at 60 mph (128 hp), and a 150 kW motor (201.2 hp) so every mode shows a real answer immediately.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Mode select */}
              <div>
                <label htmlFor="hp-mode" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Calculation Mode
                </label>
                <Select value={mode} onValueChange={(v) => setMode(v as Mode)}>
                  <SelectTrigger id="hp-mode" className="h-11 text-sm">
                    <SelectValue placeholder="Choose a method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="torque">Torque + RPM</SelectItem>
                    <SelectItem value="force">Force + Velocity</SelectItem>
                    <SelectItem value="watts">Watts (kW)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{modeHelp}</p>
              </div>

              {/* Inputs per mode */}
              {mode === 'torque' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="hp-torque" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Torque (lb-ft)</label>
                    <NumberInput
                      id="hp-torque" type="number" inputMode="decimal" step="10" min={0}
                      value={torque} onChange={(e) => setTorque(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="300"
                    />
                  </div>
                  <div>
                    <label htmlFor="hp-rpm" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Engine Speed (RPM)</label>
                    <NumberInput
                      id="hp-rpm" type="number" inputMode="numeric" step="100" min={0}
                      value={rpm} onChange={(e) => setRpm(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="5500"
                    />
                  </div>
                </div>
              ) : mode === 'force' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="hp-force" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Force (lb)</label>
                    <NumberInput
                      id="hp-force" type="number" inputMode="decimal" step="10" min={0}
                      value={force} onChange={(e) => setForce(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="800"
                    />
                  </div>
                  <div>
                    <label htmlFor="hp-mph" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Speed (mph)</label>
                    <NumberInput
                      id="hp-mph" type="number" inputMode="decimal" step="1" min={0}
                      value={mph} onChange={(e) => setMph(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="60"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label htmlFor="hp-kw" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Power (kW)</label>
                  <NumberInput
                    id="hp-kw" type="number" inputMode="decimal" step="5" min={0}
                    value={kw} onChange={(e) => setKw(parseNum(e.target.value))}
                    className="h-11 text-sm" placeholder="150"
                  />
                </div>
              )}

              {/* Live stat cards */}
              <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Horsepower</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtHP(calc.active)}</div>
                  <div className="text-[9px] text-muted-foreground/70">mechanical (745.7 W)</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Kilowatts</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtKw(calc.kwOut)}</div>
                  <div className="text-[9px] text-muted-foreground/70">hp × 0.7457</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Metric PS</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtKw(calc.ps)}</div>
                  <div className="text-[9px] text-muted-foreground/70">kW ÷ 0.7355</div>
                </div>
              </div>

              {/* Guards + notes */}
              {isFinite(calc.active) ? (
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  {mode === 'torque' ? (
                    <>
                      <span className="font-bold text-foreground">{torque} lb-ft</span> at{' '}
                      <span className="font-bold text-foreground">{rpm} rpm</span> ={' '}
                      <span className="font-bold text-signal">{fmtHP(calc.active)} hp</span> ={' '}
                      <span className="font-bold text-foreground">{fmtFtLbs(calc.ftlbs)} ft·lb/s</span>.
                    </>
                  ) : mode === 'force' ? (
                    <>
                      <span className="font-bold text-foreground">{force} lb</span> of pull at{' '}
                      <span className="font-bold text-foreground">{mph} mph</span> ({fmtKw(calc.vFtps)} ft/s) ={' '}
                      <span className="font-bold text-signal">{fmtHP(calc.active)} hp</span> ={' '}
                      <span className="font-bold text-foreground">{fmtFtLbs(calc.ftlbs)} ft·lb/s</span>.
                    </>
                  ) : (
                    <>
                      <span className="font-bold text-foreground">{kw} kW</span> ={' '}
                      <span className="font-bold text-signal">{fmtHP(calc.active)} hp</span> ={' '}
                      <span className="font-bold text-foreground">{fmtKw(calc.ps)} PS</span> ={' '}
                      <span className="font-bold text-foreground">{fmtFtLbs(calc.ftlbs)} ft·lb/s</span>.
                    </>
                  )}
                </p>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-700 dark:text-red-400">
                  Enter positive values for the selected mode — power divides by speed, revs, or watts, so zero gives no answer.
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — live comparison chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Horsepower by Method</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel="Horsepower computed by the torque, force-velocity, and electrical methods"
                rows={chartRows}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              All three routes run at once — your selected mode is highlighted, so a motor nameplate and an engine dyno sheet can be compared on one scale.
            </p>
          </div>
        </div>
      }
    />
  );
}
