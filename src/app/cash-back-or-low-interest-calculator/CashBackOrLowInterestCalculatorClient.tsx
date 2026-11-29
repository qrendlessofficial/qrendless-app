'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { BadgePercent, Car, DollarSign, Scale } from '@/components/shared/sprite-icons';
import { amortizationPayment } from '@/lib/finance-math';

/**
 * Cash Back or Low Interest Calculator — dealer financing offer comparison.
 *
 * pmtA    = amortizationPayment(price − rebate, highAPR, term)   (rebate path)
 * pmtB    = amortizationPayment(price, lowAPR, term)             (low-rate path)
 * totalX  = pmtX × term
 * breakEven = first month m where pmtA×m + balA(m) > pmtB×m + balB(m),
 *   with bal(P, apr, m) = P(1+i)^m − pmt((1+i)^m − 1)/i — i.e. the month the
 *   rebate path becomes more expensive to keep. No such month → rebate wins
 *   for the entire term.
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
  { icon: Car, title: '1. Enter the Vehicle Price', desc: 'The negotiated price before any incentive — both offers are priced off the same vehicle.' },
  { icon: BadgePercent, title: '2. Enter Both Offers', desc: 'The cash rebate amount and its APR, then the no-rebate APR. Term applies to both loans equally.' },
  { icon: Scale, title: '3. See Which Wins', desc: 'Total cost for each path, the dollar difference, and the break-even month that tells you how long you must keep the loan for the rebate to pay off.' },
];

export default function CashBackOrLowInterestCalculatorClient({ faqs }: Props) {
  const [price, setPrice] = useState<number>(35000);
  const [rebate, setRebate] = useState<number>(3000);
  const [aprA, setAprA] = useState<number>(7.9);
  const [aprB, setAprB] = useState<number>(4.9);
  const [term, setTerm] = useState<number>(60);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const calc = useMemo(() => {
    const t = Math.max(1, Math.floor(term));
    if (price <= 0) return null;
    const principalA = Math.max(0, price - rebate);
    const principalB = price;
    const pmtA = principalA > 0 ? amortizationPayment(principalA, aprA, t) : 0;
    const pmtB = amortizationPayment(principalB, aprB, t);
    const totalA = pmtA * t;
    const totalB = pmtB * t;

    // Balance after m payments (closed form) for the break-even scan.
    const bal = (principal: number, apr: number, pmt: number, m: number): number => {
      const i = apr / 100 / 12;
      if (principal <= 0) return 0;
      if (i === 0) return Math.max(0, principal - pmt * m);
      const g = Math.pow(1 + i, m);
      return Math.max(0, principal * g - pmt * ((g - 1) / i));
    };

    // First month where keeping the rebate path costs more than the low-APR path.
    let breakEven: number | null = null;
    for (let m = 1; m <= t; m++) {
      const costA = pmtA * m + bal(principalA, aprA, pmtA, m);
      const costB = pmtB * m + bal(principalB, aprB, pmtB, m);
      if (costA > costB + 0.005) { breakEven = m; break; }
    }

    const diff = Math.abs(totalA - totalB);
    const winner = totalA <= totalB ? ('rebate' as const) : ('lowRate' as const);
    return { pmtA, pmtB, totalA, totalB, diff, winner, breakEven, term: t, principalA, principalB };
  }, [price, rebate, aprA, aprB, term]);

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Cash Back or Low Interest Calculator"
      seoTitle="Cash Back or Low Interest Calculator"
      seoDescription="Decides between a dealer cash rebate financed at a higher APR and a low APR on the full price: monthly payments, total cost of each, the winner, and the break-even month."
      icon={BadgePercent}
      statusNote="100% on-device"
      tagline="Rebate now or cheap money later — the dealer's classic trade-off, settled with exact math."
      features={[
        { icon: BadgePercent, title: 'True Total Cost', desc: 'Finances price − rebate at the high APR vs the full price at the low APR, so the comparison captures the rebate\'s real effect on the loan, not just the monthly payment.' },
        { icon: Scale, title: 'Break-even Month', desc: 'Scans the loan month by month — payments made plus remaining payoff balance — to find exactly how long you must keep the loan for the rebate to come out ahead.' },
        { icon: DollarSign, title: 'Clear Winner & Margin', desc: 'The cheaper offer is highlighted with the exact dollar difference over the term, so you can negotiate with numbers instead of hunches.' },
        { icon: Car, title: 'Any Term, Any APR Pair', desc: 'Works for 36-84 month auto loans, 0% factory offers (enter 4.9 vs 0), and rebate sizes from $500 to the full vehicle price.' },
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
                  <label htmlFor="cb-price" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Vehicle Price ($)</label>
                  <NumberInput id="cb-price" type="number" inputMode="decimal" min={0} value={price || ''} onChange={(e) => setPrice(parseNum(e.target.value))} className="h-11 text-sm" placeholder="35000" />
                </div>
                <div>
                  <label htmlFor="cb-rebate" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Cash Rebate ($)</label>
                  <NumberInput id="cb-rebate" type="number" inputMode="decimal" min={0} value={rebate || ''} onChange={(e) => setRebate(parseNum(e.target.value))} className="h-11 text-sm" placeholder="3000" />
                </div>
                <div>
                  <label htmlFor="cb-apra" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">APR With Rebate (%)</label>
                  <NumberInput id="cb-apra" type="number" inputMode="decimal" min={0} step="0.1" value={aprA || ''} onChange={(e) => setAprA(parseNum(e.target.value))} className="h-11 text-sm" placeholder="7.9" />
                </div>
                <div>
                  <label htmlFor="cb-aprb" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">APR Without Rebate (%)</label>
                  <NumberInput id="cb-aprb" type="number" inputMode="decimal" min={0} step="0.1" value={aprB || ''} onChange={(e) => setAprB(parseNum(e.target.value))} className="h-11 text-sm" placeholder="4.9" />
                </div>
                <div>
                  <label htmlFor="cb-term" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Term (Months)</label>
                  <NumberInput id="cb-term" type="number" inputMode="numeric" min={1} max={120} value={term || ''} onChange={(e) => setTerm(Math.max(1, Math.min(120, Math.floor(parseNum(e.target.value)))))} className="h-11 text-sm" placeholder="60" />
                </div>
              </div>

              {!calc && (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-6 text-center">
                  <Car className="h-8 w-8 text-muted-foreground/60 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Enter the vehicle price and both APR offers to compare.</p>
                </div>
              )}

              {calc && (
                <>
                  {/* Winner display */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Cheaper over {calc.term} months</div>
                    <div className="text-2xl sm:text-3xl font-bold font-mono text-signal leading-tight">
                      {calc.winner === 'rebate' ? 'Take the Cash Back' : 'Take the Low APR'}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-1">saves {fmtUSD(calc.diff)} vs the alternative</div>
                  </div>

                  {/* Stat cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Rebate Payment</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD2(calc.pmtA)}/mo</div>
                      <div className="text-[9px] text-muted-foreground/70">{aprA}% on {fmtUSD(calc.principalA)}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Low-APR Payment</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD2(calc.pmtB)}/mo</div>
                      <div className="text-[9px] text-muted-foreground/70">{aprB}% on {fmtUSD(calc.principalB)}</div>
                    </div>
                    <div className={`rounded-lg border px-3 py-3 ${calc.winner === 'rebate' ? 'border-signal/50 bg-signal/10' : 'border-border/40 bg-muted/30'}`}>
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Rebate Total</div>
                      <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums ${calc.winner === 'rebate' ? 'text-signal' : 'text-foreground'}`}>{fmtUSD(calc.totalA)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{calc.term} × {fmtUSD2(calc.pmtA)}</div>
                    </div>
                    <div className={`rounded-lg border px-3 py-3 ${calc.winner === 'lowRate' ? 'border-signal/50 bg-signal/10' : 'border-border/40 bg-muted/30'}`}>
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Low-APR Total</div>
                      <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums ${calc.winner === 'lowRate' ? 'text-signal' : 'text-foreground'}`}>{fmtUSD(calc.totalB)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{calc.term} × {fmtUSD2(calc.pmtB)}</div>
                    </div>
                  </div>

                  {/* Break-even note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    {calc.breakEven === null
                      ? <>The <span className="font-bold text-signal">rebate option is cheaper at every point</span> in this {calc.term}-month loan — no break-even month exists. Keep the car one month or the full term: the rebate wins.</>
                      : <>Break-even at <span className="font-bold text-signal">month {calc.breakEven}</span>: keep the loan past {calc.breakEven} months and the {aprB}% APR wins — settle or refinance before that and the rebate comes out ahead.</>}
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
                  ariaLabel={`Comparison of total loan cost: cash back path ${fmtUSD(calc.totalA)} versus low APR path ${fmtUSD(calc.totalB)}`}
                  rows={[
                    { label: `Total with Rebate (${aprA}% APR)`, value: Math.max(0, calc.totalA), formatted: fmtUSD(calc.totalA), color: CHART_SIGNAL },
                    { label: `Total with Low APR (${aprB}%)`, value: Math.max(0, calc.totalB), formatted: fmtUSD(calc.totalB), color: CHART_INK },
                  ]}
                />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">Enter a price to compare the two total costs.</p>
              )}
              {calc && (
                <p className="mt-6 text-center text-[11px] leading-relaxed text-muted-foreground">
                  Rebate path finances {fmtUSD(calc.principalA)} at {aprA}% · low-APR path finances {fmtUSD(calc.principalB)} at {aprB}% — both for {calc.term} months.
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — bars compare what each financing route costs in total payments over the term.
            </p>
          </div>
        </div>
      }
    />
  );
}
