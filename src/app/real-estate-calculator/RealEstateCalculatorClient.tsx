'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { House, TrendingUp, Receipt, Scale } from '@/components/shared/sprite-icons';
import { amortizationPayment, amortizationSchedule, cagr } from '@/lib/finance-math';

/**
 * Real Estate Calculator — hold-period income plus full exit analysis.
 *
 * During hold (identical to rental underwriting):
 *   loan = price × (1 − down%)        (closing costs are paid in cash at
 *                                      purchase and counted in cash invested —
 *                                      never financed into the loan)
 *   PI   = amortizationPayment(loan, rate, term×12)
 *   NOI / cap rate / cash flow / CoC as standard.
 *
 * At exit (year N):
 *   value        = price × (1 + appreciation)^N
 *   equity       = value − remaining balance (exact schedule) − selling costs (7%)
 *   cumCashFlow  = monthly cash flow × 12 × N
 *   totalProfit  = equity − down − closing + cumCashFlow
 *   totalROI     = profit ÷ (down + closing) × 100
 *   annualized   = CAGR(cashInvested → cashInvested + profit, N)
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
  { icon: House, title: '1. Underwrite the Deal', desc: 'Price, financing, rent, vacancy, and operating costs produce the hold-period metrics — cash flow, cap rate, and cash-on-cash.' },
  { icon: TrendingUp, title: '2. Set the Exit Assumptions', desc: 'Appreciation rate, hold length, and selling costs determine the future value and the friction you pay to realize it.' },
  { icon: Scale, title: '3. Read the Exit Analysis', desc: 'The tool walks the exact amortization schedule to the sale month: remaining balance, net equity, total profit, total ROI, and annualized ROI.' },
];

export default function RealEstateCalculatorClient({ faqs }: Props) {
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
  const [appPct, setAppPct] = useState<number>(3.0);
  const [holdYears, setHoldYears] = useState<number>(10);
  const [sellCostPct, setSellCostPct] = useState<number>(7);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const hold = Math.max(1, Math.floor(holdYears));
    const nMonths = Math.floor(term) * 12;
    if (price <= 0 || nMonths <= 0) return null;

    // Closing costs are cash at closing (see cashInvested) — financing them here
    // as well would double-count them (bigger P&I AND a bigger remaining balance
    // at sale AND subtracted again in totalProfit).
    const loan = price * (1 - downPct / 100);
    const pi = loan > 0 ? amortizationPayment(loan, rate, nMonths) : 0;
    const grossAnnual = rent * 12 * (1 - vacPct / 100) + otherInc * 12;
    const opexAnnual = rent * 12 * (maintPct / 100) + rent * 12 * (mgmtPct / 100) + taxYr + insYr + hoaMo * 12;
    const noi = grossAnnual - opexAnnual;
    const capRate = noi / price * 100;
    const cashFlowMo = rent * (1 - vacPct / 100) + otherInc - opexAnnual / 12 - pi;
    const cashInvested = price * (downPct / 100) + price * (closingPct / 100);
    const coc = cashInvested > 0 ? cashFlowMo * 12 / cashInvested * 100 : NaN;

    // Exit analysis on the exact amortization schedule.
    const sched = loan > 0 ? amortizationSchedule(loan, rate, nMonths) : null;
    const saleMonth = Math.min(hold * 12, nMonths);
    const balanceAtSale = sched && sched.rows.length > 0
      ? (sched.rows[Math.min(saleMonth, sched.rows.length) - 1]?.balance ?? 0)
      : 0;
    const saleValue = price * Math.pow(1 + appPct / 100, hold);
    const sellingCosts = saleValue * (sellCostPct / 100);
    const equity = saleValue - balanceAtSale - sellingCosts;
    const cumCashFlow = cashFlowMo * 12 * hold;
    const down = price * (downPct / 100);
    const closing = price * (closingPct / 100);
    const totalProfit = equity - down - closing + cumCashFlow;
    const totalROI = cashInvested > 0 ? totalProfit / cashInvested * 100 : NaN;
    const annualized = cashInvested > 0 && cashInvested + totalProfit > 0
      ? cagr(cashInvested, cashInvested + totalProfit, hold)
      : NaN;

    return {
      loan, pi, noi, capRate, cashFlowMo, cashInvested, coc,
      balanceAtSale, saleValue, sellingCosts, equity, cumCashFlow,
      totalProfit, totalROI, annualized, hold,
    };
  }, [price, downPct, closingPct, rate, term, rent, otherInc, vacPct, maintPct, mgmtPct, taxYr, insYr, hoaMo, appPct, holdYears, sellCostPct]);

  const inputCls = 'h-11 text-sm';

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Real Estate Calculator"
      seoTitle="Real Estate Calculator"
      seoDescription="Models a property hold end to end: monthly cash flow, NOI, cap rate, and cash-on-cash during ownership, then sale value, exact remaining loan, selling costs, profit, and annualized ROI."
      icon={House}
      statusNote="100% on-device"
      tagline="Cash flow while you hold, equity when you sell — one full-cycle return picture."
      features={[
        { icon: TrendingUp, title: 'Exit-Aware Returns', desc: 'Total ROI and annualized (CAGR) ROI fold in what actually matters at exit: appreciation, the exact unpaid loan balance, and selling costs — not just rent minus bills.' },
        { icon: Scale, title: 'Exact Balance at Sale', desc: 'The remaining balance comes from a true month-by-month amortization schedule at your rate and term, so mid-hold equity is never overstated.' },
        { icon: Receipt, title: 'Hold + Exit in One Screen', desc: 'Cap rate and cash-on-cash for screening sit beside sale value, net equity, cumulative cash flow, and profit — the full underwrite without switching tools.' },
        { icon: House, title: 'Adjustable Exit Friction', desc: 'Selling costs default to 7% (commissions plus closing) and are editable — drop to 3% for an off-market sale or raise to 9% in a slow market.' },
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
                  <label htmlFor="re-price" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Purchase Price ($)</label>
                  <NumberInput id="re-price" type="number" inputMode="decimal" min={0} value={price || ''} onChange={(e) => setPrice(parseNum(e.target.value))} className={inputCls} placeholder="300000" />
                </div>
                <div>
                  <label htmlFor="re-rent" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Monthly Rent ($)</label>
                  <NumberInput id="re-rent" type="number" inputMode="decimal" min={0} value={rent || ''} onChange={(e) => setRent(parseNum(e.target.value))} className={inputCls} placeholder="2200" />
                </div>
                <div>
                  <label htmlFor="re-down" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Down Payment (%)</label>
                  <NumberInput id="re-down" type="number" inputMode="decimal" min={0} max={100} step="0.5" value={downPct || ''} onChange={(e) => setDownPct(Math.min(100, parseNum(e.target.value)))} className={inputCls} placeholder="25" />
                </div>
                <div>
                  <label htmlFor="re-closing" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Closing Costs (%)</label>
                  <NumberInput id="re-closing" type="number" inputMode="decimal" min={0} step="0.25" value={closingPct || ''} onChange={(e) => setClosingPct(parseNum(e.target.value))} className={inputCls} placeholder="3" />
                </div>
                <div>
                  <label htmlFor="re-rate" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Interest Rate (%)</label>
                  <NumberInput id="re-rate" type="number" inputMode="decimal" min={0} step="0.05" value={rate || ''} onChange={(e) => setRate(parseNum(e.target.value))} className={inputCls} placeholder="7.0" />
                </div>
                <div>
                  <label htmlFor="re-term" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Term (Years)</label>
                  <NumberInput id="re-term" type="number" inputMode="numeric" min={1} max={40} value={term || ''} onChange={(e) => setTerm(Math.max(1, Math.min(40, Math.floor(parseNum(e.target.value)))))} className={inputCls} placeholder="30" />
                </div>
                <div>
                  <label htmlFor="re-vac" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Vacancy (%)</label>
                  <NumberInput id="re-vac" type="number" inputMode="decimal" min={0} max={100} step="0.5" value={vacPct || ''} onChange={(e) => setVacPct(parseNum(e.target.value))} className={inputCls} placeholder="5" />
                </div>
                <div>
                  <label htmlFor="re-other" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Other Income ($/mo)</label>
                  <NumberInput id="re-other" type="number" inputMode="decimal" min={0} value={otherInc || ''} onChange={(e) => setOtherInc(parseNum(e.target.value))} className={inputCls} placeholder="0" />
                </div>
                <div>
                  <label htmlFor="re-maint" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Maintenance (% of rent/yr)</label>
                  <NumberInput id="re-maint" type="number" inputMode="decimal" min={0} step="0.5" value={maintPct || ''} onChange={(e) => setMaintPct(parseNum(e.target.value))} className={inputCls} placeholder="8" />
                </div>
                <div>
                  <label htmlFor="re-mgmt" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Management (% of rent)</label>
                  <NumberInput id="re-mgmt" type="number" inputMode="decimal" min={0} step="0.5" value={mgmtPct || ''} onChange={(e) => setMgmtPct(parseNum(e.target.value))} className={inputCls} placeholder="10" />
                </div>
                <div>
                  <label htmlFor="re-tax" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Property Tax ($/yr)</label>
                  <NumberInput id="re-tax" type="number" inputMode="decimal" min={0} value={taxYr || ''} onChange={(e) => setTaxYr(parseNum(e.target.value))} className={inputCls} placeholder="3000" />
                </div>
                <div>
                  <label htmlFor="re-ins" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Insurance ($/yr)</label>
                  <NumberInput id="re-ins" type="number" inputMode="decimal" min={0} value={insYr || ''} onChange={(e) => setInsYr(parseNum(e.target.value))} className={inputCls} placeholder="1500" />
                </div>
                <div>
                  <label htmlFor="re-hoa" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">HOA ($/mo)</label>
                  <NumberInput id="re-hoa" type="number" inputMode="decimal" min={0} value={hoaMo || ''} onChange={(e) => setHoaMo(parseNum(e.target.value))} className={inputCls} placeholder="0" />
                </div>
                <div>
                  <label htmlFor="re-app" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Appreciation (%/yr)</label>
                  <NumberInput id="re-app" type="number" inputMode="decimal" step="0.1" value={appPct || ''} onChange={(e) => setAppPct(parseNum(e.target.value))} className={inputCls} placeholder="3.0" />
                </div>
                <div>
                  <label htmlFor="re-hold" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Hold (Years)</label>
                  <NumberInput id="re-hold" type="number" inputMode="numeric" min={1} max={40} value={holdYears || ''} onChange={(e) => setHoldYears(Math.max(1, Math.min(40, Math.floor(parseNum(e.target.value)))))} className={inputCls} placeholder="10" />
                </div>
                <div>
                  <label htmlFor="re-sell" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Selling Costs (%)</label>
                  <NumberInput id="re-sell" type="number" inputMode="decimal" min={0} step="0.5" value={sellCostPct || ''} onChange={(e) => setSellCostPct(parseNum(e.target.value))} className={inputCls} placeholder="7" />
                </div>
              </div>

              {!calc && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <House className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter a price and hold length to model the full cycle.</p>
                </div>
              )}

              {calc && (
                <>
                  {/* Hold metrics row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Cash Flow / mo</div>
                      <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums ${calc.cashFlowMo < 0 ? 'text-red-500' : 'text-foreground'}`}>{fmtUSD2(calc.cashFlowMo)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Cap Rate</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct(calc.capRate)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Cash-on-Cash</div>
                      <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums ${!isFinite(calc.coc) ? 'text-foreground' : calc.coc < 0 ? 'text-red-500' : 'text-foreground'}`}>{fmtPct(calc.coc)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Cash Invested</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.cashInvested)}</div>
                    </div>
                  </div>

                  {/* Exit analysis */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Exit Analysis — Year {calc.hold}</div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px]">
                      <span className="text-muted-foreground">Sale value</span>
                      <span className="text-right font-bold text-foreground tabular-nums">{fmtUSD(calc.saleValue)}</span>
                      <span className="text-muted-foreground">Remaining loan</span>
                      <span className="text-right font-bold text-foreground tabular-nums">− {fmtUSD(calc.balanceAtSale)}</span>
                      <span className="text-muted-foreground">Selling costs ({sellCostPct}%)</span>
                      <span className="text-right font-bold text-foreground tabular-nums">− {fmtUSD(calc.sellingCosts)}</span>
                      <span className="text-muted-foreground">Cumulative cash flow</span>
                      <span className={`text-right font-bold tabular-nums ${calc.cumCashFlow < 0 ? 'text-red-500' : 'text-foreground'}`}>{calc.cumCashFlow < 0 ? '− ' : '+ '}{fmtUSD(Math.abs(calc.cumCashFlow))}</span>
                    </div>
                    <div className="mt-3 border-t border-primary/20 pt-3 text-center">
                      <div className="text-2xl sm:text-3xl font-bold font-mono text-signal leading-none tabular-nums">{fmtUSD(calc.totalProfit)}</div>
                      <div className="mt-1.5 text-[11px] text-muted-foreground">
                        total profit · <span className="font-bold text-foreground">{fmtPct(calc.totalROI)}</span> total ROI ·{' '}
                        <span className="font-bold text-foreground">{fmtPct(calc.annualized)}</span> annualized
                      </div>
                    </div>
                  </div>

                  {/* Summary note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    After {calc.hold} years you walk away with{' '}
                    <span className="font-bold text-foreground">{fmtUSD(calc.equity)}</span> in net equity (value − loan − selling costs) on{' '}
                    <span className="font-bold text-signal">{fmtUSD(calc.cashInvested)}</span> invested — the annualized figure is the number to compare with stocks.
                  </p>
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
                  ariaLabel={`Comparison at exit: ${fmtUSD(calc.cashInvested)} cash invested, ${fmtUSD(calc.equity)} net equity at sale, and ${fmtUSD(calc.totalProfit)} total profit`}
                  rows={[
                    { label: 'Cash Invested', value: Math.max(0, calc.cashInvested), formatted: fmtUSD(calc.cashInvested), color: CHART_INK },
                    { label: `Equity at Sale (yr ${calc.hold})`, value: Math.max(0, calc.equity), formatted: fmtUSD(calc.equity), color: CHART_PRIMARY },
                    { label: 'Total Profit', value: Math.max(0, calc.totalProfit), formatted: fmtUSD(calc.totalProfit), color: CHART_SIGNAL },
                  ]}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter valid inputs to compare invested cash against exit equity and profit.</p>
              )}
              {calc && calc.totalProfit < 0 && (
                <p className="mt-6 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-center text-[11px] font-semibold text-red-500">
                  Total profit is negative — the hold loses {fmtUSD(Math.abs(calc.totalProfit))} over {calc.hold} years at these assumptions.
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars compare cash invested against the equity you walk away with and the profit left over.
            </p>
          </div>
        </div>
      }
    />
  );
}
