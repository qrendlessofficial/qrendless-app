'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, DonutChart, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Warehouse, TrendingUp, Receipt, Percent } from '@/components/shared/sprite-icons';
import { amortizationPayment } from '@/lib/finance-math';

/**
 * Rental Property Calculator — the five core deal metrics.
 *
 * loan         = price × (1 − down%)   (closing costs are paid in cash at
 *                                       purchase and counted in cash invested —
 *                                       not financed into the loan)
 * PI           = amortizationPayment(loan, rate, term×12)
 * gross annual = rent × 12 × (1 − vacancy%) + other income × 12
 * opex annual  = rent × 12 × (maintenance% + management%) + tax + insurance + HOA × 12
 * NOI          = gross − opex
 * cap rate     = NOI ÷ price × 100
 * cash flow/mo = rent × (1 − vacancy%) + other − opex/12 − PI
 * cashInvested = price × down% + price × closing%
 * CoC          = cash flow × 12 ÷ cashInvested × 100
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

function fmtPct(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${n.toFixed(2)}%`;
}

const HOW_IT_WORKS = [
  { icon: Warehouse, title: '1. Enter the Deal', desc: 'Purchase price, down payment and closing cost percents, rate, and term — the capital structure of the deal.' },
  { icon: TrendingUp, title: '2. Enter the Income & Costs', desc: 'Market rent, other income, vacancy, maintenance and management percentages, plus tax, insurance, and HOA in dollars.' },
  { icon: Percent, title: '3. Read All Five Metrics', desc: 'NOI, cap rate, monthly cash flow, cash invested, and cash-on-cash return update live — negative figures show in red.' },
];

export default function RentalPropertyCalculatorClient({ faqs }: Props) {
  const [price, setPrice] = useState<number>(300000);
  const [downPct, setDownPct] = useState<number>(25);
  const [closingPct, setClosingPct] = useState<number>(3);
  const [rate, setRate] = useState<number>(7.0);
  const [term, setTerm] = useState<number>(30);
  const [rent, setRent] = useState<number>(2200);
  const [otherInc, setOtherInc] = useState<number>(0);
  const [vacPct, setVacPct] = useState<number>(5);
  const [maintPct, setMaintPct] = useState<number>(8);
  const [mgmtPct, setMgmtPct] = useState<number>(10);
  const [taxYr, setTaxYr] = useState<number>(3000);
  const [insYr, setInsYr] = useState<number>(1500);
  const [hoaMo, setHoaMo] = useState<number>(0);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const nMonths = Math.floor(term) * 12;
    if (price <= 0 || nMonths <= 0) return null;
    // Closing costs are cash at closing (see cashInvested) — financing them here
    // as well would double-count them in both the P&I and the CoC denominator.
    const loan = price * (1 - downPct / 100);
    const pi = loan > 0 ? amortizationPayment(loan, rate, nMonths) : 0;
    const grossAnnual = rent * 12 * (1 - vacPct / 100) + otherInc * 12;
    const maintYr = rent * 12 * (maintPct / 100);
    const mgmtYr = rent * 12 * (mgmtPct / 100);
    const opexAnnual = maintYr + mgmtYr + taxYr + insYr + hoaMo * 12;
    const noi = grossAnnual - opexAnnual;
    const capRate = noi / price * 100;
    const cashFlowMo = rent * (1 - vacPct / 100) + otherInc - opexAnnual / 12 - pi;
    const cashInvested = price * (downPct / 100) + price * (closingPct / 100);
    const coc = cashInvested > 0 ? cashFlowMo * 12 / cashInvested * 100 : NaN;
    return { loan, pi, grossAnnual, opexAnnual, noi, capRate, cashFlowMo, cashInvested, coc, collectedMo: rent * (1 - vacPct / 100) + otherInc, opexMo: opexAnnual / 12 };
  }, [price, downPct, closingPct, rate, term, rent, otherInc, vacPct, maintPct, mgmtPct, taxYr, insYr, hoaMo]);

  const inputCls = 'h-11 text-sm';

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Rental Property Calculator"
      seoTitle="Rental Property Calculator"
      seoDescription="Runs the five core rental metrics — loan and P&I, NOI, cap rate, monthly cash flow, and cash-on-cash return — from price, financing, rent, vacancy, and operating costs."
      icon={Warehouse}
      statusNote="100% on-device"
      tagline="Underwrite a rental in one screen: NOI, cap rate, cash flow, cash invested, and cash-on-cash."
      features={[
        { icon: TrendingUp, title: 'All Five Metrics, Live', desc: 'NOI, cap rate, monthly cash flow, total cash invested, and cash-on-cash return recompute on every keystroke — the standard screening stack for a deal.' },
        { icon: Receipt, title: 'Every Operating Line', desc: 'Vacancy, maintenance, management, tax, insurance, and HOA are modeled separately, so you can see exactly which line kills the deal.' },
        { icon: Percent, title: 'Financing Built In', desc: 'Closing costs are paid in cash at purchase (counted in cash invested, not financed) and the P&I payment uses exact amortization math — not a rule-of-thumb multiplier.' },
        { icon: Warehouse, title: 'Honest Negatives', desc: 'Cash flow and cash-on-cash render in red when the deal loses money monthly, which financed SFH deals at high rates often do.' },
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
                  <label htmlFor="rp-price" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Purchase Price ($)</label>
                  <NumberInput id="rp-price" type="number" inputMode="decimal" min={0} value={price || ''} onChange={(e) => setPrice(parseNum(e.target.value))} className={inputCls} placeholder="300000" />
                </div>
                <div>
                  <label htmlFor="rp-rent" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Monthly Rent ($)</label>
                  <NumberInput id="rp-rent" type="number" inputMode="decimal" min={0} value={rent || ''} onChange={(e) => setRent(parseNum(e.target.value))} className={inputCls} placeholder="2200" />
                </div>
                <div>
                  <label htmlFor="rp-down" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Down Payment (%)</label>
                  <NumberInput id="rp-down" type="number" inputMode="decimal" min={0} max={100} step="0.5" value={downPct || ''} onChange={(e) => setDownPct(Math.min(100, parseNum(e.target.value)))} className={inputCls} placeholder="25" />
                </div>
                <div>
                  <label htmlFor="rp-closing" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Closing Costs (%)</label>
                  <NumberInput id="rp-closing" type="number" inputMode="decimal" min={0} step="0.25" value={closingPct || ''} onChange={(e) => setClosingPct(parseNum(e.target.value))} className={inputCls} placeholder="3" />
                </div>
                <div>
                  <label htmlFor="rp-rate" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Interest Rate (%)</label>
                  <NumberInput id="rp-rate" type="number" inputMode="decimal" min={0} step="0.05" value={rate || ''} onChange={(e) => setRate(parseNum(e.target.value))} className={inputCls} placeholder="7.0" />
                </div>
                <div>
                  <label htmlFor="rp-term" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Term (Years)</label>
                  <NumberInput id="rp-term" type="number" inputMode="numeric" min={1} max={40} value={term || ''} onChange={(e) => setTerm(Math.max(1, Math.min(40, Math.floor(parseNum(e.target.value)))))} className={inputCls} placeholder="30" />
                </div>
                <div>
                  <label htmlFor="rp-vac" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Vacancy (%)</label>
                  <NumberInput id="rp-vac" type="number" inputMode="decimal" min={0} max={100} step="0.5" value={vacPct || ''} onChange={(e) => setVacPct(parseNum(e.target.value))} className={inputCls} placeholder="5" />
                </div>
                <div>
                  <label htmlFor="rp-other" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Other Income ($/mo)</label>
                  <NumberInput id="rp-other" type="number" inputMode="decimal" min={0} value={otherInc || ''} onChange={(e) => setOtherInc(parseNum(e.target.value))} className={inputCls} placeholder="0" />
                </div>
                <div>
                  <label htmlFor="rp-maint" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Maintenance (% of rent/yr)</label>
                  <NumberInput id="rp-maint" type="number" inputMode="decimal" min={0} step="0.5" value={maintPct || ''} onChange={(e) => setMaintPct(parseNum(e.target.value))} className={inputCls} placeholder="8" />
                </div>
                <div>
                  <label htmlFor="rp-mgmt" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Management (% of rent)</label>
                  <NumberInput id="rp-mgmt" type="number" inputMode="decimal" min={0} step="0.5" value={mgmtPct || ''} onChange={(e) => setMgmtPct(parseNum(e.target.value))} className={inputCls} placeholder="10" />
                </div>
                <div>
                  <label htmlFor="rp-tax" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Property Tax ($/yr)</label>
                  <NumberInput id="rp-tax" type="number" inputMode="decimal" min={0} value={taxYr || ''} onChange={(e) => setTaxYr(parseNum(e.target.value))} className={inputCls} placeholder="3000" />
                </div>
                <div>
                  <label htmlFor="rp-ins" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Insurance ($/yr)</label>
                  <NumberInput id="rp-ins" type="number" inputMode="decimal" min={0} value={insYr || ''} onChange={(e) => setInsYr(parseNum(e.target.value))} className={inputCls} placeholder="1500" />
                </div>
                <div>
                  <label htmlFor="rp-hoa" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">HOA ($/mo)</label>
                  <NumberInput id="rp-hoa" type="number" inputMode="decimal" min={0} value={hoaMo || ''} onChange={(e) => setHoaMo(parseNum(e.target.value))} className={inputCls} placeholder="0" />
                </div>
              </div>

              {!calc && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Warehouse className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter a purchase price and rent to underwrite the deal.</p>
                </div>
              )}

              {calc && (
                <>
                  {/* Five metric cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Cap Rate</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtPct(calc.capRate)}</div>
                      <div className="text-[9px] text-muted-foreground/70">NOI ÷ price</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Cash Flow / mo</div>
                      <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums ${calc.cashFlowMo < 0 ? 'text-red-500' : 'text-foreground'}`}>{fmtUSD2(calc.cashFlowMo)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Cash-on-Cash</div>
                      <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums ${!isFinite(calc.coc) ? 'text-foreground' : calc.coc < 0 ? 'text-red-500' : 'text-signal'}`}>
                        {fmtPct(calc.coc)}
                      </div>
                      <div className="text-[9px] text-muted-foreground/70">annual CF ÷ cash in</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">NOI (annual)</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.noi)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Cash Invested</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.cashInvested)}</div>
                      <div className="text-[9px] text-muted-foreground/70">down + closing</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Loan &amp; P&amp;I</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD2(calc.pi)}</div>
                      <div className="text-[9px] text-muted-foreground/70">on {fmtUSD(calc.loan)} loan</div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    Gross income <span className="font-bold text-foreground">{fmtUSD(calc.grossAnnual)}/yr</span> − operating costs{' '}
                    <span className="font-bold text-foreground">{fmtUSD(calc.opexAnnual)}/yr</span> = NOI{' '}
                    <span className="font-bold text-signal">{fmtUSD(calc.noi)}</span>, a{' '}
                    <span className="font-bold text-foreground">{fmtPct(calc.capRate)}</span> cap rate on {fmtUSD(price)}.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — live donut */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Breakdown</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              {calc ? (
                <DonutChart
                  ariaLabel={`Donut chart of the monthly rent split: ${fmtUSD2(calc.pi)} principal and interest, ${fmtUSD2(calc.opexMo)} operating costs, and ${fmtUSD2(calc.cashFlowMo)} cash flow`}
                  segments={[
                    { label: 'P&I', value: Math.max(0, calc.pi), formatted: fmtUSD2(calc.pi), color: CHART_INK },
                    { label: 'Operating', value: Math.max(0, calc.opexMo), formatted: fmtUSD2(calc.opexMo), color: CHART_PRIMARY },
                    { label: 'Cash Flow', value: Math.max(0, calc.cashFlowMo), formatted: fmtUSD2(calc.cashFlowMo), color: CHART_SIGNAL },
                  ]}
                  centerLabel="Collected"
                  centerValue={fmtUSD(calc.collectedMo)}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter deal inputs to see where each rent dollar goes.</p>
              )}
              {calc && calc.cashFlowMo < 0 && (
                <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-center text-[11px] font-semibold text-red-500">
                  Cash flow is negative — rent does not cover P&amp;I plus operating costs by {fmtUSD2(Math.abs(calc.cashFlowMo))}/mo.
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the ring splits monthly rent between the mortgage payment, operating costs, and leftover cash flow.
            </p>
          </div>
        </div>
      }
    />
  );
}
