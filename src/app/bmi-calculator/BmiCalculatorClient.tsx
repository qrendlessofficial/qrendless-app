'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Card, CardContent } from '@/components/ui/card';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import {
  Scale,
  Star,
  Zap,
  HeartPulse,
  ArrowRight,
  Calculator,
  Ruler,
  Stethoscope,
  Dumbbell,
  Activity,
  ShieldCheck,
  ClipboardList,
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

const USE_CASES = [
  {
    icon: HeartPulse,
    name: "Personal Health Tracking",
    desc: "Track your BMI over time as you lose or gain weight \u2014 see whether you are moving toward the healthy range.",
  },
  {
    icon: Stethoscope,
    name: "Medical Checkups",
    desc: "Quick BMI screening at the doctor's office without opening an EHR \u2014 verify the patient's self-reported height and weight.",
  },
  {
    icon: Dumbbell,
    name: "Fitness & Nutrition Coaching",
    desc: "Trainers and dietitians compute BMI to set baseline goals and track progress with clients.",
  },
  {
    icon: Activity,
    name: "Weight-Loss Programs",
    desc: "Members of weight-loss programs check their BMI before joining and watch it drop week by week.",
  },
  {
    icon: ShieldCheck,
    name: "Insurance Underwriting",
    desc: "Health and life insurers use BMI as one factor in setting premiums and coverage eligibility.",
  },
  {
    icon: ClipboardList,
    name: "School & Sports Physicals",
    desc: "Coaches and school nurses compute BMI for sports physicals and health education classes.",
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

  // Position on the BMI scale (0–40 mapped to 0–100%).
  const scalePct = hasResult ? Math.min(100, Math.max(0, (bmi / 40) * 100)) : 0;
  const inputCls = 'h-11 text-sm';

  return (
  <ContentPageShell>
    <div className="flex min-h-dvh flex-col">

        <section className="qre-grid">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl">
              <span className="mb-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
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
          </div>
        </section>

        <section className="qre-grid scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">

              {/* Premium tool card — same rounded-[28px] shell as QR generator /
                  GeneratorToolShell landing pages (unified gold-standard UI) */}
              <Card className="rounded-[28px] border border-border bg-card shadow-[0_8px_30px_rgb(0,0,0,0.12)] ring-1 ring-black/[0.04] dark:ring-white/[0.04] overflow-hidden">
                <CardContent className="p-4 sm:p-6">
                  <div className="space-y-5">
                {/* Unit toggle */}
                <div>
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Unit System</label>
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
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Height</label>
                      <div className="relative">
                        <NumberInput type="number" inputMode="decimal" placeholder="170" value={heightCm} onChange={e => setHeightCm(e.target.value)} className={`${inputCls} pr-10`} />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold pointer-events-none">cm</span>
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Weight</label>
                      <div className="relative">
                        <NumberInput type="number" inputMode="decimal" placeholder="65" value={weightKg} onChange={e => setWeightKg(e.target.value)} className={`${inputCls} pr-10`} />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold pointer-events-none">kg</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Height (ft)</label>
                      <div className="relative">
                        <NumberInput type="number" inputMode="decimal" placeholder="5" value={heightFt} onChange={e => setHeightFt(e.target.value)} className={`${inputCls} pr-10`} />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold pointer-events-none">ft</span>
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Height (in)</label>
                      <div className="relative">
                        <NumberInput type="number" inputMode="decimal" placeholder="7" value={heightIn} onChange={e => setHeightIn(e.target.value)} className={`${inputCls} pr-10`} />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold pointer-events-none">in</span>
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Weight</label>
                      <div className="relative">
                        <NumberInput type="number" inputMode="decimal" placeholder="150" value={weightLb} onChange={e => setWeightLb(e.target.value)} className={`${inputCls} pr-10`} />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold pointer-events-none">lb</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Result */}
                <div className={`rounded-lg border p-4 text-center ${category ? category.bg : 'border-border/60 bg-muted/30'}`}>
                  <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Your BMI</div>
                  <div className="text-3xl sm:text-4xl font-bold font-mono text-foreground">
                    {hasResult ? fmt(bmi, 1) : '—'}
                  </div>
                  {category && (
                    <div className={`mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${category.color} bg-background/60`}>
                      <HeartPulse className="h-3.5 w-3.5" />
                      {category.label} <span className="font-normal opacity-70">(BMI {category.range})</span>
                    </div>
                  )}
                </div>

                {/* Scale bar */}
                {hasResult && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[9px] text-muted-foreground font-semibold">
                      <span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span>
                    </div>
                    <div className="relative h-3 rounded-full overflow-hidden bg-gradient-to-r from-blue-500/60 via-emerald-500/60 via-amber-500/60 to-red-500/60">
                      <div className="absolute top-1/2 -translate-y-1/2 w-1 h-5 bg-foreground rounded-full shadow" style={{ left: `${scalePct}%` }} />
                    </div>
                    <div className="flex justify-between text-[9px] text-muted-foreground">
                      <span className="text-blue-500">Under</span>
                      <span className="text-emerald-500">Normal</span>
                      <span className="text-amber-500">Over</span>
                      <span className="text-red-500">Obese</span>
                    </div>
                  </div>
                )}

                {/* Healthy weight range */}
                {healthyRange && (
                  <div className="rounded-lg border border-border/60 bg-muted/30 p-3">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Healthy Weight Range (BMI 18.5–24.9)</div>
                    <div className="text-sm font-bold text-foreground">
                      {fmt(healthyRange.low, 1)} – {fmt(healthyRange.high, 1)} {healthyRange.unitLabel}
                    </div>
                  </div>
                )}
              </div>
                </CardContent>
              </Card>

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

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Use Cases
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                BMI Calculation for Every Setting
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {USE_CASES.map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 shrink-0">
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{uc.name}</h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">
                            {uc.desc}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to bmi calculator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  BMI Calculator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about Body Mass Index, the WHO categories, BMI limitations, and how to interpret your result.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is a BMI Calculator?</h3>
                <p>A <strong>BMI calculator</strong> works out your Body Mass Index — a single number that estimates body fatness from your height and weight. The formula is <code>BMI = weight (kg) / height (m)²</code>. In imperial units it is <code>BMI = 703 × weight (lb) / height (in)²</code>. BMI is not a direct measure of body fat — it correlates with body fat in most adults but does not account for muscle mass, bone density, or body composition.</p>

                <h3>Why Use Our BMI Calculator?</h3>
                <p>Here is what makes this the right tool for BMI math:</p>
                <ul>
                  <li><strong>Metric and imperial</strong> — switch between cm/kg and ft-in/lb instantly.</li>
                  <li><strong>WHO categories</strong> — underweight, normal, overweight, obese class I/II/III.</li>
                  <li><strong>Healthy weight range</strong> — see the weight range that puts you in the normal BMI for your height.</li>
                  <li><strong>Precision</strong> — uses exact arithmetic, not lookup tables.</li>
                  <li><strong>Instant</strong> — the result updates as you type, no submit button.</li>
                  <li><strong>Private</strong> — your measurements never leave your browser.</li>
                </ul>

                <h3>How the BMI Formula Works</h3>
                <p>The metric formula is <code>BMI = weight (kg) / height (m) × height (m)</code>. The imperial formula is <code>BMI = 703 × weight (lb) / height (in) × height (in)</code>. The constant 703 converts lb/in² to kg/m² so both formulas produce the same number.</p>
                <p>Example: a person who is 175 cm tall and weighs 70 kg has BMI = 70 / (1.75 × 1.75) = 70 / 3.0625 = 22.86 — in the normal range.</p>

                <h3>WHO BMI Categories Explained</h3>
                <p>The World Health Organization classifies BMI into these ranges:</p>
                <ul>
                  <li><strong>Under 18.5</strong> — Underweight</li>
                  <li><strong>18.5 to 24.9</strong> — Normal weight</li>
                  <li><strong>25.0 to 29.9</strong> — Overweight</li>
                  <li><strong>30.0 to 34.9</strong> — Obese class I</li>
                  <li><strong>35.0 to 39.9</strong> — Obese class II</li>
                  <li><strong>40.0 and above</strong> — Obese class III</li>
                </ul>
                <p>These ranges are for adults 20 and older. Children and teens use BMI-for-age percentiles, not the adult cutoffs.</p>

                <h3>Who Uses a BMI Calculator?</h3>
                <p>Many people compute BMI every day:</p>
                <ul>
                  <li><strong>Adults tracking health</strong> — keep an eye on whether their weight is in the healthy range.</li>
                  <li><strong>Doctors and nurses</strong> — quick BMI screen during checkups without opening an EHR system.</li>
                  <li><strong>Dietitians and trainers</strong> — set baseline goals and track client progress.</li>
                  <li><strong>Weight-loss program members</strong> — see their BMI drop week by week.</li>
                  <li><strong>Insurance underwriters</strong> — BMI is one factor in setting premiums and coverage.</li>
                  <li><strong>Researchers</strong> — compute BMI for population health studies.</li>
                </ul>

                <h3>BMI Limitations: What It Misses</h3>
                <p>BMI is a screening tool, not a diagnostic. It does not measure body fat directly and has well-known limitations:</p>
                <ul>
                  <li><strong>Muscle mass</strong> — bodybuilders and athletes often have high BMI but low body fat. Muscle is denser than fat.</li>
                  <li><strong>Bone density</strong> — people with heavy frames may have higher BMI without excess fat.</li>
                  <li><strong>Body composition</strong> — BMI cannot distinguish fat from lean tissue or where fat is stored (visceral vs subcutaneous).</li>
                  <li><strong>Age and sex</strong> — women and older adults naturally carry more body fat at the same BMI.</li>
                  <li><strong>Race and ethnicity</strong> — BMI cutoffs were based on European populations; some ethnic groups have different disease risk at the same BMI.</li>
                </ul>
                <p>For a fuller picture, pair BMI with waist circumference, body fat percentage, and a blood panel.</p>

                <h3>Tips for Accurate BMI Results</h3>
                <ol>
                  <li>Measure height in the morning — you are tallest then, before spinal discs compress.</li>
                  <li>Weigh yourself on the same scale, at the same time of day, in similar clothing.</li>
                  <li>For imperial units, multiply feet by 12 and add inches for total inches (e.g. 5'10" = 70 in).</li>
                  <li>Round to one decimal place — BMI does not need more precision than that.</li>
                  <li>If you are pregnant, breastfeeding, or an athlete, BMI may not be a useful metric for you.</li>
                </ol>

                <h3>Frequently Asked Questions About BMI</h3>
                <p><strong>Is BMI accurate?</strong> — It correlates with body fat for most adults but does not measure body fat directly. Use it as a screening tool, not a diagnosis.</p>
                <p><strong>What BMI is healthy?</strong> — The WHO says 18.5-24.9 is normal. Below 18.5 is underweight; 25-29.9 is overweight; 30+ is obese.</p>
                <p><strong>Can BMI be wrong for athletes?</strong> — Yes. Muscle weighs more than fat per unit volume, so heavily muscled athletes often read as overweight or obese despite low body fat.</p>
                <p><strong>What about children?</strong> — Children and teens use BMI-for-age percentiles, not the adult cutoffs. A child's BMI of 22 might be normal or overweight depending on age and sex.</p>

                <h3>BMI vs Body Fat Percentage</h3>
                <p>BMI estimates body fat from height and weight. Body fat percentage measures fat directly. Methods to measure body fat include:</p>
                <ul>
                  <li><strong>Skinfold calipers</strong> — pinch tests at 3-7 sites; accurate if done by a trained technician.</li>
                  <li><strong>Bioelectrical impedance (BIA)</strong> — bathroom-scale-style devices; convenient but sensitive to hydration.</li>
                  <li><strong>DEXA scan</strong> — X-ray body composition; the gold standard but costs $50-150 per scan.</li>
                  <li><strong>Hydrostatic weighing</strong> — water displacement; very accurate but impractical for daily use.</li>
                  <li><strong>Navy tape measure</strong> — uses neck, waist, and hip measurements; free and reasonably accurate.</li>
                </ul>

                <h3>Ready to Calculate Your BMI?</h3>
                <p>Enter your height and weight above to see your BMI and WHO category instantly. <a href="#tool">Jump back to the calculator above ↑</a></p>
              </article>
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
