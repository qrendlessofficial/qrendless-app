'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { CompareBars, ChartLabel, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Wallet, Home, Percent, Receipt } from '@/components/shared/sprite-icons';
import { amortizationPayment, amortizationSchedule } from '@/lib/finance-math';

/**
 * HELOC Calculator — interest-only draw phase + amortized repayment phase.
 *
 * maxLine        = value × maxLtv% − mortgageBalance
 * drawPayment    = draw × rate/100/12            (interest-only during draw)
 * drawInterest   = drawPayment × drawMonths
 * repayPayment   = amortizationPayment(draw, rate, repayMonths)
 * repayInterest  = amortizationSchedule(draw, rate, repayMonths).totalInterest
 * totalInterest  = drawInterest + repayInterest
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function parseNum(s: string): number {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

interface Props { faqs: { q: string; a: string }[] }

export default function HelocCalculatorClient({ faqs }: Props) {
  const [value, setValue] = useState<number>(450000);
  const [mortgageBalance, setMortgageBalance] = useState<number>(250000);
  const [maxLtv, setMaxLtv] = useState<number>(85);
  const [draw, setDraw] = useState<number>(40000);
  const [ratePct, setRatePct] = useState<number>(8.5);
  const [drawYears, setDrawYears] = useState<number>(10);
  const [repayYears, setRepayYears] = useState<number>(20);

  const calc = useMemo(() => {
    const V = Math.max(0, value);
    const B = Math.max(0, mortgageBalance);
    const D = Math.max(0, draw);
    const drawMonths = Math.max(1, Math.round(Math.max(0, drawYears) * 12));
    const repayMonths = Math.max(1, Math.round(Math.max(0, repayYears) * 12));
    const valid = V > 0 && drawYears > 0 && repayYears > 0 && ratePct >= 0;

    const maxLine = Math.max(0, V * (maxLtv / 100) - B);
    const overLine = valid && D > maxLine && D > 0;

    const drawPayment = valid && D > 0 ? D * (ratePct / 100) / 12 : NaN;
    const drawInterest = isFinite(drawPayment) ? drawPayment * drawMonths : NaN;
    const sched = valid && D > 0 ? amortizationSchedule(D, ratePct, repayMonths, 0) : null;
    const repayOk = !!sched && sched.rows.length > 0;
    const repayPayment = repayOk && sched ? sched.payment : NaN;
    const repayInterest = repayOk && sched ? sched.totalInterest : NaN;
    const totalInterest = isFinite(drawInterest) && isFinite(repayInterest)
      ? drawInterest + repayInterest
      : NaN;

    return {
      valid, overLine, maxLine, drawPayment, drawInterest,
      repayPayment, repayInterest, totalInterest,
      drawMonths, repayMonths,
    };
  }, [value, mortgageBalance, maxLtv, draw, ratePct, drawYears, repayYears]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';
  const jumpPct = isFinite(calc.drawPayment) && isFinite(calc.repayPayment) && calc.drawPayment > 0
    ? Math.round(((calc.repayPayment - calc.drawPayment) / calc.drawPayment) * 100)
    : null;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="HELOC Calculator"
      seoTitle="HELOC Calculator"
      seoDescription="Enter your home value, balance, LTV cap, and draw amount to see the interest-only draw payment, the amortized repayment payment, and total interest across both phases."
      icon={Wallet}
      statusNote="100% on-device"
      tagline="Interest-only draw payment today, the repayment jump later, and the full interest bill."
      features={[
        { icon: Wallet, title: 'Two-Phase Payments', desc: 'Shows the interest-only payment during the draw period ($283.33/mo on the defaults) and the amortized payment that follows ($347.13/mo) — the jump most HELOC budgets miss.' },
        { icon: Home, title: 'Line Size Check', desc: 'Applies your 85% (or 80/90%) combined LTV cap to home value minus mortgage balance so you know the maximum line before applying, with a red warning if the draw exceeds it.' },
        { icon: Percent, title: 'Interest-Only Math, Plain', desc: 'The draw-phase payment is exactly draw × rate ÷ 12 — principal does not move during that window, and the tool does not pretend otherwise.' },
        { icon: Receipt, title: 'Total Interest, Both Phases', desc: 'Adds draw-phase interest ($34,000 on the defaults) to repayment-phase interest so the lifetime cost of a HELOC is one visible number, not two half-answers.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Home, title: '1. Enter Value and Balance', desc: 'Type your home\'s realistic value and your first-mortgage payoff amount — the difference against the LTV cap sets your maximum line.' },
        { icon: Wallet, title: '2. Set Draw Amount and Rate', desc: 'Enter how much of the line you plan to use and the current rate — remember actual HELOC rates float with prime, so test a higher rate too.' },
        { icon: Percent, title: '3. Compare the Two Phases', desc: 'Set the draw and repayment years, then read both payments side by side and the total interest paid across the whole life of the line.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="heloc-value">Home Value ($)</label>
                    <NumberInput id="heloc-value" type="number" inputMode="decimal" step="5000" min={0}
                      value={value || ''}
                      onChange={(e) => setValue(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="450000" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="heloc-balance">Mortgage Balance ($)</label>
                    <NumberInput id="heloc-balance" type="number" inputMode="decimal" step="5000" min={0}
                      value={mortgageBalance || ''}
                      onChange={(e) => setMortgageBalance(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="250000" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="heloc-ltv">Max LTV (%)</label>
                    <NumberInput id="heloc-ltv" type="number" inputMode="numeric" step="5" min={1}
                      value={maxLtv || ''}
                      onChange={(e) => setMaxLtv(Math.max(0, Math.min(100, parseNum(e.target.value))))}
                      className="h-11 text-sm" placeholder="85" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="heloc-draw">Draw Amount ($)</label>
                    <NumberInput id="heloc-draw" type="number" inputMode="decimal" step="1000" min={0}
                      value={draw || ''}
                      onChange={(e) => setDraw(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="40000" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="heloc-rate">Rate (% / yr)</label>
                    <NumberInput id="heloc-rate" type="number" inputMode="decimal" step="0.1" min={0}
                      value={ratePct || ''}
                      onChange={(e) => setRatePct(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="8.5" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="heloc-draw-years">Draw Period (Years, Interest-Only)</label>
                    <NumberInput id="heloc-draw-years" type="number" inputMode="numeric" step="1" min={1}
                      value={drawYears || ''}
                      onChange={(e) => setDrawYears(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="10" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="heloc-repay-years">Repayment Period (Years)</label>
                    <NumberInput id="heloc-repay-years" type="number" inputMode="numeric" step="1" min={1}
                      value={repayYears || ''}
                      onChange={(e) => setRepayYears(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="20" />
                  </div>
                </div>

                {/* Live stat cards */}
                <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Max Line</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.maxLine)}</div>
                    <div className="text-[9px] text-muted-foreground/70">value × {maxLtv}% − balance</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Draw-Phase Payment</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.drawPayment)}</div>
                    <div className="text-[9px] text-muted-foreground/70">interest-only, {drawYears} yrs</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Repayment Payment</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.repayPayment)}</div>
                    <div className="text-[9px] text-muted-foreground/70">amortized over {repayYears} yrs</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Interest</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.totalInterest)}</div>
                    <div className="text-[9px] text-muted-foreground/70">both phases combined</div>
                  </div>
                </div>

                {/* Summary note */}
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  {isFinite(calc.drawPayment) && isFinite(calc.repayPayment) ? (
                    <>
                      While the line is open you pay{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.drawPayment)}/month</span> and the balance never shrinks — when repayment starts the payment rises{' '}
                      <span className="font-bold text-signal">{jumpPct !== null ? `${jumpPct}%` : ''}</span> to{' '}
                      <span className="font-bold text-signal">{fmtUSD(calc.repayPayment)}/month</span>. Total interest across both phases is{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.totalInterest)}</span>.
                    </>
                  ) : (
                    <>Enter a draw amount and rate to see both HELOC payments.</>
                  )}
                </p>

                {calc.overLine && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] text-red-500">
                    Your {fmtUSD(Math.max(0, draw))} draw exceeds the maximum line of {fmtUSD(calc.maxLine)} at {maxLtv}% LTV — no lender would fund it in full. Reduce the draw or pay down the first mortgage.
                  </div>
                )}
                {!calc.valid && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] text-red-500">
                    Invalid input: the home value must be greater than 0 and both periods at least 1 year.
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT — live comparison bars */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Draw vs Repayment Payment</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <CompareBars
                  ariaLabel="Comparison bars: interest-only draw-period payment versus amortized repayment-period payment"
                  rows={[
                    { label: 'Interest-Only (Draw Phase)', value: isFinite(calc.drawPayment) ? calc.drawPayment : 0, formatted: fmtUSD(calc.drawPayment), color: CHART_SIGNAL },
                    { label: 'Amortized (Repayment Phase)', value: isFinite(calc.repayPayment) ? calc.repayPayment : 0, formatted: fmtUSD(calc.repayPayment), color: CHART_INK },
                  ]}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — the taller bar is the payment waiting for you when the draw period ends; total interest across both phases is {fmtUSD(calc.totalInterest)}.
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
