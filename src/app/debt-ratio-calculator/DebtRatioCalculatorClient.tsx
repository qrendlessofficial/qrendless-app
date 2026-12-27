'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { Scale, Home, CreditCard, Gauge } from '@/components/shared/sprite-icons';

/**
 * Debt-to-Income Ratio Calculator — lender bands for both ratios.
 *
 * front = housing payment ÷ gross monthly income × 100
 * back  = (housing + all other debt payments) ÷ gross monthly income × 100
 * Front bands: <28 excellent · 28-31 good · 31-36 fair · >36 high
 * Back bands:  <36 excellent · 36-43 acceptable · 43-50 stretch · ≥50 declined
 */

interface Props { faqs: { q: string; a: string }[] }

function fmtUSD2(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function frontBand(pct: number): { label: string; tone: 'good' | 'warn' | 'bad' } {
  if (pct < 28) return { label: 'Excellent', tone: 'good' };
  if (pct < 31) return { label: 'Good', tone: 'good' };
  if (pct < 36) return { label: 'Fair', tone: 'warn' };
  return { label: 'High', tone: 'bad' };
}

function backBand(pct: number): { label: string; tone: 'good' | 'warn' | 'bad' } {
  if (pct < 36) return { label: 'Excellent', tone: 'good' };
  if (pct < 43) return { label: 'Acceptable', tone: 'warn' };
  if (pct < 50) return { label: 'Stretch', tone: 'bad' };
  return { label: 'Declined', tone: 'bad' };
}

const BAND_TONE: Record<'good' | 'warn' | 'bad', string> = {
  good: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  warn: 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  bad: 'border-red-500/40 bg-red-500/10 text-red-500',
};

const HOW_IT_WORKS = [
  { icon: Home, title: '1. Enter Gross Monthly Income', desc: 'Before-tax income from all sources a lender would count — salary, bonuses, self-employment net, rental income.' },
  { icon: CreditCard, title: '2. List Every Monthly Payment', desc: 'The full housing payment (PITI + HOA) plus car, credit card minimums, and other loans — the same lines an underwriter pulls from your credit report.' },
  { icon: Gauge, title: '3. Read Both Ratios', desc: 'Front-end and back-end percentages appear with their lender classification and the exact monthly paydown needed to hit a target band.' },
];

export default function DebtRatioCalculatorClient({ faqs }: Props) {
  const [income, setIncome] = useState<number>(8000);
  const [housing, setHousing] = useState<number>(2200);
  const [car, setCar] = useState<number>(400);
  const [cc, setCc] = useState<number>(150);
  const [otherLoans, setOtherLoans] = useState<number>(300);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    if (income <= 0) return null;
    const otherDebts = car + cc + otherLoans;
    const totalDebt = housing + otherDebts;
    const front = housing / income * 100;
    const back = totalDebt / income * 100;
    const backExcess = totalDebt - income * 0.36;
    const frontExcess = housing - income * 0.28;
    return { otherDebts, totalDebt, front, back, backExcess, frontExcess, fb: frontBand(front), bb: backBand(back) };
  }, [income, housing, car, cc, otherLoans]);

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Debt-to-Income Ratio Calculator"
      seoTitle="Debt-to-Income Ratio Calculator"
      seoDescription="Computes front-end and back-end DTI from gross income and every monthly payment, classifies each against lender bands, and sizes the paydown needed to reach 28/36."
      icon={Scale}
      statusNote="100% on-device"
      tagline="The two numbers an underwriter checks first — with the classification and the fix."
      features={[
        { icon: Gauge, title: 'Both Ratios, One Screen', desc: 'Front-end (housing ÷ income) and back-end (all debt ÷ income) computed side by side — the two figures on every mortgage pre-approval worksheet.' },
        { icon: Scale, title: 'Lender Classification Bands', desc: 'Each ratio is labeled against the bands lenders actually use: excellent, good/fair, stretch, or declined at 50%+ — no guessing what your number means.' },
        { icon: CreditCard, title: 'Exact Paydown Target', desc: 'If you are over 28/36, the tool reports the precise monthly payment reduction needed — not advice to "lower your debt".' },
        { icon: Home, title: 'Full Housing Payment Logic', desc: 'The housing input covers P&I plus tax, insurance, and HOA — matching how underwriters read PITIA, not just the loan payment.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dti-income" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Gross Monthly Income ($)</label>
                  <NumberInput id="dti-income" type="number" inputMode="decimal" min={0} value={income || ''} onChange={(e) => setIncome(Math.max(0, parseNum(e.target.value)))} className="h-11 text-sm" placeholder="8000" />
                </div>
                <div>
                  <label htmlFor="dti-housing" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Housing Payment Total ($)</label>
                  <NumberInput id="dti-housing" type="number" inputMode="decimal" min={0} value={housing || ''} onChange={(e) => setHousing(Math.max(0, parseNum(e.target.value)))} className="h-11 text-sm" placeholder="2200" />
                  <p className="mt-1 text-[9px] text-muted-foreground/70">mortgage/rent + tax + ins + HOA</p>
                </div>
                <div>
                  <label htmlFor="dti-car" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Car Payment ($)</label>
                  <NumberInput id="dti-car" type="number" inputMode="decimal" min={0} value={car || ''} onChange={(e) => setCar(Math.max(0, parseNum(e.target.value)))} className="h-11 text-sm" placeholder="400" />
                </div>
                <div>
                  <label htmlFor="dti-cc" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Credit Card Minimums ($)</label>
                  <NumberInput id="dti-cc" type="number" inputMode="decimal" min={0} value={cc || ''} onChange={(e) => setCc(Math.max(0, parseNum(e.target.value)))} className="h-11 text-sm" placeholder="150" />
                </div>
                <div>
                  <label htmlFor="dti-other" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Other Loans ($)</label>
                  <NumberInput id="dti-other" type="number" inputMode="decimal" min={0} value={otherLoans || ''} onChange={(e) => setOtherLoans(Math.max(0, parseNum(e.target.value)))} className="h-11 text-sm" placeholder="300" />
                </div>
              </div>

              {!calc && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Scale className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter your gross monthly income to compute both ratios.</p>
                </div>
              )}

              {calc && (
                <>
                  {/* Two big stat cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Front-End DTI</div>
                      <div className="text-3xl sm:text-4xl font-bold font-mono text-foreground leading-none tabular-nums">{calc.front.toFixed(1)}%</div>
                      <span className={`mt-2 inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${BAND_TONE[calc.fb.tone]}`}>{calc.fb.label}</span>
                      <div className="mt-1.5 text-[10px] text-muted-foreground">{fmtUSD2(housing)} housing ÷ {fmtUSD2(income)} income</div>
                    </div>
                    <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Back-End DTI</div>
                      <div className={`text-3xl sm:text-4xl font-bold font-mono leading-none tabular-nums ${calc.back >= 36 ? 'text-signal' : 'text-foreground'}`}>{calc.back.toFixed(1)}%</div>
                      <span className={`mt-2 inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${BAND_TONE[calc.bb.tone]}`}>{calc.bb.label}</span>
                      <div className="mt-1.5 text-[10px] text-muted-foreground">{fmtUSD2(calc.totalDebt)} all debt ÷ {fmtUSD2(income)} income</div>
                    </div>
                  </div>

                  {/* Guidance */}
                  {calc.backExcess > 0 ? (
                    <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-[12px] leading-relaxed text-red-500">
                      <span className="font-bold">Above the 36% conventional cap.</span> Freeing up{' '}
                      <span className="font-bold">{fmtUSD2(calc.backExcess)}/mo</span> of debt payments brings your back-end ratio to exactly 36%
                      {calc.frontExcess > 0 ? <> — your front-end is also {fmtUSD2(calc.frontExcess)}/mo over 28%.</> : <> while your front-end stays within 28%.</>}
                    </p>
                  ) : (
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      <span className="font-bold text-foreground">Under the 36% cap</span> by {fmtUSD2(Math.abs(calc.backExcess))}/mo of payments
                      {calc.frontExcess > 0 ? <> — but the front-end is <span className="font-bold text-signal">{fmtUSD2(calc.frontExcess)}/mo over 28%</span>, so housing (not other debt) is your binding constraint.</> : <> and the front-end is inside 28% — a conventional underwriter would consider both healthy.</>}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live comparison bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc ? (
                <CompareBars
                  ariaLabel={`Comparison of your ratios against lender caps: front-end ${calc.front.toFixed(1)} percent, back-end ${calc.back.toFixed(1)} percent, 28 percent front cap, 36 percent back cap`}
                  rows={[
                    { label: 'Your Front-End', value: calc.front, formatted: `${calc.front.toFixed(1)}%`, color: CHART_PRIMARY },
                    { label: 'Your Back-End', value: calc.back, formatted: `${calc.back.toFixed(1)}%`, color: CHART_SIGNAL },
                    { label: '28% Front Cap', value: 28, formatted: '28%', color: CHART_MUTED },
                    { label: '36% Back Cap', value: 36, formatted: '36%', color: CHART_INK },
                  ]}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter an income to plot both ratios against the 28/36 caps.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars put your two ratios directly against the 28% front-end and 36% back-end lender caps.
            </p>
          </div>
        </div>
      }
    />
  );
}
