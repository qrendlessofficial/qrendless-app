'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableFooter } from '@/components/ui/table';
import { ChartLabel, CompareBars, CHART_INK, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { Merge, CreditCard, Receipt, TrendingDown, Percent } from '@/components/shared/sprite-icons';
import { amortizationPayment } from '@/lib/finance-math';

/**
 * Debt Consolidation Calculator — apples-to-apples over the SAME term.
 *
 * per-debt:        payment_i = amortizationPayment(balance_i, apr_i, months)
 *                  interest_i = payment_i × months − balance_i   (0% APR divides evenly)
 * consolidated:    payment = amortizationPayment(Σbalance_i, rate, months)
 *                  interest = payment × months − Σbalance_i
 * savings          = Σinterest_i − consolidatedInterest − fee
 */

interface Props { faqs: { q: string; a: string }[] }

interface Debt { name: string; balance: number; apr: number }

function fmtUSD(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
}

const DEFAULT_DEBTS: Debt[] = [
  { name: 'Credit Card A', balance: 8000, apr: 22.9 },
  { name: 'Credit Card B', balance: 5000, apr: 18.9 },
  { name: 'Personal Loan', balance: 12000, apr: 11.5 },
  { name: 'Store Card', balance: 3000, apr: 0 },
];

const HOW_IT_WORKS = [
  { icon: CreditCard, title: '1. List Every Debt', desc: 'Enter each balance and its APR — cards, loans, store credit. A 0% APR debt simply divides its balance by the months.' },
  { icon: Percent, title: '2. Price the New Loan', desc: 'Enter the consolidation rate, term and any origination fee. The new payment is amortized on the combined balance over the same months.' },
  { icon: TrendingDown, title: '3. Read the Verdict', desc: 'Both scenarios run over the identical term — the verdict card shows the exact interest saved or lost after fees. No guessing.' },
];

export default function DebtConsolidationCalculatorClient({ faqs }: Props) {
  const [debts, setDebts] = useState<Debt[]>(DEFAULT_DEBTS);
  const [consolRate, setConsolRate] = useState<number>(12.0);
  const [consolYears, setConsolYears] = useState<number>(5);
  const [consolFee, setConsolFee] = useState<number>(0);

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const setDebt = (idx: number, patch: Partial<Debt>) => {
    setDebts((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));
  };

  const calc = useMemo(() => {
    const rate = Math.max(0, consolRate);
    const fee = Math.max(0, consolFee);
    const months = Math.max(1, Math.round((consolYears || 1) * 12));
    const totalBalance = debts.reduce((s, d) => s + Math.max(0, d.balance), 0);

    const perDebt = debts.map((d) => {
      const b = Math.max(0, d.balance);
      const apr = Math.max(0, d.apr);
      const payment = b > 0 ? amortizationPayment(b, apr, months) : 0;
      const interest = b > 0 ? payment * months - b : 0;
      return { ...d, payment, interest };
    });

    const currentPayment = perDebt.reduce((s, d) => s + d.payment, 0);
    const currentInterest = perDebt.reduce((s, d) => s + d.interest, 0);

    const consolPayment = amortizationPayment(totalBalance, rate, months);
    const consolInterest = totalBalance > 0 ? consolPayment * months - totalBalance : 0;
    const savings = currentInterest - consolInterest - fee;
    const valid = totalBalance > 0;

    return { valid, months, totalBalance, perDebt, currentPayment, currentInterest, consolPayment, consolInterest, savings, fee };
  }, [debts, consolRate, consolYears, consolFee]);

  const savingsPositive = calc.savings > 0;

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Debt Consolidation Calculator"
      seoTitle="Debt Consolidation Calculator"
      seoDescription="Free debt consolidation calculator. List your balances and APRs, price a consolidation loan, and see the same-term comparison: monthly payment, total interest, fees and the exact savings verdict."
      icon={Merge}
      statusNote="100% on-device"
      tagline="Does consolidating actually save money? Get an exact, same-term verdict."
      features={[
        { icon: Merge, title: 'Same-Term Comparison', desc: 'Both scenarios are amortized over the identical 60 months, so the verdict isolates the true rate effect — e.g. $28,000 of card debt at 12.0% over 5 years versus each card at its own APR.' },
        { icon: CreditCard, title: 'Editable Debt Table', desc: 'Four debts preloaded (including a 0% APR store card) with editable balances and APRs — high-APR cards like 22.9% dominate the interest column exactly as they do in real life.' },
        { icon: Receipt, title: 'Fees in the Verdict', desc: 'Origination fees are subtracted from the savings figure, so a loan that looks cheaper at the headline rate can still lose once the fee lands.' },
        { icon: TrendingDown, title: 'Payment Reality Check', desc: 'See your current combined monthly obligation next to the single consolidated payment — fewer due dates and a lower (or clearer) monthly number.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
            {/* LEFT — inputs + results */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">New Rate (%)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="0.5" min={0}
                      value={consolRate || ''}
                      onChange={(e) => setConsolRate(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="12.0"
                    />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Term (Years)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="1" min={0}
                      value={consolYears || ''}
                      onChange={(e) => setConsolYears(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="5"
                    />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Fee ($)</label>
                    <NumberInput
                      type="number" inputMode="decimal" step="50" min={0}
                      value={consolFee || ''}
                      onChange={(e) => setConsolFee(parseNum(e.target.value))}
                      className="h-11 text-sm"
                      placeholder="0"
                    />
                  </div>
                </div>

                {/* Invalid state */}
                {!calc.valid && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                    <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                      Enter at least one debt balance above zero to run the comparison.
                    </p>
                  </div>
                )}

                {/* Live stat cards */}
                {calc.valid && (
                  <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Current Monthly Total</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.currentPayment)}</div>
                      <div className="text-[9px] text-muted-foreground/70">{debts.length} debts over {calc.months} mo</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Consolidated Payment</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">{fmtUSD(calc.consolPayment)}</div>
                      <div className="text-[9px] text-muted-foreground/70">one loan, {calc.months} payments</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Interest Now</div>
                      <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">{fmtUSD(calc.currentInterest)}</div>
                      <div className="text-[9px] text-muted-foreground/70">across all debts</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Interest Saved (net)</div>
                      <div className={`mt-0.5 break-all text-[15px] sm:text-lg font-bold tabular-nums ${savingsPositive ? 'text-signal' : 'text-foreground'}`}>{fmtUSD(calc.savings)}</div>
                      <div className="text-[9px] text-muted-foreground/70">after {fmtUSD(calc.fee)} fee</div>
                    </div>
                  </div>
                )}

                {/* Verdict card */}
                {calc.valid && (
                  savingsPositive ? (
                    <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                      <span className="font-bold text-signal">Verdict: consolidating saves about {fmtUSD(calc.savings)}.</span> One payment of <span className="font-bold text-foreground">{fmtUSD(calc.consolPayment)}</span>/month retires <span className="font-bold text-foreground">{fmtUSD(calc.totalBalance)}</span> with {fmtUSD(calc.consolInterest)} interest versus {fmtUSD(calc.currentInterest)} paid separately — same term, {fmtUSD(calc.savings)} less out of pocket.
                    </p>
                  ) : (
                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                      <p className="text-[12px] font-semibold leading-relaxed text-red-500">
                        Verdict: consolidating costs {fmtUSD(-calc.savings)} more over {calc.months} months. Your current APRs are already efficient for this term — negotiate the loan rate lower, drop the fee, or keep the 0% debts out of the loan.
                      </p>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* RIGHT — live comparison bars */}
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
              <ChartLabel>Live Breakdown</ChartLabel>
              <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
                <CompareBars
                  ariaLabel="Bar chart comparing total interest of current debts versus the consolidated loan"
                  rows={[
                    { label: 'Current Interest', value: calc.currentInterest, formatted: fmtUSD(calc.currentInterest), color: CHART_INK },
                    { label: 'Consolidated', value: calc.consolInterest, formatted: fmtUSD(calc.consolInterest), color: CHART_SIGNAL },
                  ]}
                />
              </div>
              <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Updates live as you edit — a shorter consolidated bar (minus the fee) means the loan genuinely beats your current debts.
              </p>
            </div>
          </div>

          {/* FULL WIDTH — debts table */}
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Your Debts (editable)</ChartLabel>
            <div className="max-h-96 overflow-y-auto rounded-lg border border-border/40">
              <Table>
                <TableHeader className="sticky top-0 bg-muted/80 backdrop-blur">
                  <TableRow>
                    <TableHead className="text-xs uppercase tracking-wider">Debt</TableHead>
                    <TableHead className="text-xs uppercase tracking-wider">Balance ($)</TableHead>
                    <TableHead className="text-xs uppercase tracking-wider">APR (%)</TableHead>
                    <TableHead className="text-right text-xs uppercase tracking-wider">Payment / mo</TableHead>
                    <TableHead className="text-right text-xs uppercase tracking-wider">Interest ({calc.months} mo)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {calc.perDebt.map((d, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="text-xs font-semibold">{d.name}</TableCell>
                      <TableCell>
                        <NumberInput
                          type="number" inputMode="decimal" step="100" min={0}
                          aria-label={`${d.name} balance in dollars`}
                          value={d.balance || ''}
                          onChange={(e) => setDebt(idx, { balance: parseNum(e.target.value) })}
                          className="h-8 w-28 text-xs"
                          placeholder="0"
                        />
                      </TableCell>
                      <TableCell>
                        <NumberInput
                          type="number" inputMode="decimal" step="0.1" min={0}
                          aria-label={`${d.name} APR percentage`}
                          value={d.apr || ''}
                          onChange={(e) => setDebt(idx, { apr: parseNum(e.target.value) })}
                          className="h-8 w-20 text-xs"
                          placeholder="0"
                        />
                      </TableCell>
                      <TableCell className="text-right text-xs tabular-nums">{fmtUSD(d.payment)}</TableCell>
                      <TableCell className="text-right text-xs tabular-nums text-muted-foreground">{fmtUSD(d.interest)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell className="text-xs font-bold uppercase tracking-wider">Total</TableCell>
                    <TableCell className="text-xs font-bold tabular-nums">{fmtUSD(calc.totalBalance)}</TableCell>
                    <TableCell />
                    <TableCell className="text-right text-xs font-bold tabular-nums">{fmtUSD(calc.currentPayment)}</TableCell>
                    <TableCell className="text-right text-xs font-bold tabular-nums">{fmtUSD(calc.currentInterest)}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
            <p className="mt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Each debt is amortized at its own APR over the same {calc.months} months — the consolidated loan must beat the interest column in total, after its fee.
            </p>
          </div>
        </div>
      }
    />
  );
}
