'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_SIGNAL, CHART_PRIMARY, CHART_INK } from '@/components/shared/ToolCharts';
import { Award, Receipt, TrendingUp, CalendarDays } from '@/components/shared/sprite-icons';

/**
 * Pension Calculator — defined-benefit plan estimate.
 *
 *   annual pension = finalAvgSalary × (yearsService × multiplier) / 100
 *   monthly        = annual / 12
 *   payment_t      = annual × (1 + COLA)^t          (t = 1..yearsInRetirement)
 *   nominal total  = Σ payment_t
 *   present value  = Σ payment_t / (1 + discount)^t  (at retirement date)
 *
 * Defaults: $80,000 final salary, 30 yrs × 2.0% multiplier, 2% COLA,
 * 25-year retirement span, 5% discount rate. 100% browser-based.
 */

function fmtUSD(n: number, decimals = 0): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  }).format(n);
}

function fmtPct(n: number, decimals = 1): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(decimals)}%`;
}

interface Props { faqs: { q: string; a: string }[] }

export default function PensionCalculatorClient({ faqs }: Props) {
  const [finalSalary, setFinalSalary] = useState(80000);
  const [yearsService, setYearsService] = useState(30);
  const [multiplier, setMultiplier] = useState(2.0);
  const [cola, setCola] = useState(2.0);
  const [yearsInRetirement, setYearsInRetirement] = useState(25);
  const [discountRate, setDiscountRate] = useState(5);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const svc = Math.floor(yearsService);
    const span = Math.floor(yearsInRetirement);
    if (!isFinite(svc) || svc <= 0 || svc > 50 || !isFinite(span) || span <= 0 || span > 60) return null;
    const salary = Math.max(0, finalSalary);
    const mult = Math.max(0, multiplier);
    const annual = (salary * svc * mult) / 100;
    const monthly = annual / 12;
    const colaF = Math.max(0, cola) / 100;
    const rF = Math.max(0, discountRate) / 100;
    let nominal = 0;
    let pv = 0;
    for (let t = 1; t <= span; t++) {
      const payment = annual * Math.pow(1 + colaF, t);
      nominal += payment;
      pv += payment / Math.pow(1 + rF, t);
    }
    return {
      svc,
      span,
      replacement: svc * mult,
      annual,
      monthly,
      nominal,
      pv,
      colaY1: annual * Math.pow(1 + colaF, 1),
      colaY10: annual * Math.pow(1 + colaF, 10),
      colaY20: annual * Math.pow(1 + colaF, 20),
    };
  }, [finalSalary, yearsService, multiplier, cola, yearsInRetirement, discountRate]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

  // COLA bars — only years that fall inside the modeled retirement span, so the
  // chart never shows a payment the entered span would never make.
  type ColaBar = { label: string; value: number; formatted: string; color: string };
  const colaBarCandidates: (ColaBar | null)[] = calc
    ? [
        { label: 'Year 1 of Retirement', value: calc.colaY1, formatted: fmtUSD(calc.colaY1), color: CHART_INK },
        calc.span >= 10 ? { label: 'Year 10', value: calc.colaY10, formatted: fmtUSD(calc.colaY10), color: CHART_PRIMARY } : null,
        calc.span >= 20 ? { label: 'Year 20', value: calc.colaY20, formatted: fmtUSD(calc.colaY20), color: CHART_SIGNAL } : null,
      ]
    : [];
  const pensionBars = colaBarCandidates.filter((b): b is ColaBar => b !== null);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Pension Calculator"
      seoTitle="Pension Calculator"
      seoDescription="Estimate a defined-benefit pension: annual and monthly payment, COLA-grown lifetime total, and present value at retirement."
      icon={Award}
      statusNote="100% on-device"
      tagline="Final-average-salary formula, COLA compounding, and the lump-sum value of a lifetime payment stream."
      features={[
        { icon: Award, title: 'Plan-Formula Math', desc: 'Uses the standard defined-benefit formula — salary × years × multiplier — so a 30-year career at 2.0% shows a clean 60% salary replacement.' },
        { icon: Receipt, title: 'Lifetime Nominal Total', desc: 'Sums every COLA-grown payment across your retirement span: $48,000/yr growing at 2% COLA pays out about $1.57M over 25 years.' },
        { icon: TrendingUp, title: 'Present Value at Retirement', desc: 'Discounts the whole payment stream back to a lump-sum equivalent — the number to compare against a rollover or buyout offer.' },
        { icon: CalendarDays, title: 'COLA Year-by-Year', desc: 'See what the same pension pays in years 1, 10, and 20 of retirement — inflation protection is often the biggest swing factor.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Award, title: '1. Enter Salary + Service', desc: 'Type your final average salary (or the average your plan uses, e.g. highest 3 years) and your total years of service at retirement.' },
        { icon: Receipt, title: '2. Set Multiplier + COLA', desc: 'Enter the multiplier per year of service (commonly 1.5–2.5%) and your plan\'s annual cost-of-living adjustment.' },
        { icon: TrendingUp, title: '3. Read the Numbers', desc: 'Annual, monthly, lifetime nominal, and present-value figures update live — change the discount rate to stress-test the lump-sum value.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pc-salary" className={labelCls}>Final Average Salary ($)</label>
                  <NumberInput id="pc-salary" type="number" inputMode="numeric" min={0} className="h-11 text-sm" value={finalSalary || ''} onChange={(e) => setFinalSalary(parseNum(e.target.value))} placeholder="80000" />
                </div>
                <div>
                  <label htmlFor="pc-service" className={labelCls}>Years of Service</label>
                  <NumberInput id="pc-service" type="number" inputMode="numeric" min={1} max={50} className="h-11 text-sm" value={yearsService || ''} onChange={(e) => setYearsService(parseNum(e.target.value))} placeholder="30" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pc-mult" className={labelCls}>Multiplier (% / Year)</label>
                  <NumberInput id="pc-mult" type="number" inputMode="decimal" min={0} step="0.1" className="h-11 text-sm" value={multiplier || ''} onChange={(e) => setMultiplier(parseNum(e.target.value))} placeholder="2.0" />
                </div>
                <div>
                  <label htmlFor="pc-cola" className={labelCls}>Pension COLA (%)</label>
                  <NumberInput id="pc-cola" type="number" inputMode="decimal" min={0} step="0.1" className="h-11 text-sm" value={cola || ''} onChange={(e) => setCola(parseNum(e.target.value))} placeholder="2.0" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pc-span" className={labelCls}>Years in Retirement</label>
                  <NumberInput id="pc-span" type="number" inputMode="numeric" min={1} max={60} className="h-11 text-sm" value={yearsInRetirement || ''} onChange={(e) => setYearsInRetirement(parseNum(e.target.value))} placeholder="25" />
                </div>
                <div>
                  <label htmlFor="pc-disc" className={labelCls}>Discount / Return Rate (%)</label>
                  <NumberInput id="pc-disc" type="number" inputMode="decimal" min={0} step="0.1" className="h-11 text-sm" value={discountRate || ''} onChange={(e) => setDiscountRate(parseNum(e.target.value))} placeholder="5" />
                </div>
              </div>

              {calc ? (
                <>
                  {/* Primary result */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Annual Pension</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none tabular-nums">{fmtUSD(calc.annual)}</div>
                    <div className="text-[11px] text-muted-foreground mt-2">
                      {fmtUSD(calc.monthly, 2)} per month · replaces {fmtPct(calc.replacement)} of salary
                    </div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Monthly Payment</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.monthly, 2)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Service Factor</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.replacement)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Lifetime Nominal</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.nominal)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Present Value</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.pv)}</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    A <span className="font-bold text-foreground">{calc.svc}-year</span> career at a{' '}
                    <span className="font-bold text-foreground">{fmtPct(multiplier)} multiplier</span> replaces{' '}
                    <span className="font-bold text-foreground">{fmtPct(calc.replacement)}</span> of your final average salary —{' '}
                    <span className="font-bold text-signal">{fmtUSD(calc.annual)}</span> for life, rising with{' '}
                    <span className="font-bold text-foreground">{fmtPct(cola)} COLA</span> and worth{' '}
                    <span className="font-bold text-foreground">{fmtUSD(calc.pv)}</span> today at a {fmtPct(discountRate)} discount rate.
                  </p>
                </>
              ) : (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">Enter 1–50 years of service and 1–60 years in retirement to compute a pension.</p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT — live COLA bars */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc ? (
                <CompareBars
                  ariaLabel={`Annual pension with COLA growth: ${pensionBars.map((b) => `${b.label.toLowerCase()} ${b.formatted}`).join(', ')}`}
                  rows={pensionBars}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter valid inputs to see how COLA grows the annual pension.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars show the COLA-grown annual pension at years 1, 10, and 20 of retirement (only years within your retirement span are shown).
            </p>
          </div>
        </div>
      }
    />
  );
}
