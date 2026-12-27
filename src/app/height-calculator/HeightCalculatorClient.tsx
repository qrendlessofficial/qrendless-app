'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel, CompareBars, CHART_INK, CHART_PRIMARY, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Maximize2, Ruler, Users, Scale } from '@/components/shared/sprite-icons';

/**
 * Height Calculator — mid-parental child height prediction, pure JS on-device.
 *
 * mid  = (motherIn + fatherIn) / 2
 * pred = mid + 2.5 (boy) | mid − 2.5 (girl)   [inches]
 * range = pred ± 2 in
 * delta = pred − currentChildHeight (optional)
 * Unit toggle: 1 in = 2.54 cm exactly; heights stored in the active unit
 * and converted once when toggling, so inputs never double-convert.
 */

interface Props {
  faqs: { q: string; a: string }[];
}

const IN_TO_CM = 2.54;

function r1(n: number): number {
  return Math.round(n * 10) / 10;
}

function fmtNum(n: number, d = 1): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d }).format(n);
}

/** 69.5 → 5′9.5″ (imperial) */
function fmtFtIn(inches: number): string {
  if (!isFinite(inches) || isNaN(inches)) return '—';
  let ft = Math.floor(inches / 12);
  let rem = Math.round((inches - ft * 12) * 2) / 2;
  if (rem >= 12) {
    ft += 1;
    rem = 0;
  }
  const remStr = rem % 1 === 0 ? rem.toFixed(0) : rem.toFixed(1);
  return `${ft}′${remStr}″`;
}

const HOW_IT_WORKS = [
  { icon: Ruler, title: '1. Enter both parents’ heights', desc: 'Type the mother’s and father’s heights in inches or centimetres — the unit toggle converts everything at 2.54 cm per inch.' },
  { icon: Users, title: '2. Choose boy or girl', desc: 'The formula adds 2.5 in for boys and subtracts 2.5 in for girls, splitting the average adult height gap between the sexes.' },
  { icon: Scale, title: '3. Add current height (optional)', desc: 'Include your child’s age and height to see growth remaining versus the prediction and the ±2 in typical range.' },
];

export default function HeightCalculatorClient({ faqs }: Props) {
  // Heights stored in the ACTIVE display unit (in or cm); converted on toggle.
  const [motherH, setMotherH] = useState<number>(64);
  const [fatherH, setFatherH] = useState<number>(70);
  const [sex, setSex] = useState<string>('boy');
  const [age, setAge] = useState<number>(8);
  const [curH, setCurH] = useState<number>(50);
  const [units, setUnits] = useState<'imperial' | 'metric'>('imperial');

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const toggleUnits = () => {
    if (units === 'imperial') {
      setMotherH((v) => r1(v * IN_TO_CM));
      setFatherH((v) => r1(v * IN_TO_CM));
      setCurH((v) => (v > 0 ? r1(v * IN_TO_CM) : v));
      setUnits('metric');
    } else {
      setMotherH((v) => r1(v / IN_TO_CM));
      setFatherH((v) => r1(v / IN_TO_CM));
      setCurH((v) => (v > 0 ? r1(v / IN_TO_CM) : v));
      setUnits('imperial');
    }
  };

  const calc = useMemo(() => {
    const toIn = (v: number) => (units === 'metric' ? v / IN_TO_CM : v);
    const mIn = toIn(motherH);
    const fIn = toIn(fatherH);
    const ok = mIn > 0 && mIn < 120 && fIn > 0 && fIn < 120 && isFinite(mIn + fIn);
    if (!ok) return null;
    const mid = (mIn + fIn) / 2;
    const pred = sex === 'boy' ? mid + 2.5 : mid - 2.5;
    const curIn = curH > 0 ? toIn(curH) : null;
    const delta = curIn !== null ? pred - curIn : null;
    return { mid, pred, lo: pred - 2, hi: pred + 2, delta, mIn, fIn };
  }, [motherH, fatherH, sex, curH, units]);

  const lenLabel = units === 'metric' ? 'cm' : 'in';
  const toDisp = (inches: number): number => (units === 'metric' ? r1(inches * IN_TO_CM) : r1(inches));
  const fmtHeight = (inches: number): string =>
    units === 'metric' ? `${fmtNum(inches * IN_TO_CM)} cm` : `${fmtFtIn(inches)} (${fmtNum(inches)} in)`;

  const unitBtn = (u: 'imperial' | 'metric', label: string) => (
    <Button
      type="button"
      variant={units === u ? 'default' : 'secondary'}
      aria-pressed={units === u}
      className="h-9 text-xs font-semibold"
      onClick={() => units !== u && toggleUnits()}
    >
      {label}
    </Button>
  );

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Height Calculator"
      seoTitle="Height Calculator"
      seoDescription="Free height calculator. Predict a child's adult height from both parents' heights with the mid-parental formula (±2.5 in sex adjustment, ±2 in range) in inches or cm."
      icon={Maximize2}
      statusNote="100% on-device"
      tagline="Mid-parental prediction with a ±2 in typical range."
      features={[
        { icon: Maximize2, title: 'Mid-Parental Formula', desc: 'The paediatric standard: parents’ average height ±2.5 in by sex. For a 64 in mother and 70 in father, a boy predicts to 69.5 in and a girl to 64.5 in.' },
        { icon: Ruler, title: 'Imperial + Metric Toggle', desc: 'Switch inches and centimetres freely — all inputs convert at exactly 2.54 cm per inch, so a 177.8 cm father is the same 70 in prediction either way.' },
        { icon: Users, title: 'Boy / Girl Adjustment', desc: 'Boys shift up 2.5 in toward the male mean, girls down 2.5 in toward the female mean — the sex split of the roughly 5 in average adult gap.' },
        { icon: Scale, title: 'Current vs Predicted', desc: 'Add your child’s current height (and age for context) and the tool shows growth remaining against the prediction — instantly updated as they measure taller.' },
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
                  {unitBtn('imperial', 'Imperial (in)')}
                  {unitBtn('metric', 'Metric (cm)')}
                </div>
              </div>

              {/* Parents' heights */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="hc-mother" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Mother’s Height ({lenLabel})</label>
                  <NumberInput id="hc-mother" type="number" inputMode="decimal" step="0.5" min={0} value={motherH || ''} onChange={(e) => setMotherH(parseNum(e.target.value))} className="h-11 text-sm" placeholder="64" />
                </div>
                <div>
                  <label htmlFor="hc-father" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Father’s Height ({lenLabel})</label>
                  <NumberInput id="hc-father" type="number" inputMode="decimal" step="0.5" min={0} value={fatherH || ''} onChange={(e) => setFatherH(parseNum(e.target.value))} className="h-11 text-sm" placeholder="70" />
                </div>
              </div>

              {/* Sex */}
              <div>
                <label htmlFor="hc-sex" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Child’s Sex</label>
                <Select value={sex} onValueChange={setSex}>
                  <SelectTrigger id="hc-sex" className="h-11 w-full text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="boy">Boy — midpoint + 2.5 in</SelectItem>
                    <SelectItem value="girl">Girl — midpoint − 2.5 in</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Optional current child */}
              <div className="rounded-lg border border-border/60 bg-muted/30 p-3.5">
                <div className="mb-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Current Child (Optional)</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="hc-age" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Age (years)</label>
                    <NumberInput id="hc-age" type="number" inputMode="numeric" step="1" min={0} value={age || ''} onChange={(e) => setAge(parseNum(e.target.value))} className="h-11 text-sm" placeholder="8" />
                  </div>
                  <div>
                    <label htmlFor="hc-cur" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Height ({lenLabel})</label>
                    <NumberInput id="hc-cur" type="number" inputMode="decimal" step="0.5" min={0} value={curH || ''} onChange={(e) => setCurH(parseNum(e.target.value))} className="h-11 text-sm" placeholder="50" />
                  </div>
                </div>
              </div>

              {/* Results / invalid state */}
              {calc ? (
                <>
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Predicted Adult</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtHeight(calc.pred)}</div>
                      <div className="text-[9px] text-muted-foreground/70">range {fmtNum(toDisp(calc.lo))}–{fmtNum(toDisp(calc.hi))} {lenLabel}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Mid-Parental Mid</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtNum(toDisp(calc.mid))} {lenLabel}</div>
                      <div className="text-[9px] text-muted-foreground/70">(mother + father) ÷ 2</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Growth Remaining</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                        {calc.delta !== null ? `${fmtNum(toDisp(calc.delta))} ${lenLabel}` : '—'}
                      </div>
                      <div className="text-[9px] text-muted-foreground/70">{calc.delta !== null && curH > 0 ? `vs ${fmtNum(curH)} ${lenLabel} now` : 'add current height'}</div>
                    </div>
                  </div>

                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Parents averaging <span className="font-bold text-foreground">{fmtNum(toDisp(calc.mid))} {lenLabel}</span> predict a{' '}
                    <span className="font-bold text-foreground">{sex === 'boy' ? 'boy' : 'girl'}</span> at{' '}
                    <span className="font-bold text-signal">{fmtHeight(calc.pred)}</span>, typically within{' '}
                    <span className="font-bold text-foreground">±2 {lenLabel}</span> ({fmtNum(toDisp(calc.lo))}–{fmtNum(toDisp(calc.hi))} {lenLabel}).
                    {calc.delta !== null && curH > 0 && age > 0 ? (
                      <> At age <span className="font-bold text-foreground">{fmtNum(age, 0)}</span> and {fmtNum(curH)} {lenLabel}, roughly{' '}
                      <span className="font-bold text-foreground">{fmtNum(toDisp(calc.delta))} {lenLabel}</span> of growth remains — most of it in the adolescent spurt.</>
                    ) : (
                      <> Add current height and age to see growth remaining.</>
                    )}
                  </p>
                </>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                    Enter both parents’ heights greater than zero (under 120 in / 305 cm) to see a prediction. The child’s current height and age are optional.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — live chart */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc ? (
                <CompareBars
                  ariaLabel={`Bar chart comparing mother at ${fmtNum(toDisp(calc.mIn))}, father at ${fmtNum(toDisp(calc.fIn))} and predicted adult height at ${fmtNum(toDisp(calc.pred))} ${lenLabel}`}
                  rows={[
                    { label: `Mother — ${lenLabel}`, value: toDisp(calc.mIn), formatted: fmtNum(toDisp(calc.mIn)), color: CHART_PRIMARY },
                    { label: `Father — ${lenLabel}`, value: toDisp(calc.fIn), formatted: fmtNum(toDisp(calc.fIn)), color: CHART_INK },
                    { label: 'Predicted — child', value: toDisp(calc.pred), formatted: fmtNum(toDisp(calc.pred)), color: CHART_SIGNAL },
                  ]}
                />
              ) : (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Users className="mx-auto mb-2 h-6 w-6 text-muted-foreground/50" />
                  <p className="text-[12px] text-muted-foreground">Enter both parents’ heights to compare them against the prediction.</p>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the prediction sits near the taller parent for boys and the shorter for girls, inside the ±2 in statistical band.
            </p>
          </div>
        </div>
      }
    />
  );
}
