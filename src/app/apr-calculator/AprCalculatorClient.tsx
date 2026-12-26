'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { DonutChart, ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { BadgePercent, Receipt, Percent, Calculator } from '@/components/shared/sprite-icons';
import { amortizationPayment, solveApr } from '@/lib/finance-math';

/**
 * APR Calculator — note rate vs APR with fees folded in.
 *
 * payment = amortizationPayment(amount, noteRate, months)
 * APR     = solveApr(amount − fees, payment, months)  — the periodic rate whose
 *           annuity PV of the payment stream equals the fee-adjusted proceeds.
 * totalCost with fees    = payment × months + fees
 * totalCost without fees = payment × months
 */

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

function fmtPct3(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(n)}%`;
}

function parseNum(s: string): number {
  if (s === '') return 0;
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

interface Props { faqs: { q: string; a: string }[] }

export default function AprCalculatorClient({ faqs }: Props) {
  const [amount, setAmount] = useState<number>(350000);
  const [noteRatePct, setNoteRatePct] = useState<number>(6.5);
  const [years, setYears] = useState<number>(30);
  const [fees, setFees] = useState<number>(4500);

  const calc = useMemo(() => {
    const A = Math.max(0, amount);
    const F = Math.max(0, fees);
    const months = Math.max(1, Math.round(Math.max(0, years) * 12));
    const valid = A > 0 && years > 0 && noteRatePct >= 0;
    const proceeds = A - F;

    const payment = valid ? amortizationPayment(A, noteRatePct, months) : NaN;
    const apr = valid && proceeds > 0 && isFinite(payment) && payment > 0
      ? solveApr(proceeds, payment, months)
      : NaN;
    const aprDelta = isFinite(apr) ? apr - noteRatePct : NaN;

    const totalWithout = isFinite(payment) ? payment * months : NaN;
    const totalWith = isFinite(totalWithout) ? totalWithout + F : NaN;
    const ok = isFinite(payment) && payment > 0 && isFinite(apr);

    const interest = isFinite(totalWithout) ? totalWithout - A : NaN;

    return { valid, ok, proceeds, payment, apr, aprDelta, totalWith, totalWithout, interest, fees: F };
  }, [amount, noteRatePct, years, fees]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';
  const donutOk = calc.ok;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="APR Calculator"
      seoTitle="APR Calculator"
      seoDescription="Enter loan amount, note rate, term, and total fees to compute the monthly payment and the true APR — the fee-adjusted rate lenders must disclose."
      icon={BadgePercent}
      statusNote="100% on-device"
      tagline="The rate behind the rate — fees and points folded into one comparable APR."
      features={[
        { icon: BadgePercent, title: 'Note Rate vs APR', desc: 'Solves the fee-adjusted rate directly: $350,000 at a 6.50% note rate with $4,500 in fees yields an APR of about 6.63% — the gap is what the fees really cost.' },
        { icon: Receipt, title: 'Fee-Adjusted Proceeds', desc: 'Uses the amount you actually receive (loan minus origination and points) as the APR basis, exactly the way Regulation Z reconciliation works.' },
        { icon: Percent, title: 'Total Cost Split', desc: 'Breaks lifetime cost into principal, interest, and fees — $800,905.71 with fees versus $796,405.71 without on the defaults — so dollar impact is visible next to the rate.' },
        { icon: Calculator, title: 'Lender-Comparison Ready', desc: 'Hold the terms and change only the fees to rank competing Loan Estimates — the lender with the lower APR at the same note rate is the cheaper deal.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Calculator, title: '1. Enter Loan Terms', desc: 'Type the loan amount, quoted note rate, and term — the payment computes first from standard amortization.' },
        { icon: Receipt, title: '2. Add Total Fees', desc: 'Enter origination charges and discount points — the lender-controlled fees APR must include; skip appraisal and recording costs.' },
        { icon: BadgePercent, title: '3. Compare the APRs', desc: 'Read the APR next to the note rate, then repeat with other lenders\' fee lines to find the true cheapest offer.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="apr-amount">Loan Amount ($)</label>
                    <NumberInput id="apr-amount" type="number" inputMode="decimal" step="1000" min={0}
                      value={amount || ''}
                      onChange={(e) => setAmount(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="350000" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="apr-rate">Note Rate (% / yr)</label>
                    <NumberInput id="apr-rate" type="number" inputMode="decimal" step="0.05" min={0}
                      value={noteRatePct || ''}
                      onChange={(e) => setNoteRatePct(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="6.5" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="apr-years">Term (Years)</label>
                    <NumberInput id="apr-years" type="number" inputMode="numeric" step="1" min={1}
                      value={years || ''}
                      onChange={(e) => setYears(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="30" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="apr-fees">Total Fees ($)</label>
                    <NumberInput id="apr-fees" type="number" inputMode="decimal" step="100" min={0}
                      value={fees || ''}
                      onChange={(e) => setFees(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="4500" />
                  </div>
                </div>

                {/* Live stat cards */}
                <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Monthly Payment</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.payment)}</div>
                    <div className="text-[9px] text-muted-foreground/70">on full {fmtUSD(Math.max(0, amount))}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Note Rate</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtPct3(noteRatePct)}</div>
                    <div className="text-[9px] text-muted-foreground/70">quoted rate</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">APR</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtPct3(calc.apr)}</div>
                    <div className="text-[9px] text-muted-foreground/70">
                      {isFinite(calc.aprDelta) ? `${calc.aprDelta >= 0 ? '+' : ''}${calc.aprDelta.toFixed(3)} pts vs note` : 'fees fold in here'}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Net Proceeds</div>
                    <div className="mt-0.5 break-all text-[13px] sm:text-[15px] font-bold text-foreground tabular-nums">{fmtUSD(calc.proceeds)}</div>
                    <div className="text-[9px] text-muted-foreground/70">loan − {fmtUSD(calc.fees)} fees</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Cost (With / Without Fees)</div>
                    <div className="mt-0.5 break-all text-[13px] sm:text-[15px] font-bold text-foreground tabular-nums">{fmtUSD(calc.totalWith)} / {fmtUSD(calc.totalWithout)}</div>
                    <div className="text-[9px] text-muted-foreground/70">payments + fees over {years} yrs</div>
                  </div>
                </div>

                {/* Summary note */}
                <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                  {calc.ok ? (
                    <>
                      You receive <span className="font-bold text-foreground">{fmtUSD(calc.proceeds)}</span> after fees but pay{' '}
                      <span className="font-bold text-foreground">{fmtUSD(calc.payment)}/month</span> on the full loan — the rate reconciling those payments to the smaller proceeds is the{' '}
                      <span className="font-bold text-signal">APR of {fmtPct3(calc.apr)}</span>, higher than the {fmtPct3(noteRatePct)} note rate because fees are included.
                    </>
                  ) : (
                    <>Enter a positive loan amount and term (fees below the loan amount) to solve the APR.</>
                  )}
                </p>

                {!calc.valid && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] text-red-500">
                    Invalid input: the loan amount must be greater than 0 and the term at least 1 year. Fees cannot exceed the loan amount, or nothing is actually received.
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT — live donut */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Total Cost Split</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <DonutChart
                  ariaLabel={donutOk
                    ? `Donut chart: total loan cost split between principal ${fmtUSD(Math.max(0, amount))}, interest ${fmtUSD(calc.interest)}, and fees ${fmtUSD(calc.fees)}`
                    : 'Donut chart of total loan cost'}
                  segments={[
                    { label: 'Principal', value: donutOk ? Math.max(0, amount) : 0, formatted: fmtUSD(Math.max(0, amount)), color: CHART_INK },
                    { label: 'Interest', value: donutOk ? Math.max(0, calc.interest) : 0, formatted: fmtUSD(calc.interest), color: CHART_SIGNAL },
                    { label: 'Fees', value: donutOk ? Math.max(0, calc.fees) : 0, formatted: fmtUSD(calc.fees), color: CHART_PRIMARY },
                  ]}
                  centerLabel="APR"
                  centerValue={fmtPct3(calc.apr)}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — fees look small as a slice of total cost, yet they are exactly what pushes the APR above the note rate.
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
