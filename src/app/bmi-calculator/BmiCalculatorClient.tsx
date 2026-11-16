'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { StarButton } from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Card, CardContent } from '@/components/ui/card';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { GaugeScale, ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import {
  Scale,
  Star,
  Zap,
  HeartPulse,
  ArrowRight,
  Calculator,
  Ruler,
  Activity,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));


const FEATURE_CARDS = [
        { icon: Scale, title: 'Metric & Imperial', desc: 'Toggle between metric (cm + kg) and imperial (ft + in + lb). The formula switches automatically: BMI = kg/m² or 703 × lb/in².' },
        { icon: HeartPulse, title: 'Color-Coded Category', desc: 'Your BMI is mapped to a WHO category — underweight, normal, overweight, or obese — with color coding and a visual scale bar showing where you sit.' },
        { icon: Zap, title: 'Live Results', desc: 'BMI and category update instantly as you type. No buttons to press, no waiting. Switch units without losing your numbers.' },
        { icon: Star, title: 'Healthy Weight Range', desc: 'For your exact height, the calculator shows the weight range that falls in the healthy BMI 18.5–24.9 band — your target zone for normal weight.' },
      ];

const HOW_IT_WORKS = [
  {
    icon: Ruler,
    title: "1. Enter Your Height",
    desc: "Type your height in centimeters (metric) or feet + inches (imperial). The calculator converts automatically.",
  },
  {
    icon: Scale,
    title: "2. Enter Your Weight",
    desc: "Type your weight in kilograms (metric) or pounds (imperial). Switch between unit systems any time.",
  },
  {
    icon: HeartPulse,
    title: "3. See Your BMI",
    desc: "Your BMI appears instantly along with the WHO category \u2014 underweight, normal, overweight, or obese.",
  },
];

const FAQ_ITEMS = [
        { q: 'What is BMI?', a: 'Body Mass Index (BMI) is a number derived from your height and weight. It gives a rough indication of whether you are underweight, normal weight, overweight, or obese. The WHO defines categories: underweight < 18.5, normal 18.5–24.9, overweight 25–29.9, obese ≥ 30.' },
        { q: 'How is BMI calculated?', a: 'In metric: BMI = weight(kg) ÷ height(m)². In imperial: BMI = 703 × weight(lb) ÷ height(in)². The 703 constant converts imperial units to match the metric scale. Both formulas produce the same BMI value.' },
        { q: 'Is BMI accurate?', a: 'BMI is a population-level screening tool, not a body-composition measurement. It does not distinguish muscle from fat, so very muscular athletes may classify as overweight or obese despite low body fat. Always consult a clinician for individual assessment.' },
        { q: 'What is the healthy weight range for my height?', a: 'The calculator displays the weight range corresponding to BMI 18.5–24.9 for the exact height you entered. Falling inside this range puts you in the normal-weight category — but body composition, age, and muscle mass also matter.' },
        { q: 'Does the calculator store my data?', a: 'No. All math runs in your browser. Your height and weight are never uploaded, logged, or sent to any server. No signup, no cookies, no tracking.' },
      ];



/**
 * BMI Calculator — metric or imperial.
 *
 * Formula:
 *   Metric:   BMI = weight(kg) / height(m)²
 *   Imperial: BMI = 703 × weight(lb) / height(in)²
 *
 * Categories (WHO):
 *   < 18.5      Underweight
 *   18.5–24.9   Normal
 *   25.0–29.9   Overweight
 *   ≥ 30.0      Obese
 *
 * Healthy weight range for a given height uses BMI 18.5–24.9.
 * 100% browser-based — pure JS math.
 */

type Unit = 'metric' | 'imperial';

function classifyBmi(bmi: number): { label: string; color: string; bg: string; range: string } {
  if (bmi < 18.5) return { label: 'Underweight', color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20', range: '< 18.5' };
  if (bmi < 25) return { label: 'Normal weight', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', range: '18.5 – 24.9' };
  if (bmi < 30) return { label: 'Overweight', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', range: '25.0 – 29.9' };
  return { label: 'Obese', color: 'text-red-500', bg: 'bg-red-500/10 border-red-500/20', range: '≥ 30.0' };
}

function parseNum(s: string): number {
  if (!s.trim()) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

function fmt(n: number, decimals = 1): string {
  if (!Number.isFinite(n)) return '—';
  return Number(n.toFixed(decimals)).toLocaleString(undefined, { maximumFractionDigits: decimals });
}

export default function BmiCalculatorClient() {
  const [unit, setUnit] = useState<Unit>('metric');

  // Metric
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');

  // Imperial
  const [heightFt, setHeightFt] = useState('');
  const [heightIn, setHeightIn] = useState('');
  const [weightLb, setWeightLb] = useState('');

  const { bmi, heightM, heightInTotal } = useMemo(() => {
    if (unit === 'metric') {
      const hCm = parseNum(heightCm);
      const wKg = parseNum(weightKg);
      if (Number.isNaN(hCm) || Number.isNaN(wKg) || hCm <= 0 || wKg <= 0) {
        return { bmi: NaN, heightM: NaN, heightInTotal: NaN };
      }
      const hM = hCm / 100;
      return { bmi: wKg / (hM * hM), heightM: hM, heightInTotal: hCm / 2.54 };
    } else {
      const hFt = parseNum(heightFt);
      const hIn = parseNum(heightIn);
      const wLb = parseNum(weightLb);
      if (Number.isNaN(hFt) || Number.isNaN(wLb) || hFt < 0 || wLb <= 0) {
        return { bmi: NaN, heightM: NaN, heightInTotal: NaN };
      }
      const totalIn = hFt * 12 + (Number.isNaN(hIn) ? 0 : hIn);
      if (totalIn <= 0) return { bmi: NaN, heightM: NaN, heightInTotal: NaN };
      return { bmi: (703 * wLb) / (totalIn * totalIn), heightM: totalIn * 0.0254, heightInTotal: totalIn };
    }
  }, [unit, heightCm, weightKg, heightFt, heightIn, weightLb]);

  const hasResult = Number.isFinite(bmi);
  const category = hasResult ? classifyBmi(bmi) : null;

  // Healthy weight range for the entered height.
  const healthyRange = useMemo(() => {
    if (!Number.isFinite(heightM) && !Number.isFinite(heightInTotal)) return null;
    if (unit === 'metric' && Number.isFinite(heightM)) {
      const h2 = heightM * heightM;
      return { low: 18.5 * h2, high: 24.9 * h2, unitLabel: 'kg' };
    }
    if (unit === 'imperial' && Number.isFinite(heightInTotal)) {
      const h2 = heightInTotal * heightInTotal;
      return { low: (18.5 * h2) / 703, high: (24.9 * h2) / 703, unitLabel: 'lb' };
    }
    return null;
  }, [unit, heightM, heightInTotal]);

  const inputCls = 'h-11 text-sm';

  return (
  <ContentPageShell>
    <div className="flex min-h-dvh flex-col">

        <section className="qre-grid">
          <div className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 lg:px-8 xl:px-12 2xl:px-16">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
                            <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Activity className="h-5 w-5" /></div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">
                BMI Calculator
              </h1>
              </div>
              <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
                Calculate your Body Mass Index from height and weight. See your BMI category — underweight, normal, overweight, or obese — in metric or imperial units.
              </p>
              </div>
              <div className="mt-1 flex shrink-0 items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
                <StarButton />
              </div>
            </div>
          </div>
        </section>

        <section className="qre-grid scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="w-full">

              {/* Blueprint Bench tool area — controls left, live gauge right */}
              <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
                {/* LEFT — inputs + live results */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <div className="space-y-4">
                {/* Unit toggle */}
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Unit System</label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      onClick={() => setUnit('metric')}
                      className={`h-10 text-xs font-semibold ${unit === 'metric' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                    >Metric (cm · kg)</Button>
                    <Button
                      onClick={() => setUnit('imperial')}
                      className={`h-10 text-xs font-semibold ${unit === 'imperial' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                    >Imperial (ft·in · lb)</Button>
                  </div>
                </div>

                {/* Inputs */}
                {unit === 'metric' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Height</label>
                      <div className="relative">
                        <NumberInput type="number" inputMode="decimal" placeholder="170" value={heightCm} onChange={e => setHeightCm(e.target.value)} className={`${inputCls} pr-10`} />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold pointer-events-none">cm</span>
                      </div>
                    </div>
                    <div>
                      <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Weight</label>
                      <div className="relative">
                        <NumberInput type="number" inputMode="decimal" placeholder="65" value={weightKg} onChange={e => setWeightKg(e.target.value)} className={`${inputCls} pr-10`} />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold pointer-events-none">kg</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Height (ft)</label>
                      <div className="relative">
                        <NumberInput type="number" inputMode="decimal" placeholder="5" value={heightFt} onChange={e => setHeightFt(e.target.value)} className={`${inputCls} pr-10`} />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold pointer-events-none">ft</span>
                      </div>
                    </div>
                    <div>
                      <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Height (in)</label>
                      <div className="relative">
                        <NumberInput type="number" inputMode="decimal" placeholder="7" value={heightIn} onChange={e => setHeightIn(e.target.value)} className={`${inputCls} pr-10`} />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold pointer-events-none">in</span>
                      </div>
                    </div>
                    <div>
                      <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Weight</label>
                      <div className="relative">
                        <NumberInput type="number" inputMode="decimal" placeholder="150" value={weightLb} onChange={e => setWeightLb(e.target.value)} className={`${inputCls} pr-10`} />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold pointer-events-none">lb</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Live stat cards */}
                <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Your BMI</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{hasResult ? fmt(bmi, 1) : '—'}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Category</div>
                    <div className={`mt-0.5 inline-flex items-center gap-1.5 text-base sm:text-lg font-bold ${category ? category.color : 'text-foreground'}`}>
                      {category && <HeartPulse className="h-4 w-4" aria-hidden="true" />}
                      <span className="truncate">{category ? category.label : '—'}</span>
                    </div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Healthy Range</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                      {healthyRange ? `${fmt(healthyRange.low, 1)}–${fmt(healthyRange.high, 1)} ${healthyRange.unitLabel}` : '—'}
                    </div>
                  </div>
                </div>

                {/* Note */}
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  {hasResult && category ? (
                    <>
                      A BMI of <span className="font-bold text-signal">{fmt(bmi, 1)}</span> puts you in the{' '}
                      <span className="font-bold text-foreground">{category.label}</span> band ({category.range}).{' '}
                      {healthyRange && (
                        <>Healthy weight for your height: <span className="font-bold text-foreground">{fmt(healthyRange.low, 1)}–{fmt(healthyRange.high, 1)} {healthyRange.unitLabel}</span>.</>
                      )}
                    </>
                  ) : (
                    <span>Enter your height and weight to see your BMI, WHO category, and healthy weight range.</span>
                  )}
                </p>
                  </div>
                </div>

                {/* RIGHT — live BMI gauge */}
                <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
                  <ChartLabel>Live Breakdown</ChartLabel>
                  <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                  <GaugeScale
                    min={10}
                    max={45}
                    value={bmi}
                    zones={[
                      { to: 18.5, color: CHART_PRIMARY, label: 'Under' },
                      { to: 25, color: CHART_INK, label: 'Healthy' },
                      { to: 30, color: CHART_SIGNAL, label: 'Over' },
                      { to: 45, color: 'var(--destructive)', label: 'Obese' },
                    ]}
                    formatValue={(n) => fmt(n, 1)}
                    ariaLabel={hasResult ? `BMI scale showing ${fmt(bmi, 1)} — ${category?.label ?? ''}` : 'BMI scale — enter height and weight to plot your BMI'}
                  />
                  </div>
                  <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                    Updates live as you type — the marker tracks your BMI across the four WHO zones.
                  </p>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* More-in + Prev/Next — right after the tool (reference position) */}
        <section className="qre-grid">
          <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">
            <ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/bmi-calculator/" family="Calculators" />
          </div>
        </section>

                <ToolDemoImage src="/images/calculator-tools/bmi-calculator.webp" alt="Free online BMI calculator showing Body Mass Index from height and weight in metric or imperial units" ariaLabel="bmi calculator illustration" />

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Why Choose Us
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best BMI Calculator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Standard BMI formula kg/m². Metric and imperial units. Instant category classification. Pure JavaScript math.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{card.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                How It Works
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Calculate Your BMI in 3 Steps
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{step.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  FAQ
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Frequently Asked Questions
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about BMI and body composition.
                </p>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details
                    key={i}
                    className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors"
                  >
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Calculate Your BMI?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Metric and imperial units. WHO categories. Healthy weight range. No signup, no tracking.
            </p>

            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Calculator className="h-4 w-4" /> Open the Calculator
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
          </div>
        </section>

        <div className="mt-auto">
          <PremiumFooter />
        </div>
    </div>
  </ContentPageShell>
);

}
