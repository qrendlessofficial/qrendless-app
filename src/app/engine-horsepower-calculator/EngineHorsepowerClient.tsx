'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Wrench, Car, Gauge, TrendingUp } from '@/components/shared/sprite-icons';

/**
 * Engine Horsepower from drag-strip results — standard racer formulas, pure JS:
 *   Hale quarter-mile ET:  HP = weight / (ET / 5.825)^3
 *   Hale eighth-mile ET:   HP = weight / (ET8 / 3.839)^3
 *   Fox trap speed:        HP = weight × (mph / 234)^3
 * All three are crank-hp estimates; the spread between them is the error bar.
 */

interface Props { faqs: { q: string; a: string }[] }

const fmtHP = (n: number) => (isFinite(n) && n > 0 ? n.toFixed(1) : '—');
const parseNum = (s: string): number => {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
};

const HOW_IT_WORKS = [
  { icon: Car, title: '1. Weigh the Car', desc: 'Use race weight — vehicle plus driver plus fuel. 3,400 lb is a typical loaded street coupe; scale cars often list curb weight only.' },
  { icon: Gauge, title: '2. Enter the Slip', desc: 'Quarter-mile ET, eighth-mile ET, or trap speed — any one is enough, and all three estimates update live as you type.' },
  { icon: TrendingUp, title: '3. Compare the Spread', desc: 'The ET-based and speed-based numbers bracket real crank hp; a big gap usually points to launch, traction, or gearing rather than a bad formula.' },
];

export default function EngineHorsepowerClient({ faqs }: Props) {
  const [weight, setWeight] = useState<number>(3400);
  const [quarterEt, setQuarterEt] = useState<number>(13.5);
  const [trapMph, setTrapMph] = useState<number>(98);
  const [eighthEt, setEighthEt] = useState<number>(8.7);

  const calc = useMemo(() => {
    const hasW = weight > 0;
    const hpEt = hasW && quarterEt > 0 ? weight / Math.pow(quarterEt / 5.825, 3) : NaN;
    const hpTrap = hasW && trapMph > 0 ? weight * Math.pow(trapMph / 234, 3) : NaN;
    const hpEighth = hasW && eighthEt > 0 ? weight / Math.pow(eighthEt / 3.839, 3) : NaN;
    const vals = [hpEt, hpTrap, hpEighth].filter((v) => isFinite(v) && v > 0);
    const low = vals.length ? Math.min(...vals) : NaN;
    const high = vals.length ? Math.max(...vals) : NaN;
    return { hpEt, hpTrap, hpEighth, low, high };
  }, [weight, quarterEt, trapMph, eighthEt]);

  const chartRows = useMemo(() => {
    const rows = [
      { label: '¼-Mile ET', value: calc.hpEt, formatted: fmtHP(calc.hpEt), color: CHART_SIGNAL },
      { label: 'Trap Speed', value: calc.hpTrap, formatted: fmtHP(calc.hpTrap), color: CHART_INK },
      { label: '⅛-Mile ET', value: calc.hpEighth, formatted: fmtHP(calc.hpEighth), color: CHART_INK },
    ];
    return rows.map((r) => ({ ...r, value: isFinite(r.value) && r.value > 0 ? r.value : 0 }));
  }, [calc]);

  const anyValid = isFinite(calc.hpEt) || isFinite(calc.hpTrap) || isFinite(calc.hpEighth);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Engine Horsepower Calculator"
      seoTitle="Engine Horsepower Calculator"
      seoDescription="Crank-hp estimates from quarter-mile ET, eighth-mile ET, and trap speed."
      icon={Wrench}
      statusNote="100% on-device"
      tagline="Crank-hp estimates from your own time slips."
      features={[
        { icon: Wrench, title: 'Three Racer Formulas', desc: 'Hale\'s quarter-mile (ET/5.825), Hale\'s eighth-mile (ET/3.839), and Fox\'s trap-speed (mph/234) estimates from one weight + slip entry — all computed live.' },
        { icon: Car, title: 'Street-Car Defaults', desc: 'Loads with 3,400 lb, a 13.5-second quarter, and 98 mph trap speed — a typical modern V8 coupe — so the first render already shows a realistic spread.' },
        { icon: Gauge, title: 'Diagnostic Spread', desc: 'A low trap number relative to ET points to traction or launch; a good trap with a soft ET points to gearing or driver ET — the gap itself tells a story.' },
        { icon: TrendingUp, title: 'Build Verification', desc: 'Check whether a claimed build genuinely pulls its claimed power before you buy parts, book a dyno session, or commit to a race class.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Weight */}
              <div>
                <label htmlFor="ehp-weight" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">
                  Vehicle Weight (lb) — with driver + fuel
                </label>
                <NumberInput
                  id="ehp-weight" type="number" inputMode="numeric" step="50" min={0}
                  value={weight} onChange={(e) => setWeight(parseNum(e.target.value))}
                  className="h-11 text-sm" placeholder="3400"
                />
              </div>

              {/* ET + trap inputs */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="ehp-et" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">¼-Mile ET (s)</label>
                  <NumberInput
                    id="ehp-et" type="number" inputMode="decimal" step="0.1" min={0}
                    value={quarterEt} onChange={(e) => setQuarterEt(parseNum(e.target.value))}
                    className="h-11 text-sm" placeholder="13.5"
                  />
                </div>
                <div>
                  <label htmlFor="ehp-trap" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Trap Speed (mph)</label>
                  <NumberInput
                    id="ehp-trap" type="number" inputMode="decimal" step="1" min={0}
                    value={trapMph} onChange={(e) => setTrapMph(parseNum(e.target.value))}
                    className="h-11 text-sm" placeholder="98"
                  />
                </div>
                <div>
                  <label htmlFor="ehp-et8" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">⅛-Mile ET (s)</label>
                  <NumberInput
                    id="ehp-et8" type="number" inputMode="decimal" step="0.1" min={0}
                    value={eighthEt} onChange={(e) => setEighthEt(parseNum(e.target.value))}
                    className="h-11 text-sm" placeholder="8.7"
                  />
                </div>
              </div>

              {/* Live stat cards */}
              <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">¼-Mile ET HP</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtHP(calc.hpEt)}</div>
                  <div className="text-[9px] text-muted-foreground/70">Hale · (ET/5.825)³</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Trap-Speed HP</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtHP(calc.hpTrap)}</div>
                  <div className="text-[9px] text-muted-foreground/70">Fox · (mph/234)³</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">⅛-Mile ET HP</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtHP(calc.hpEighth)}</div>
                  <div className="text-[9px] text-muted-foreground/70">Hale · (ET/3.839)³</div>
                </div>
              </div>

              {/* Guards + notes */}
              {!anyValid ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] leading-relaxed text-red-700 dark:text-red-400">
                  Enter a positive vehicle weight plus at least one timing figure — ET or trap speed — to get an estimate.
                </div>
              ) : (
                <>
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    A <span className="font-bold text-foreground">{weight} lb</span> car running{' '}
                    <span className="font-bold text-foreground">{quarterEt} s</span> at{' '}
                    <span className="font-bold text-foreground">{trapMph} mph</span> makes roughly{' '}
                    <span className="font-bold text-signal">{fmtHP(calc.low)}–{fmtHP(calc.high)} crank hp</span> by the standard racer formulas — a sanity check, not a dyno sheet.
                  </p>
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    These are the standard racer formulas (Hale ET, Fox trap speed) — estimates only. Traction, gearing, drivetrain loss, altitude, and weather all move real numbers; a chassis dyno typically shows 10–15% less than crank hp.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live comparison chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>HP Estimates: ET vs Trap Speed</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <CompareBars
                ariaLabel="Horsepower estimated from quarter-mile ET, trap speed, and eighth-mile ET"
                rows={chartRows}
              />
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              The quarter-mile ET method is highlighted; when the trap-speed bar sits far below it, launch and traction — not power — are costing you ET.
            </p>
          </div>
        </div>
      }
    />
  );
}
