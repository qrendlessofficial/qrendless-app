'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Slider } from '@/components/ui/slider';
import { ChartLabel, DonutChart, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Home, Wallet, Scale, Receipt } from '@/components/shared/sprite-icons';

/**
 * House Affordability Calculator — lender-style 28/36 DTI budgeting.
 *
 * maxHousing = gross monthly income × front-end cap (28%)
 * maxTotal   = gross monthly income × back-end cap (36%) − monthly debts
 * allowedPI  = min(maxHousing, maxTotal) − tax/insurance/HOA
 * loanAmount = allowedPI × (1 − (1+i)^−n) ÷ i   (inverse of amortizationPayment)
 * price      = loanAmount + down payment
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
  { icon: Wallet, title: '1. Enter Income & Debts', desc: 'Gross annual income, existing monthly debt payments (car, cards, loans), and the cash you have for a down payment.' },
  { icon: Scale, title: '2. Set Your DTI Caps', desc: 'Most conventional lenders use 28% front-end and 36% back-end. Adjust the sliders to match a specific lender overlay or a stricter personal budget.' },
  { icon: Home, title: '3. Read the Price Ceiling', desc: 'The calculator converts your leftover P&I budget into the maximum loan and price — and tells you which DTI cap is doing the limiting.' },
];

export default function HouseAffordabilityCalculatorClient({ faqs }: Props) {
  const [income, setIncome] = useState<number>(90000);
  const [debts, setDebts] = useState<number>(500);
  const [down, setDown] = useState<number>(40000);
  const [rate, setRate] = useState<number>(6.5);
  const [term, setTerm] = useState<number>(30);
  const [front, setFront] = useState<number>(28);
  const [back, setBack] = useState<number>(36);
  const [other, setOther] = useState<number>(350);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const result = useMemo(() => {
    const n = Math.floor(term) * 12;
    if (income <= 0 || n <= 0) return null;
    const monthlyIncome = income / 12;
    const maxHousing = monthlyIncome * (front / 100);
    const maxTotal = monthlyIncome * (back / 100) - debts;
    const housingCap = Math.min(maxHousing, maxTotal);
    const allowedPI = housingCap - other;
    const i = rate / 100 / 12;
    if (allowedPI <= 0 || i < 0) return { invalid: true as const, monthlyIncome, maxHousing, maxTotal, allowedPI };
    // Inverse of amortizationPayment: loan = PI × (1 − (1+i)^−n) ÷ i
    const loanAmount = i === 0 ? allowedPI * n : allowedPI * (1 - Math.pow(1 + i, -n)) / i;
    const price = loanAmount + down;
    const binding: 'front-end' | 'back-end' = maxHousing <= maxTotal ? 'front-end' : 'back-end';
    const housingPayment = allowedPI + other;
    return {
      invalid: false as const,
      monthlyIncome, maxHousing, maxTotal, allowedPI,
      loanAmount, price, binding, housingPayment,
      frontPct: front, backPct: back,
    };
  }, [income, debts, down, rate, term, front, back, other]);

  const inputCls = 'h-11 text-sm';

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="House Affordability Calculator"
      seoTitle="House Affordability Calculator"
      seoDescription="Estimate the maximum home price a lender would approve using the 28/36 DTI rule: income, monthly debts, down payment, rate, term, and tax/insurance/HOA."
      icon={Home}
      statusNote="100% on-device"
      tagline="The maximum price a lender's 28/36 DTI caps would let you buy."
      features={[
        { icon: Wallet, title: 'Real Lender Math', desc: 'Uses the same front-end (28%) and back-end (36%) debt-to-income caps conventional underwriters apply — not a multiple-of-income guess.' },
        { icon: Scale, title: 'Both DTI Caps, Adjustable', desc: 'Slide the front cap from 20-36% and the back cap from 30-45% to match FHA, VA, or a specific lender overlay — and see which one binds.' },
        { icon: Receipt, title: 'True Cost Included', desc: 'Property tax, insurance, and HOA are subtracted from the housing budget before the P&I figure is computed, so the price estimate stays honest.' },
        { icon: Home, title: 'Price, Loan & Payment', desc: 'Get the affordable price, the loan it implies, your allowed P&I, and the total monthly housing payment — all updating live as you type.' },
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
                  <label htmlFor="ha-income" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Gross Annual Income ($)</label>
                  <NumberInput id="ha-income" type="number" inputMode="decimal" min={0} value={income || ''} onChange={(e) => setIncome(parseNum(e.target.value))} className={inputCls} placeholder="90000" />
                </div>
                <div>
                  <label htmlFor="ha-debts" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Monthly Debt Payments ($)</label>
                  <NumberInput id="ha-debts" type="number" inputMode="decimal" min={0} value={debts || ''} onChange={(e) => setDebts(Math.max(0, parseNum(e.target.value)))} className={inputCls} placeholder="500" />
                </div>
                <div>
                  <label htmlFor="ha-down" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Down Payment Available ($)</label>
                  <NumberInput id="ha-down" type="number" inputMode="decimal" min={0} value={down || ''} onChange={(e) => setDown(Math.max(0, parseNum(e.target.value)))} className={inputCls} placeholder="40000" />
                </div>
                <div>
                  <label htmlFor="ha-other" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Tax + Ins + HOA Monthly ($)</label>
                  <NumberInput id="ha-other" type="number" inputMode="decimal" min={0} value={other || ''} onChange={(e) => setOther(Math.max(0, parseNum(e.target.value)))} className={inputCls} placeholder="350" />
                </div>
                <div>
                  <label htmlFor="ha-rate" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Interest Rate (%)</label>
                  <NumberInput id="ha-rate" type="number" inputMode="decimal" min={0} step="0.05" value={rate || ''} onChange={(e) => setRate(Math.max(0, parseNum(e.target.value)))} className={inputCls} placeholder="6.5" />
                </div>
                <div>
                  <label htmlFor="ha-term" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Term (Years)</label>
                  <NumberInput id="ha-term" type="number" inputMode="numeric" min={1} max={40} value={term || ''} onChange={(e) => setTerm(Math.max(1, Math.min(40, Math.floor(parseNum(e.target.value)))))} className={inputCls} placeholder="30" />
                </div>
              </div>

              {/* Front-end cap slider */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="ha-front" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Front-End DTI Cap</label>
                  <span className="text-sm font-bold text-foreground tabular-nums">{front}%</span>
                </div>
                <Slider id="ha-front" value={[front]} min={20} max={36} step={1} onValueChange={(v) => setFront(v[0] ?? 28)} aria-label="Front-end debt-to-income cap percent" />
                <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>20%</span><span>28%</span><span>36%</span></div>
              </div>

              {/* Back-end cap slider */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="ha-back" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Back-End DTI Cap</label>
                  <span className="text-sm font-bold text-foreground tabular-nums">{back}%</span>
                </div>
                <Slider id="ha-back" value={[back]} min={30} max={45} step={1} onValueChange={(v) => setBack(v[0] ?? 36)} aria-label="Back-end debt-to-income cap percent" />
                <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>30%</span><span>36%</span><span>45%</span></div>
              </div>

              {!result && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Home className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter a gross annual income and loan term to size your budget.</p>
                </div>
              )}

              {result && result.invalid && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">
                    Your tax + insurance + HOA ({fmtUSD2(other)}/mo) and debt payments already exceed the DTI ceilings — no P&I budget is left at these caps.
                  </p>
                </div>
              )}

              {result && !result.invalid && (
                <>
                  {/* Primary price display */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Affordable Home Price</div>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-signal leading-none tabular-nums break-all">{fmtUSD(result.price)}</div>
                    <div className="text-[11px] text-muted-foreground mt-1.5">{fmtUSD(result.loanAmount)} loan + {fmtUSD(down)} down</div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Loan Amount</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(result.loanAmount)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Allowed P&amp;I</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD2(result.allowedPI)}/mo</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Housing Budget</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD2(result.housingPayment)}/mo</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">DTI Caps Used</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{front}% / {back}%</div>
                      <div className="text-[9px] text-muted-foreground/70">{result.binding} binds</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    On <span className="font-bold text-foreground">{fmtUSD(income)}</span> income, the <span className="font-bold text-foreground">{result.binding}</span> cap
                    allows <span className="font-bold text-signal">{fmtUSD2(result.allowedPI)}</span>/mo toward principal &amp; interest — a{' '}
                    <span className="font-bold text-foreground">{fmtUSD(result.loanAmount)}</span> loan at {rate}% for {term} years, plus your{' '}
                    <span className="font-bold text-foreground">{fmtUSD(down)}</span> down payment.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live donut */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {result && !result.invalid ? (
                <DonutChart
                  ariaLabel={`Donut chart: monthly obligations split into ${fmtUSD2(result.allowedPI)} principal and interest, ${fmtUSD2(other)} tax insurance and HOA, and ${fmtUSD2(debts)} other debt payments`}
                  segments={[
                    { label: 'P&I', value: result.allowedPI, formatted: fmtUSD2(result.allowedPI), color: CHART_INK },
                    { label: 'Tax + Ins + HOA', value: other, formatted: fmtUSD2(other), color: CHART_SIGNAL },
                    { label: 'Other Debts', value: Math.max(0, debts), formatted: fmtUSD2(Math.max(0, debts)), color: CHART_PRIMARY },
                  ]}
                  centerLabel="Obligations"
                  centerValue={fmtUSD(result.allowedPI + other + Math.max(0, debts))}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter a valid income and rate to see how your monthly obligations split against the DTI caps.</p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the ring splits your measured monthly obligations: mortgage P&amp;I, tax/insurance/HOA, and existing debt payments.
            </p>
          </div>
        </div>
      }
    />
  );
}
