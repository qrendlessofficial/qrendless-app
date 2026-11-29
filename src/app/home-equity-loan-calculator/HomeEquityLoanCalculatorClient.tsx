'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DonutChart, ChartLabel, CHART_INK, CHART_SIGNAL, CHART_PRIMARY } from '@/components/shared/ToolCharts';
import { Home, Wallet, Receipt, Percent } from '@/components/shared/sprite-icons';
import { amortizationPayment, amortizationSchedule } from '@/lib/finance-math';

/**
 * Home Equity Loan Calculator — borrowing cap by combined LTV + fixed payment.
 *
 * availableEquity = value × maxLtv% − currentMortgageBalance
 * loanAmount      = min(desired, availableEquity)  (warn when capped)
 * payment         = amortizationPayment(loanAmount, rate, months)
 * totalInterest   = amortizationSchedule(loanAmount, rate, months).totalInterest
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

export default function HomeEquityLoanCalculatorClient({ faqs }: Props) {
  const [value, setValue] = useState<number>(450000);
  const [mortgageBalance, setMortgageBalance] = useState<number>(250000);
  const [maxLtv, setMaxLtv] = useState<number>(85);
  const [desired, setDesired] = useState<number>(50000);
  const [ratePct, setRatePct] = useState<number>(8.0);
  const [years, setYears] = useState<number>(15);

  const calc = useMemo(() => {
    const V = Math.max(0, value);
    const B = Math.max(0, mortgageBalance);
    const months = Math.max(1, Math.round(Math.max(0, years) * 12));
    const valid = V > 0 && years > 0 && ratePct >= 0;

    const available = Math.max(0, V * (maxLtv / 100) - B);
    const capped = Math.max(0, Math.min(Math.max(0, desired), available));
    const over = valid && desired > available && available >= 0 && desired > 0;

    const sched = valid && capped > 0 ? amortizationSchedule(capped, ratePct, months, 0) : null;
    const ok = !!sched && sched.rows.length > 0;
    const payment = ok && sched ? sched.payment : NaN;
    const totalInterest = ok && sched ? sched.totalInterest : NaN;

    // Home value split for the donut: mortgage / new loan / equity left.
    const remainingEquity = Math.max(0, V - B - capped);

    return {
      valid, ok, over, available, capped, payment, totalInterest, remainingEquity,
      maxLoan: V * (maxLtv / 100),
      months,
    };
  }, [value, mortgageBalance, maxLtv, desired, ratePct, years]);

  const labelCls = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';
  const donutOk = calc.ok && value > 0;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Home Equity Loan Calculator"
      seoTitle="Home Equity Loan Calculator"
      seoDescription="Enter your home value, mortgage balance, and desired loan to find your 80-90% LTV borrowing limit, the capped loan amount, fixed monthly payment, and total interest."
      icon={Home}
      statusNote="100% on-device"
      tagline="How much equity you can borrow — and what the fixed payment costs."
      features={[
        { icon: Home, title: 'LTV Borrowing Cap', desc: 'Picks 80%, 85%, or 90% combined loan-to-value and applies it to your home value minus mortgage balance — the same cap math lenders use to size the loan.' },
        { icon: Wallet, title: 'Over-Borrow Warning', desc: 'Requests beyond the available equity are capped automatically and flagged in red, so the payment you see is always on an amount a lender could actually fund.' },
        { icon: Receipt, title: 'Fixed Payment & Interest', desc: 'Standard amortization on the approved amount — $50,000 at 8% for 15 years is $477.83 per month and about $36,000 total interest — with no variable-rate surprises.' },
        { icon: Percent, title: 'Equity Split Chart', desc: 'A live donut divides your home value into current mortgage, the new equity loan, and the equity still untapped after borrowing.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Home, title: '1. Enter Value and Mortgage Balance', desc: 'Use a realistic current value — the lender\'s appraisal is what counts — and the payoff balance on your first mortgage.' },
        { icon: Wallet, title: '2. Pick Max LTV and Loan Amount', desc: 'Choose the 80/85/90% cap your lender advertises, then type the amount you want; the tool caps it at available equity and warns if reduced.' },
        { icon: Receipt, title: '3. Review the Fixed Payment', desc: 'Set the rate and term to see the locked monthly payment and total interest for the life of the loan.' },
      ]}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + live results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="hel-value">Home Value ($)</label>
                    <NumberInput id="hel-value" type="number" inputMode="decimal" step="5000" min={0}
                      value={value || ''}
                      onChange={(e) => setValue(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="450000" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="hel-balance">Mortgage Balance ($)</label>
                    <NumberInput id="hel-balance" type="number" inputMode="decimal" step="5000" min={0}
                      value={mortgageBalance || ''}
                      onChange={(e) => setMortgageBalance(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="250000" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="hel-ltv">Max Combined LTV</label>
                    <Select value={String(maxLtv)} onValueChange={(v) => setMaxLtv(parseInt(v, 10))}>
                      <SelectTrigger id="hel-ltv" className="h-11 text-sm" aria-label="Maximum combined loan-to-value">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="80">80% — conservative lenders</SelectItem>
                        <SelectItem value="85">85% — most common cap</SelectItem>
                        <SelectItem value="90">90% — highest LTV programs</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="hel-desired">Desired Loan ($)</label>
                    <NumberInput id="hel-desired" type="number" inputMode="decimal" step="1000" min={0}
                      value={desired || ''}
                      onChange={(e) => setDesired(parseNum(e.target.value))}
                      className={`h-11 text-sm ${calc.over ? 'border-red-500/60' : ''}`}
                      placeholder="50000" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="hel-rate">Rate (% / yr)</label>
                    <NumberInput id="hel-rate" type="number" inputMode="decimal" step="0.1" min={0}
                      value={ratePct || ''}
                      onChange={(e) => setRatePct(parseNum(e.target.value))}
                      className="h-11 text-sm" placeholder="8.0" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="hel-years">Term (Years)</label>
                    <NumberInput id="hel-years" type="number" inputMode="numeric" step="1" min={1}
                      value={years || ''}
                      onChange={(e) => setYears(Math.max(0, parseNum(e.target.value)))}
                      className="h-11 text-sm" placeholder="15" />
                  </div>
                </div>

                {/* Live stat cards */}
                <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Available Equity</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.available)}</div>
                    <div className="text-[9px] text-muted-foreground/70">at {maxLtv}% combined LTV</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Loan Used</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.capped)}</div>
                    <div className="text-[9px] text-muted-foreground/70">{calc.over ? 'capped from request' : 'as requested'}</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Monthly Payment</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{calc.ok ? fmtUSD(calc.payment) : '—'}</div>
                    <div className="text-[9px] text-muted-foreground/70">fixed for {years} yrs</div>
                  </div>
                  <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                    <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Total Interest</div>
                    <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{calc.ok ? fmtUSD(calc.totalInterest) : '—'}</div>
                    <div className="text-[9px] text-muted-foreground/70">over the full term</div>
                  </div>
                </div>

                {calc.over && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] text-red-500">
                    You requested {fmtUSD(Math.max(0, desired))} but only {fmtUSD(calc.available)} is available at {maxLtv}% LTV on this home. The calculation above uses the capped {fmtUSD(calc.capped)} — raise your equity (pay down the mortgage), pick a 90% LTV program, or lower the request.
                  </div>
                )}
                {!calc.valid && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-[12px] text-red-500">
                    Invalid input: the home value must be greater than 0 and the term at least 1 year.
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT — live donut */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Home Value Split</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <DonutChart
                  ariaLabel={donutOk
                    ? `Donut chart: home value split between current mortgage ${fmtUSD(mortgageBalance)}, new equity loan ${fmtUSD(calc.capped)}, and remaining equity ${fmtUSD(calc.remainingEquity)}`
                    : 'Donut chart of the home value split'}
                  segments={[
                    { label: 'Current Mortgage', value: donutOk ? Math.max(0, mortgageBalance) : 0, formatted: fmtUSD(Math.max(0, mortgageBalance)), color: CHART_INK },
                    { label: 'New Equity Loan', value: donutOk ? calc.capped : 0, formatted: fmtUSD(calc.capped), color: CHART_SIGNAL },
                    { label: 'Untapped Equity', value: donutOk ? calc.remainingEquity : 0, formatted: fmtUSD(calc.remainingEquity), color: CHART_PRIMARY },
                  ]}
                  centerLabel="Equity used"
                  centerValue={value > 0 ? `${Math.round((calc.capped / value) * 100)}%` : '—'}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — the ring shows who holds a claim on your home value before and after the equity loan funds.
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
