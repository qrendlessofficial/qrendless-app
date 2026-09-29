'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Scale, Star, Zap, HeartPulse } from 'lucide-react';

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
    <GeneratorToolShell toolFirst={true}
      title="BMI Calculator"
      seoTitle="BMI Calculator"
      seoDescription="Free online BMI calculator. Metric or imperial. Enter height and weight to get your Body Mass Index, category (underweight/normal/overweight/obese), and healthy weight range. 100% browser-based, no signup."
      features={[
        { icon: Scale, title: 'Metric & Imperial', desc: 'Toggle between metric (cm + kg) and imperial (ft + in + lb). The formula switches automatically: BMI = kg/m² or 703 × lb/in².' },
        { icon: HeartPulse, title: 'Color-Coded Category', desc: 'Your BMI is mapped to a WHO category — underweight, normal, overweight, or obese — with color coding and a visual scale bar showing where you sit.' },
        { icon: Zap, title: 'Live Results', desc: 'BMI and category update instantly as you type. No buttons to press, no waiting. Switch units without losing your numbers.' },
        { icon: Star, title: 'Healthy Weight Range', desc: 'For your exact height, the calculator shows the weight range that falls in the healthy BMI 18.5–24.9 band — your target zone for normal weight.' },
      ]}
      faqs={[
        { q: 'What is BMI?', a: 'Body Mass Index (BMI) is a number derived from your height and weight. It gives a rough indication of whether you are underweight, normal weight, overweight, or obese. The WHO defines categories: underweight < 18.5, normal 18.5–24.9, overweight 25–29.9, obese ≥ 30.' },
        { q: 'How is BMI calculated?', a: 'In metric: BMI = weight(kg) ÷ height(m)². In imperial: BMI = 703 × weight(lb) ÷ height(in)². The 703 constant converts imperial units to match the metric scale. Both formulas produce the same BMI value.' },
        { q: 'Is BMI accurate?', a: 'BMI is a population-level screening tool, not a body-composition measurement. It does not distinguish muscle from fat, so very muscular athletes may classify as overweight or obese despite low body fat. Always consult a clinician for individual assessment.' },
        { q: 'What is the healthy weight range for my height?', a: 'The calculator displays the weight range corresponding to BMI 18.5–24.9 for the exact height you entered. Falling inside this range puts you in the normal-weight category — but body composition, age, and muscle mass also matter.' },
        { q: 'Does the calculator store my data?', a: 'No. All math runs in your browser. Your height and weight are never uploaded, logged, or sent to any server. No signup, no cookies, no tracking.' },
      ]}
      toolArea={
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
                  <Input type="number" inputMode="decimal" placeholder="170" value={heightCm} onChange={e => setHeightCm(e.target.value)} className={`${inputCls} pr-10`} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold pointer-events-none">cm</span>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Weight</label>
                <div className="relative">
                  <Input type="number" inputMode="decimal" placeholder="65" value={weightKg} onChange={e => setWeightKg(e.target.value)} className={`${inputCls} pr-10`} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold pointer-events-none">kg</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Height (ft)</label>
                <div className="relative">
                  <Input type="number" inputMode="decimal" placeholder="5" value={heightFt} onChange={e => setHeightFt(e.target.value)} className={`${inputCls} pr-10`} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold pointer-events-none">ft</span>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Height (in)</label>
                <div className="relative">
                  <Input type="number" inputMode="decimal" placeholder="7" value={heightIn} onChange={e => setHeightIn(e.target.value)} className={`${inputCls} pr-10`} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold pointer-events-none">in</span>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Weight</label>
                <div className="relative">
                  <Input type="number" inputMode="decimal" placeholder="150" value={weightLb} onChange={e => setWeightLb(e.target.value)} className={`${inputCls} pr-10`} />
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
      }
    />
  );
}
