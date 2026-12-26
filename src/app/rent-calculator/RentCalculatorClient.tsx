'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY, CHART_MUTED } from '@/components/shared/ToolCharts';
import { Building2, Wallet, Scale, Receipt } from '@/components/shared/sprite-icons';

/**
 * Rent Calculator — rent-to-income budgeting.
 *
 * maxRent    = gross monthly income × targetPct / 100
 * maxAnnual  = maxRent × 12
 * takeHome   ≈ gross × 0.75 (stated assumption)
 * needs50    = takeHome × 50%   (50/30/20 rule)
 * warn when (maxRent + monthlyDebt) > gross income × 40%
 */

interface Props { faqs: { q: string; a: string }[] }

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(n);
}

function fmtUSD2(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

const HOW_IT_WORKS = [
  { icon: Wallet, title: '1. Enter Gross Monthly Income', desc: 'Your income before tax — the same figure a landlord or screening service will verify on pay stubs.' },
  { icon: Scale, title: '2. Pick a Rent-to-Income Target', desc: 'Use the presets (25/30/35%) or the slider. 30% is the classic benchmark; 25% is aggressive saving, 35-40% reflects expensive metros.' },
  { icon: Receipt, title: '3. Check the 50/30/20 Split', desc: 'See how your rent fits into the needs bucket of a 50/30/20 take-home budget, plus a warning if rent + debts crosses the 40% screening line.' },
];

export default function RentCalculatorClient({ faqs }: Props) {
  const [income, setIncome] = useState<number>(6000);
  const [pct, setPct] = useState<number>(30);
  const [debt, setDebt] = useState<number>(0);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    if (income <= 0 || pct <= 0) return null;
    const maxRent = income * (pct / 100);
    const maxAnnual = maxRent * 12;
    const takeHome = income * 0.75;
    const needs50 = takeHome * 0.5;
    const wants30 = takeHome * 0.3;
    const savings20 = takeHome * 0.2;
    const rentPlusDebt = maxRent + debt;
    const dti40Cap = income * 0.4;
    const overBy = rentPlusDebt - dti40Cap;
    return { maxRent, maxAnnual, takeHome, needs50, wants30, savings20, rentPlusDebt, dti40Cap, overBy };
  }, [income, pct, debt]);

  const presets = [25, 30, 35];

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Rent Calculator"
      seoTitle="Rent Calculator"
      seoDescription="Work out the maximum monthly rent your income supports at any rent-to-income target, with a 50/30/20 take-home breakdown and a 40% DTI screening check."
      icon={Building2}
      statusNote="100% on-device"
      tagline="How much rent your income supports — by percent, by 50/30/20, and by landlord screening."
      features={[
        { icon: Scale, title: 'Any Rent-to-Income Target', desc: 'Slider from 20-40% plus one-tap 25/30/35 presets. The 30% default matches the classic budgeting benchmark; screeners often allow up to 33-40%.' },
        { icon: Receipt, title: '50/30/20 Take-Home View', desc: 'Estimates take-home at 75% of gross and shows the 50% needs bucket, 30% wants, and 20% savings — so you see what rent leaves behind.' },
        { icon: Building2, title: 'Landlord DTI Screening Check', desc: 'Compares rent plus your debt payments against 40% of gross income and reports the exact dollar overage before a screening service does.' },
        { icon: Wallet, title: 'Monthly and Annual Figures', desc: 'Shows max monthly rent and the annual commitment side by side — useful for comparing against lease terms or a moving budget.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div>
                <label htmlFor="rent-income" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Gross Monthly Income ($)</label>
                <NumberInput id="rent-income" type="number" inputMode="decimal" min={0} value={income || ''} onChange={(e) => setIncome(parseNum(e.target.value))} className="h-11 text-sm" placeholder="6000" />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="rent-pct" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Target Rent-to-Income</label>
                  <span className="text-sm font-bold text-foreground tabular-nums">{pct}%</span>
                </div>
                <Slider id="rent-pct" value={[pct]} min={20} max={40} step={1} onValueChange={(v) => setPct(v[0] ?? 30)} aria-label="Target rent-to-income percent" />
                <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>20%</span><span>30%</span><span>40%</span></div>
              </div>

              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">Quick Presets</div>
                <div className="grid grid-cols-3 gap-2">
                  {presets.map((p) => (
                    <Button key={p} type="button" variant={pct === p ? 'default' : 'secondary'} className="h-9 text-xs font-semibold" onClick={() => setPct(p)}>{p}%</Button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="rent-debt" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Other Monthly Debt Payments ($)</label>
                <NumberInput id="rent-debt" type="number" inputMode="decimal" min={0} value={debt || ''} onChange={(e) => setDebt(Math.max(0, parseNum(e.target.value)))} className="h-11 text-sm" placeholder="0" />
              </div>

              {!calc && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Building2 className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter your monthly income to see the rent budget it supports.</p>
                </div>
              )}

              {calc && (
                <>
                  {/* Primary display */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Max Monthly Rent at {pct}%</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none tabular-nums">{fmtUSD(calc.maxRent)}</div>
                    <div className="text-[11px] text-muted-foreground mt-1.5">{fmtUSD(calc.maxAnnual)} per year</div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Max Annual Rent</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.maxAnnual)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Needs Budget (50%)</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.needs50)}</div>
                      <div className="text-[9px] text-muted-foreground/70">of {fmtUSD(calc.takeHome)} take-home</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Wants (30%)</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.wants30)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Savings (20%)</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.savings20)}</div>
                    </div>
                  </div>

                  {/* 40% DTI check */}
                  <div className={calc.overBy > 0 ? 'rounded-lg border border-red-500/30 bg-red-500/10 p-4' : 'rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3'}>
                    {calc.overBy > 0 ? (
                      <p className="text-[12px] leading-relaxed text-red-500">
                        <span className="font-bold">Above the 40% screening line.</span> Rent + debts = {fmtUSD2(calc.rentPlusDebt)}/mo vs the {fmtUSD(calc.dti40Cap)} DTI cap —{' '}
                        <span className="font-bold">{fmtUSD2(calc.overBy)}</span> over. Many landlords require a guarantor above this ratio.
                      </p>
                    ) : (
                      <p className="text-[12px] leading-relaxed text-muted-foreground">
                        Rent + debts = <span className="font-bold text-foreground">{fmtUSD2(calc.rentPlusDebt)}</span>/mo — under the {fmtUSD(calc.dti40Cap)} (40% DTI) screening cap by{' '}
                        <span className="font-bold text-signal">{fmtUSD2(Math.abs(calc.overBy))}</span>. Estimated take-home: <span className="font-bold text-foreground">{fmtUSD(calc.takeHome)}/mo</span>.
                      </p>
                    )}
                  </div>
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
                  ariaLabel={`Comparison of affordable monthly rent at 25, 30, 35, and 40 percent of income: ${fmtUSD(income * 0.25)}, ${fmtUSD(calc.maxRent)}, ${fmtUSD(income * 0.35)}, and ${fmtUSD(income * 0.4)}`}
                  rows={[
                    { label: 'Rent at 25%', value: income * 0.25, formatted: fmtUSD(income * 0.25), color: CHART_MUTED },
                    { label: `Rent at ${pct}% (yours)`, value: calc.maxRent, formatted: fmtUSD(calc.maxRent), color: CHART_SIGNAL },
                    { label: 'Rent at 35%', value: income * 0.35, formatted: fmtUSD(income * 0.35), color: CHART_PRIMARY },
                    { label: 'Rent at 40%', value: income * 0.4, formatted: fmtUSD(income * 0.4), color: CHART_INK },
                  ]}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter an income to compare rent budgets across common rent-to-income targets.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars compare your target against the 25/35/40% benchmarks for the same income.
            </p>
          </div>
        </div>
      }
    />
  );
}
